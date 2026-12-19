import { z } from 'zod';
import { SHOWCASE_INTRO_MAX } from './showcase';

// API 요청 본문 검증 스키마 (클라이언트·서버 공용)

export const partSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().max(60),
  qty: z.number().int().min(1).max(99),
  shape: z.enum(['circle', 'oval', 'square', 'flat']),
  join: z.enum(['joined', 'spiral']),
  flatDir: z.enum(['turn', 'oneway', 'round']).optional(),
  aroundView: z.enum(['fold', 'full']).optional(),
  foldKeep: z.number().int().min(2).max(6).optional(),
  text: z.string().max(20_000),
  colors: z.record(z.string(), z.string().max(32)),
});

export const projectDataSchema = z.object({
  parts: z.array(partSchema).min(1).max(50),
  activePartId: z.string(),
});

export const createProjectSchema = z.object({
  title: z.string().min(1).max(100),
  data: projectDataSchema.optional(),
});

export const updateProjectSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  data: projectDataSchema.optional(),
});

export const showcaseSchema = z.object({
  on: z.boolean(),
  intro: z.string().max(SHOWCASE_INTRO_MAX).default(''),
});

export const issueSchema = z.object({
  title: z.string().min(2).max(200),
  body: z.string().max(30_000).default(''),
  kind: z.enum(['bug', 'feature', 'question', 'pattern']).default('question'),
});

export type IssueInput = z.infer<typeof issueSchema>;

/** 앱에서 다는 문의 답글 */
export const commentSchema = z.object({
  body: z.string().trim().min(1, '내용을 적어 주세요.').max(10_000),
});
