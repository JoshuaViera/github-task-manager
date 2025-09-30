import Groq from 'groq-sdk';

import { SubTask } from '../types/github';
import logger from '../utils/logger';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function generateSubTasks(title: string, description: string): Promise<SubTask[]> {
  logger.info({ title }, 'Generating sub-tasks with AI (Groq - FREE)');

  const prompt = `You are a project management assistant. Given an epic issue, break it down into actionable sub-tasks.

Epic Title: ${title}

Epic Description: ${description || 'No description provided'}

Generate 3-7 sub-tasks that would be needed to complete this epic. For each sub-task, provide:
1. A clear, concise title (max 80 characters)
2. A detailed description explaining what needs to be done

Return the response as a JSON array with this structure:
[
  {
    "title": "Sub-task title",
    "description": "Detailed description of what needs to be done"
  }
]

Only return valid JSON, no additional text.`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content:
            'You are a helpful assistant that breaks down project epics into manageable sub-tasks. Always respond with valid JSON only.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      model: 'llama-3.1-70b-versatile',
      temperature: 0.7,
      max_tokens: 1500,
    });

    const content = completion.choices[0].message.content?.trim();

    if (!content) {
      throw new Error('No content received from Groq');
    }

    logger.debug({ content }, 'Received AI response');

    const subTasks = JSON.parse(content) as SubTask[];

    if (!Array.isArray(subTasks) || subTasks.length === 0) {
      throw new Error('Invalid sub-tasks structure received from AI');
    }

    for (const task of subTasks) {
      if (!task.title || !task.description) {
        throw new Error('Sub-task missing required fields');
      }
    }

    logger.info({ count: subTasks.length }, 'Successfully generated sub-tasks');

    return subTasks;
  } catch (error) {
    logger.error({ error }, 'Failed to generate sub-tasks with AI');
    throw new Error(`AI service error: ${(error as Error).message}`);
  }
}