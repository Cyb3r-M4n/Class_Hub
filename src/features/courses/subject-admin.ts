import { z } from "zod";

export const createSubjectSchema = z.object({
  promotionId: z.string().uuid(),
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().toUpperCase().min(2).max(20)
    .regex(/^[A-Z0-9][A-Z0-9_-]*$/, "Code matière invalide."),
});

export const createPromotionSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().toUpperCase().min(2).max(20)
    .regex(/^[A-Z0-9][A-Z0-9_-]*$/, "Code promotion invalide."),
  level: z.string().trim().min(1).max(10),
});
