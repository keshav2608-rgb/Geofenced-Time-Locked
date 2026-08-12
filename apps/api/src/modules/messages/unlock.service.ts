import { UnlockType } from '@geo-time-lock/shared';

export interface UnlockContext {
  unlockType: UnlockType;
  unlockAt?: Date | null;
  unlockRadiusMeters: number;
  userDistanceMeters?: number | null;
  expiresAt?: Date | null;
  status: string;
}

export interface UnlockEvaluationResult {
  isUnlocked: boolean;
  isExpired: boolean;
  reason?: string;
  timeSatisfied: boolean;
  locationSatisfied: boolean;
}

export class UnlockService {
  public static evaluate(ctx: UnlockContext): UnlockEvaluationResult {
    const now = new Date();

    // Check expiration
    if (ctx.expiresAt && now > ctx.expiresAt) {
      return {
        isUnlocked: false,
        isExpired: true,
        reason: 'MESSAGE_EXPIRED',
        timeSatisfied: false,
        locationSatisfied: false
      };
    }

    if (ctx.status !== 'ACTIVE') {
      return {
        isUnlocked: false,
        isExpired: false,
        reason: 'MESSAGE_INACTIVE',
        timeSatisfied: false,
        locationSatisfied: false
      };
    }

    // Evaluate Time Condition
    let timeSatisfied = true;
    if (ctx.unlockType === UnlockType.TIME || ctx.unlockType === UnlockType.TIME_AND_LOCATION) {
      if (!ctx.unlockAt) {
        timeSatisfied = false;
      } else {
        timeSatisfied = now >= ctx.unlockAt;
      }
    }

    // Evaluate Location Condition
    let locationSatisfied = true;
    if (ctx.unlockType === UnlockType.LOCATION || ctx.unlockType === UnlockType.TIME_AND_LOCATION) {
      if (ctx.userDistanceMeters === undefined || ctx.userDistanceMeters === null) {
        locationSatisfied = false;
      } else {
        locationSatisfied = ctx.userDistanceMeters <= ctx.unlockRadiusMeters;
      }
    }

    // Combine evaluation according to unlock type
    let isUnlocked = false;
    switch (ctx.unlockType) {
      case UnlockType.TIME:
        isUnlocked = timeSatisfied;
        break;
      case UnlockType.LOCATION:
        isUnlocked = locationSatisfied;
        break;
      case UnlockType.TIME_AND_LOCATION:
        isUnlocked = timeSatisfied && locationSatisfied;
        break;
    }

    return {
      isUnlocked,
      isExpired: false,
      timeSatisfied,
      locationSatisfied,
      reason: isUnlocked ? undefined : 'UNLOCK_CONDITIONS_NOT_MET'
    };
  }
}
