import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  APP_URL: z.string().url(),
  JWT_SECRET: z.string().min(32, "JWT_SECRET minimal 32 karakter"),
  ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, "ENCRYPTION_KEY harus 64 karakter hex"),
});

export const env = schema.parse(process.env);
