import { z } from 'zod';
import { normalizePlayerName, validatePlayerName } from '@/core/dsa/playerProfile';

export const clientIdSchema = z.string().uuid();

export const playerNameSchema = z
  .string()
  .transform(normalizePlayerName)
  .superRefine((val, ctx) => {
    const check = validatePlayerName(val);
    if (!check.ok) {
      ctx.addIssue({
        code: 'custom',
        message: check.error,
      });
    }
  });

export const caseStudyEnum = z.enum([
  'STACK_PARKING',
  'QUEUE_PARKING',
  'BINARY_TREE',
  'BST',
  'TOWERS_OF_HANOI',
]);

export const parkingActionEnum = z.enum([
  'ARRIVE',
  'TEMP_EXIT',
  'DEPART',
  'RE_ENTER',
  'REJECTED',
]);

export const logSchema = z.object({
  caseStudy: caseStudyEnum,
  vehicleNumber: z.number().int().min(1).max(10).nullable(),
  action: parkingActionEnum,
  slotIndex: z.number().int().min(0).max(9).nullable(),
  message: z.string().trim().min(1).max(255),
});

export const logBatchSchema = z.union([
  logSchema,
  z.array(logSchema).min(1).max(50),
]);

export const logQuerySchema = z.object({
  caseStudy: caseStudyEnum.optional(),
});

export const treeSchema = z.object({
  clientId: clientIdSchema,
  playerName: playerNameSchema,
  title: z.string().trim().min(1).max(60).default('Untitled tree'),
  treeType: z.enum(['BINARY_TREE', 'BST']),
  rawInput: z.string().trim().min(1).max(500),
  inorder: z.string().trim().min(1).max(500),
  preorder: z.string().trim().min(1).max(500),
  postorder: z.string().trim().min(1).max(500),
});

export const treeQuerySchema = z.object({
  treeType: z.enum(['BINARY_TREE', 'BST']).optional(),
});

export const scoreSchema = z
  .object({
    clientId: clientIdSchema,
    playerName: playerNameSchema,
    diskCount: z.number().int().min(3).max(7),
    movesUsed: z.number().int().min(1).max(10_000),
    optimalMoves: z.number().int().min(1),
    durationSeconds: z.number().int().min(1).max(86400),
  })
  .superRefine((data, ctx) => {
    const expectedOptimal = 2 ** data.diskCount - 1;
    if (data.optimalMoves !== expectedOptimal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `optimalMoves must equal 2^diskCount - 1 (${expectedOptimal})`,
        path: ['optimalMoves'],
      });
    }
    if (data.movesUsed < expectedOptimal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `movesUsed cannot be less than optimalMoves (${expectedOptimal})`,
        path: ['movesUsed'],
      });
    }
  });

export const scoreQuerySchema = z.object({
  diskCount: z.coerce.number().int().min(3).max(7).optional(),
});

export const difficultyEnum = z.enum(['Beginner', 'Intermediate', 'Boss']);

export const challengeScoreSchema = z.object({
  clientId: clientIdSchema,
  playerName: playerNameSchema,
  challengeId: z.string().trim().min(1).max(60),
  challengeTitle: z.string().trim().min(1).max(120),
  caseStudy: caseStudyEnum,
  difficulty: z.string().trim().min(1).max(20),
  xpEarned: z.number().int().min(0),
  movesUsed: z.number().int().min(0).max(10_000).nullable().optional(),
  durationSeconds: z.number().int().min(0).max(86400),
});

export const challengeScoreQuerySchema = z.object({
  caseStudy: caseStudyEnum.optional(),
  challengeId: z.string().trim().min(1).max(60).optional(),
  difficulty: difficultyEnum.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export type LogInput = z.infer<typeof logSchema>;
export type TreeInput = z.infer<typeof treeSchema>;
export type ScoreInput = z.infer<typeof scoreSchema>;
export type ChallengeScoreInput = z.infer<typeof challengeScoreSchema>;
export type ChallengeScoreQueryInput = z.infer<typeof challengeScoreQuerySchema>;