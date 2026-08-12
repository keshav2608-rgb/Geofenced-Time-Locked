import { Response, NextFunction } from 'express';
import { MessagesService } from './messages.service.js';
import { CreateMessageSchema, QueryNearbySchema, FetchMessageSchema, CreateReportSchema } from '@geo-time-lock/shared';
import { AnonymousSessionRequest } from '../../middleware/session.js';

const messagesService = new MessagesService();

export class MessagesController {
  public static async createMessage(req: AnonymousSessionRequest, res: Response, next: NextFunction) {
    try {
      const parsedBody = CreateMessageSchema.parse(req.body);
      const result = await messagesService.createMessage(parsedBody, req.sessionId);

      res.status(201).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getNearbyMessages(req: AnonymousSessionRequest, res: Response, next: NextFunction) {
    try {
      const query = QueryNearbySchema.parse(req.query);
      const messages = await messagesService.getNearbyMessages(query.lat, query.lng, query.radius);

      res.json({
        success: true,
        data: messages
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getMessageById(req: AnonymousSessionRequest, res: Response, next: NextFunction) {
    try {
      const id = req.params.id;
      const query = FetchMessageSchema.parse(req.query);

      const message = await messagesService.getMessageById(id, query.lat, query.lng);

      if (!message) {
        return res.status(404).json({
          error: {
            code: 'MESSAGE_NOT_FOUND',
            message: 'Message was not found or is no longer available.'
          }
        });
      }

      res.json({
        success: true,
        data: message
      });
    } catch (error) {
      next(error);
    }
  }

  public static async reportMessage(req: AnonymousSessionRequest, res: Response, next: NextFunction) {
    try {
      const id = req.params.id;
      const parsedBody = CreateReportSchema.parse(req.body);

      const report = await messagesService.reportMessage(id, parsedBody.reason, parsedBody.details);

      res.status(201).json({
        success: true,
        data: {
          reportId: report.id,
          messageId: report.messageId,
          status: 'REPORT_SUBMITTED'
        }
      });
    } catch (error) {
      next(error);
    }
  }
}
