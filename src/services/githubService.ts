import { GitHubIssueCreateParams, SubTask } from '../types/github';
import logger from '../utils/logger';

const GITHUB_API_BASE = 'https://api.github.com';

interface GitHubIssueResponse {
  number: number;
  html_url: string;
  title: string;
}

async function createGitHubIssue(
  params: GitHubIssueCreateParams
): Promise<GitHubIssueResponse> {
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    throw new Error('GITHUB_TOKEN is not configured');
  }

  const url = `${GITHUB_API_BASE}/repos/${params.owner}/${params.repo}/issues`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      title: params.title,
      body: params.body,
      labels: params.labels || [],
    }),
  });

  if (!response.ok) {
    const error = (await response.json()) as { message: string };
    throw new Error(`GitHub API error: ${error.message || response.statusText}`);
  }

  return (await response.json()) as GitHubIssueResponse;
}

export async function createIssues(
  owner: string,
  repo: string,
  subTasks: SubTask[],
  epicIssueNumber: number
): Promise<GitHubIssueResponse[]> {
  logger.info(
    {
      owner,
      repo,
      epicIssueNumber,
      subTaskCount: subTasks.length,
    },
    'Creating GitHub issues for sub-tasks'
  );

  const createdIssues: GitHubIssueResponse[] = [];

  for (const [index, subTask] of subTasks.entries()) {
    try {
      const issueBody = `${subTask.description}

---
**Part of Epic:** #${epicIssueNumber}
**Sub-task ${index + 1} of ${subTasks.length}**`;

      const issue = await createGitHubIssue({
        owner,
        repo,
        title: subTask.title,
        body: issueBody,
        labels: ['sub-task', 'auto-generated'],
      });

      createdIssues.push(issue);

      logger.info(
        {
          issueNumber: issue.number,
          title: issue.title,
        },
        'Created sub-task issue'
      );
    } catch (error) {
      logger.error(
        {
          error,
          subTask: subTask.title,
        },
        'Failed to create sub-task issue'
      );
      // Continue creating other issues even if one fails
    }
  }

  return createdIssues;
}