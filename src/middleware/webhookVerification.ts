import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';

import { CustomError } from './errorHandler';
import logger from '../utils/logger';

export const verifyWebhookSignature = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const signature = req.headers['x-hub-signature-256'] as string;
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  if (!secret) {
    logger.error('GITHUB_WEBHOOK_SECRET is not configured');
    throw new CustomError('Webhook secret not configured', 500);
  }

  if (!signature) {
    logger.warn('Missing webhook signature in request');
    throw new CustomError('Missing webhook signature', 401);
  }

  const body = JSON.stringify(req.body);
  const hmac = crypto.createHmac('sha256', secret);
  const digest = `sha256=${hmac.update(body).digest('hex')}`;

  const isValid = crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));

  if (!isValid) {
    logger.warn('Invalid webhook signature');
    throw new CustomError('Invalid webhook signature', 401);
  }

  logger.debug('Webhook signature verified successfully');
  next();
};