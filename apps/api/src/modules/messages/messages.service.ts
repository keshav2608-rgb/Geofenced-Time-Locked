import { prisma } from '../../db/prisma.js';
import { env } from '../../config/env.js';
import { encryptContent, decryptContent } from '@geo-time-lock/crypto';
import { UnlockService } from './unlock.service.js';
import { CreateMessageInput, UnlockType } from '@geo-time-lock/shared';

export interface RawMessageRecord {
  id: string;
  ciphertext: string;
  iv: string;
  auth_tag: string;
  unlock_radius_meters: number;
  unlock_type: UnlockType;
  unlock_at: Date | null;
  expires_at: Date | null;
  status: string;
  created_at: Date;
  distance_meters?: number;
}

export class MessagesService {
  /**
   * Create encrypted message with PostGIS Geography Point
   */
  public async createMessage(input: CreateMessageInput, sessionId?: string) {
    // Encrypt content using AES-256-GCM
    const encrypted = encryptContent(input.content, env.ENCRYPTION_KEY);

    const unlockAtDate = input.unlockAt ? new Date(input.unlockAt) : null;
    const expiresAtDate = input.expiresAt ? new Date(input.expiresAt) : null;

    // Use raw query for PostGIS ST_SetSRID / ST_MakePoint geography insertion
    const result = await prisma.$queryRaw<RawMessageRecord[]>`
      INSERT INTO messages (
        id,
        ciphertext,
        iv,
        "authTag",
        location,
        "unlockRadiusMeters",
        "unlockType",
        "unlockAt",
        "expiresAt",
        status,
        "anonymousSessionId",
        "communityId",
        "createdAt",
        "updatedAt"
      ) VALUES (
        gen_random_uuid(),
        ${encrypted.ciphertext},
        ${encrypted.iv},
        ${encrypted.authTag},
        ST_SetSRID(ST_MakePoint(${input.longitude}, ${input.latitude}), 4326)::geography,
        ${input.radiusMeters},
        ${input.unlockType}::"UnlockType",
        ${unlockAtDate},
        ${expiresAtDate},
        'ACTIVE'::"MessageStatus",
        ${sessionId || null},
        ${input.communityId ? input.communityId : null}::uuid,
        NOW(),
        NOW()
      )
      RETURNING 
        id, 
        "unlockRadiusMeters" as unlock_radius_meters, 
        "unlockType" as unlock_type, 
        "unlockAt" as unlock_at, 
        "expiresAt" as expires_at,
        "createdAt" as created_at;
    `;

    const created = result[0];

    return {
      id: created.id,
      unlockType: created.unlock_type,
      unlockRadiusMeters: created.unlock_radius_meters,
      unlockAt: created.unlock_at?.toISOString() || null,
      expiresAt: created.expires_at?.toISOString() || null,
      createdAt: created.created_at.toISOString()
    };
  }

  /**
   * Find nearby messages using ST_DWithin and calculate ST_Distance in PostGIS
   */
  public async getNearbyMessages(lat: number, lng: number, radiusMeters: number) {
    const rawMessages = await prisma.$queryRaw<RawMessageRecord[]>`
      SELECT 
        id,
        "unlockRadiusMeters" as unlock_radius_meters,
        "unlockType" as unlock_type,
        "unlockAt" as unlock_at,
        "expiresAt" as expires_at,
        status,
        "createdAt" as created_at,
        ST_Distance(
          location,
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
        ) AS distance_meters
      FROM messages
      WHERE ST_DWithin(
        location,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
        ${radiusMeters}
      )
      AND status = 'ACTIVE'
      ORDER BY distance_meters ASC
      LIMIT 100;
    `;

    return rawMessages.map(msg => {
      const evaluation = UnlockService.evaluate({
        unlockType: msg.unlock_type,
        unlockAt: msg.unlock_at,
        unlockRadiusMeters: msg.unlock_radius_meters,
        userDistanceMeters: msg.distance_meters,
        expiresAt: msg.expires_at,
        status: msg.status
      });

      return {
        id: msg.id,
        locked: !evaluation.isUnlocked,
        unlockType: msg.unlock_type,
        unlockAt: msg.unlock_at?.toISOString() || null,
        unlockRadiusMeters: msg.unlock_radius_meters,
        distanceMeters: msg.distance_meters ? Math.round(msg.distance_meters * 10) / 10 : undefined,
        expiresAt: msg.expires_at?.toISOString() || null,
        createdAt: msg.created_at.toISOString()
      };
    });
  }

