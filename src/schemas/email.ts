import { z } from "zod";

const fromField = z.union([
  z.email(),
  z.string().regex(/^.+ <[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}>$/),
]);

const smtpBase = z.object({
  host: z.string().min(1),
  port: z.number().int().positive(),
  user: z.string().min(1),
  pass: z.string().min(1),
});

export const sendSchema = smtpBase.extend({
  from: fromField.optional(),
  to: z.email(),
  subject: z.string().min(1),
  text: z.string().min(1),
  html: z.string().optional(),
});

export const batchSchema = smtpBase.extend({
  from: fromField.optional(),
  recipients: z.array(z.email()).min(1),
  subject: z.string().min(1),
  text: z.string().min(1),
  html: z.string().optional(),
});

export type SendInput = z.infer<typeof sendSchema>;
export type BatchInput = z.infer<typeof batchSchema>;
