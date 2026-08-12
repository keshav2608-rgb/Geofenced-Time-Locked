import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

export interface AnonymousSessionRequest extends Request {
  sessionId?: string;
}

export function anonymousSessionMiddleware(req: AnonymousSessionRequest, res: Response, next: NextFunction) {
  let sessionId = req.cookies?.['geo_anon_sid'];

  if (!sessionId) {
    sessionId = crypto.randomUUID();
    res.cookie('geo_anon_sid', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 365 * 24 * 60 * 60 * 1000 // 1 Year
    });
  }

  req.sessionId = sessionId;
  next();
}
