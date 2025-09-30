import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

import { CustomError } from './errorHandler';
import { WebhookPayload, WebhookPayloadSchema } from '../types/github';
import logger from '../utils/logger';

export const validateWebhookPayload = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  try {
    const payload: WebhookPayload = WebhookPayloadSchema.parse(req.body);
    req.body = payload;
    logger.debug({ payload }, 'Webhook payload validated successfully');
    next();
  } catch (error) {
    if (error instanceof ZodError) {
      logger.warn({ errors: error.errors }, 'Invalid webhook payload structure');
      throw new CustomError(`Invalid webhook payload: ${error.errors[0].message}`, 400);
    }
    throw error;
  }
};