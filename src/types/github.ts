import { z } from 'zod';

// Zod schemas for validation
export const LabelSchema = z.object({
  id: z.number(),
  name: z.string(),
  color: z.string().optional(),
});

export const UserSchema = z.object({
  login: z.string(),
  id: z.number(),
});

export const IssueSchema = z.object({
  id: z.number(),
  number: z.number(),
  title: z.string(),
  body: z.string().nullable(),
  labels: z.array(LabelSchema),
  user: UserSchema,
  state: z.string(),
  html_url: z.string(),
});

export const RepositorySchema = z.object({
  id: z.number(),
  name: z.string(),
  full_name: z.string(),
  owner: UserSchema,
});

export const WebhookPayloadSchema = z.object({
  action: z.string(),
  issue: IssueSchema,
  repository: RepositorySchema,
  label: LabelSchema.optional(),
});

// TypeScript types derived from schemas
export type Label = z.infer<typeof LabelSchema>;
export type User = z.infer<typeof UserSchema>;
export type Issue = z.infer<typeof IssueSchema>;
export type Repository = z.infer<typeof RepositorySchema>;
export type WebhookPayload = z.infer<typeof WebhookPayloadSchema>;

// Additional types for internal use
export interface SubTask {
  title: string;
  description: string;
}

export interface GitHubIssueCreateParams {
  owner: string;
  repo: string;
  title: string;
  body: string;
  labels?: string[];
}