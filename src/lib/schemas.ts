import { z } from 'zod';
import { SHOWCASE_INTRO_MAX } from './showcase';
import { CUSTOM_DESC_MAX, CUSTOM_LETTER_MAX, CUSTOM_NAME_MAX, CUSTOM_PARTS_MAX, CUSTOM_SHORT_MAX } from './crochet/custom';
import { NOTE_MAX, NOTE_SIZE, NOTE_TEXT_MAX } from './crochet/notes';
import { ALL_SYMS } from './crochet/stitches';
import type { BuiltinId, CustomId } from './crochet/types';
import { SHARE_NAME_MAX } from '@/lib/share';

// API 요청 본문 검증 스키마 (클라이언트·서버 공용)

/** 도식에서 끌어 옮긴 자리 (한 단) */
const shift = z.number().min(-5000).max(5000);
const rowMovesSchema = z.object({
  n: z.number().int().min(0).max(9999),
  k: z.string().max(24),
  s: z.record(z.string().regex(/^(\d{1,4}|[tpn])$/), z.tuple([shift, shift, z.number().min(-180).max(180)])),
});

const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

/** 도식 위에 적은 글자 */
const noteSchema = z.object({
  id: z.string().min(1).max(64),
  x: shift,
  y: shift,
  text: z.string().min(1).max(NOTE_TEXT_MAX),
  size: z.number().min(NOTE_SIZE.min).max(NOTE_SIZE.max),
  color: colorSchema.optional(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  align: z.enum(['left', 'right']).optional(),
});

export const partSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().max(60),
  qty: z.number().int().min(1).max(99),
  shape: z.enum(['circle', 'oval', 'square', 'flat']),
  join: z.enum(['joined', 'spiral']),
  flatDir: z.enum(['turn', 'oneway', 'round']).optional(),
  aroundView: z.enum(['fold', 'full']).optional(),
  foldKeep: z.number().int().min(2).max(6).optional(),
  setView: z.enum(['fold', 'full']).optional(),
  text: z.string().max(20_000),
  colors: z.record(z.string(), z.string().max(32)),
  moves: z.record(z.string().regex(/^\d{1,4}$/), rowMovesSchema).optional(),
  notes: z.array(noteSchema).max(NOTE_MAX).optional(),
  progress: z.number().int().min(0).max(9999).optional(),
});

/** 내 기호의 조각 (좌표는 기호 칸 30×30 기준) */
export const customPartSchema = z.object({
  sym: z.string().refine((v): v is BuiltinId => (ALL_SYMS as string[]).includes(v)),
  n: z.number().int().min(1).max(9).optional(),
  x: z.number().min(-30).max(30),
  y: z.number().min(-30).max(30),
  scale: z.number().min(0.3).max(2.5),
  rot: z.number().min(-180).max(180),
  flip: z.boolean().optional(),
  color: colorSchema.optional(),
});

/** 내 기호 */
export const customSymbolSchema = z.object({
  id: z.string().regex(/^u_[a-z0-9]{6,32}$/).transform((v) => v as CustomId),
  name: z.string().trim().min(1).max(CUSTOM_NAME_MAX),
  short: z.string().trim().min(1).max(CUSTOM_SHORT_MAX),
  kind: z.enum(['parts', 'letter']),
  parts: z.array(customPartSchema).max(CUSTOM_PARTS_MAX),
  letter: z.string().trim().max(CUSTOM_LETTER_MAX).optional(),
  color: colorSchema.optional(),
  desc: z.string().trim().max(CUSTOM_DESC_MAX).optional(),
  consume: z.number().int().min(0).max(9),
  produce: z.number().int().min(0).max(9),
  height: z.number().int().min(0).max(4),
  standing: z.boolean().optional(),
  group: z.string().max(40),
});

const infoText = (max = 100) => z.string().max(max).optional();
export const workInfoSchema = z.object({
  yarn: infoText(),
  yarnColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  yarnAmount: infoText(30),
  hook: infoText(),
  size: infoText(),
  gauge: infoText(),
  started: infoText(40),
  finished: infoText(40),
  memo: infoText(1000),
});

export const projectDataSchema = z.object({
  parts: z.array(partSchema).min(1).max(50),
  activePartId: z.string(),
  symbols: z.array(customSymbolSchema).max(200).optional(),
  info: workInfoSchema.optional(),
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

export const shareCreateSchema = z.object({
  name: z.string().trim().max(SHARE_NAME_MAX).default(''),
  info: z.boolean().default(true),
});

export const sharePatchSchema = z.object({
  name: z.string().trim().max(SHARE_NAME_MAX).optional(),
  on: z.boolean().optional(),
  info: z.boolean().optional(),
  /** 새 주소로 다시 만들기 (예전 주소는 막힌다) */
  renew: z.boolean().optional(),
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
