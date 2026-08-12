import { z } from 'zod';

export enum UnlockType {
  TIME = 'TIME',
  LOCATION = 'LOCATION',
  TIME_AND_LOCATION = 'TIME_AND_LOCATION'
}

export enum MessageStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  FLAGGED = 'FLAGGED',
  BLOCKED = 'BLOCKED'
}

// Zod Schema for Creating Message
export const CreateMessageSchema = z.object({
  content: z.string().min(1, 'Message content cannot be empty').max(5000, 'Message exceeds 5000 chars'),
  latitude: z.number().min(-90).max(90, 'Invalid latitude'),
  longitude: z.number().min(-180).max(180, 'Invalid longitude'),
  radiusMeters: z.number().int().min(10, 'Minimum radius 10m').max(10000, 'Maximum radius 10km'),
  unlockAt: z.string().datetime({ offset: true }).nullable().optional(),
  unlockType: z.nativeEnum(UnlockType),
  expiresAt: z.string().datetime({ offset: true }).nullable().optional(),
  communityId: z.string().uuid().optional()
}).refine((data) => {
  if (data.unlockType === UnlockType.TIME || data.unlockType === UnlockType.TIME_AND_LOCATION) {
    return !!data.unlockAt;
  }
  return true;
}, {
  message: 'unlockAt timestamp is required for TIME and TIME_AND_LOCATION unlock conditions',
  path: ['unlockAt']
});

export type CreateMessageInput = z.infer<typeof CreateMessageSchema>;

// Zod Schema for Querying Nearby Messages
export const QueryNearbySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().min(10).max(50000).default(5000)
});

export type QueryNearbyInput = z.infer<typeof QueryNearbySchema>;

// Zod Schema for Unlocking / Fetching Specific Message
export const FetchMessageSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional()
});

export type FetchMessageInput = z.infer<typeof FetchMessageSchema>;

// Zod Schema for Reporting Message
export const CreateReportSchema = z.object({
  reason: z.enum(['HARASSMENT', 'THREAT', 'SPAM', 'ILLEGAL_CONTENT', 'SEXUAL_CONTENT', 'OTHER']),
  details: z.string().max(1000).optional()
});

export type CreateReportInput = z.infer<typeof CreateReportSchema>;

// API Response Models
export interface LockedMessageMeta {
  id: string;
  locked: true;
  unlockType: UnlockType;
  unlockAt?: string | null;
  unlockRadiusMeters: number;
  distanceMeters?: number;
  expiresAt?: string | null;
  createdAt: string;
}

export interface UnlockedMessageData {
  id: string;
  locked: false;
  content: string;
  unlockType: UnlockType;
  unlockAt?: string | null;
  unlockRadiusMeters: number;
  expiresAt?: string | null;
  createdAt: string;
}

export type MessageResponse = LockedMessageMeta | UnlockedMessageData;
