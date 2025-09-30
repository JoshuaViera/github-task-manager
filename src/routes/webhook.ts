import { Router, Request, Response, NextFunction } from 'express';

import { validateWebhookPayload } from '../middleware/webhookValidation';
import { verifyWebhookSignature } from '../middleware/webhookVerification';
import { generateSubTasks } from '../services/aiService';
import { createIssues } from '../services/githubService';
import { WebhookPayload } from '../types/github';
import logger from '../utils/logger';

const router = Router();

router.post(
  '/github',
  verifyWebhookSignature,
  validateWebhookPayload,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = req.body as WebhookPayload;

      logger.info(
        {
          action: payload.action,
          issueNumber: payload.issue.number,
          repository: payload.repository.full_name,
        },
        'Received webhook event'
      );

      // Only process 'labeled' actions
      if (payload.action !== 'labeled') {
        logger.debug(`Ignoring action: ${payload.action}`);
        res.status(200).json({ message: 'Event ignored' });
        return;
      }

      // Check if the label is 'epic'
      const hasEpicLabel = payload.issue.labels.some(
        (label) => label.name.toLowerCase() === 'epic'
      );

      if (!hasEpicLabel) {
        logger.debug('Issue does not have "epic" label');
        res.status(200).json({ message: 'Not an epic issue' });
        return;
      }

      logger.info(
        {
          issueNumber: payload.issue.number,
          title: payload.issue.title,
        },
        'Processing epic issue'
      );

      // Send immediate response to GitHub (webhook best practice)
      res.status(202).json({
        success: true,
        message: 'Epic received and is being processed',
        epicIssue: payload.issue.number,
      });

      // Process asynchronously after response is sent
      const [owner, repo] = payload.repository.full_name.split('/');
      
      processEpicAsync(
        payload.issue.title,
        payload.issue.body || '',
        owner,
        repo,
        payload.issue.number
      ).catch((error) => {
        logger.error(
          {
            error,
            epicIssue: payload.issue.number,
            repository: payload.repository.full_name,
          },
          'Failed to process epic asynchronously'
        );
      });
    } catch (error) {
      next(error);
    }
  }
);

// Async processing function that runs after webhook response
async function processEpicAsync(
  title: string,
  body: string,
  owner: string,
  repo: string,
  epicIssueNumber: number
): Promise<void> {
  try {
    // Generate sub-tasks using AI
    const subTasks = await generateSubTasks(title, body);

    logger.info(
      { count: subTasks.length, epicIssue: epicIssueNumber },
      'Generated sub-tasks'
    );

    // Create GitHub issues for each sub-task
    const createdIssues = await createIssues(owner, repo, subTasks, epicIssueNumber);

    logger.info(
      {
        epicIssue: epicIssueNumber,
        createdIssues: createdIssues.length,
      },
      'Successfully created sub-task issues'
    );
  } catch (error) {
    logger.error(
      {
        error,
        epicIssue: epicIssueNumber,
      },
      'Error in async epic processing'
    );
    throw error;
  }
}

export default router;