  /**
   * Fetch single message and decrypt iff server-side unlock evaluation passes
   */
  public async getMessageById(id: string, userLat?: number, userLng?: number) {
    let rawMessages: RawMessageRecord[] = [];

    if (userLat !== undefined && userLng !== undefined) {
      rawMessages = await prisma.$queryRaw<RawMessageRecord[]>`
        SELECT 
          id,
          ciphertext,
          iv,
          "authTag" as auth_tag,
          "unlockRadiusMeters" as unlock_radius_meters,
          "unlockType" as unlock_type,
          "unlockAt" as unlock_at,
          "expiresAt" as expires_at,
          status,
          "createdAt" as created_at,
          ST_Distance(
            location,
            ST_SetSRID(ST_MakePoint(${userLng}, ${userLat}), 4326)::geography
          ) AS distance_meters
        FROM messages
        WHERE id = ${id}::uuid;
      `;
    } else {
      rawMessages = await prisma.$queryRaw<RawMessageRecord[]>`
        SELECT 
          id,
          ciphertext,
          iv,
          "authTag" as auth_tag,
          "unlockRadiusMeters" as unlock_radius_meters,
          "unlockType" as unlock_type,
          "unlockAt" as unlock_at,
          "expiresAt" as expires_at,
          status,
          "createdAt" as created_at
        FROM messages
        WHERE id = ${id}::uuid;
      `;
    }

    if (!rawMessages || rawMessages.length === 0) {
      return null;
    }

    const msg = rawMessages[0];

    const evaluation = UnlockService.evaluate({
      unlockType: msg.unlock_type,
      unlockAt: msg.unlock_at,
      unlockRadiusMeters: msg.unlock_radius_meters,
      userDistanceMeters: msg.distance_meters,
      expiresAt: msg.expires_at,
      status: msg.status
    });

    // CRITICAL SECURITY CLAUSE: NEVER RETURN CIPHERTEXT OR PLAINTEXT IF LOCKED
    if (!evaluation.isUnlocked) {
      return {
        id: msg.id,
        locked: true as const,
        unlockType: msg.unlock_type,
        unlockAt: msg.unlock_at?.toISOString() || null,
        unlockRadiusMeters: msg.unlock_radius_meters,
        distanceMeters: msg.distance_meters ? Math.round(msg.distance_meters * 10) / 10 : undefined,
        expiresAt: msg.expires_at?.toISOString() || null,
        createdAt: msg.created_at.toISOString(),
        isExpired: evaluation.isExpired,
        reason: evaluation.reason
      };
    }

    // Server-side Decryption
    const decryptedContent = decryptContent(
      {
        ciphertext: msg.ciphertext,
        iv: msg.iv,
        authTag: msg.auth_tag
      },
      env.ENCRYPTION_KEY
    );

    return {
      id: msg.id,
      locked: false as const,
      content: decryptedContent,
      unlockType: msg.unlock_type,
      unlockAt: msg.unlock_at?.toISOString() || null,
      unlockRadiusMeters: msg.unlock_radius_meters,
      expiresAt: msg.expires_at?.toISOString() || null,
      createdAt: msg.created_at.toISOString()
    };
  }

  /**
   * Submit abuse report
   */
  public async reportMessage(messageId: string, reason: any, details?: string) {
    return await prisma.report.create({
      data: {
        messageId,
        reason,
        details
      }
    });
  }
}
