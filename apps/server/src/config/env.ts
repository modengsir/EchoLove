import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  ADMIN_PASSWORD: z.string().min(8),
  LLM_PROVIDER: z.string().default("deepseek"),
  LLM_BASE_URL: z.string().url().default("https://api.deepseek.com/v1"),
  LLM_API_KEY: z.string().default(""),
  LLM_CHAT_MODEL: z.string().default("deepseek-chat"),
  LLM_EMBEDDING_MODEL: z.string().default("text-embedding-3-small")
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  return envSchema.parse(process.env);
}
