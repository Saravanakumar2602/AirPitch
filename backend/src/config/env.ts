import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  AIRPITCH_MODE: z.enum(['live', 'demo']).default('demo'),
  AWS_REGION: z.string().default('ap-south-1'),
  DYNAMODB_TABLE_NAME: z.string().default('AirPitchTable'),
  OPENAQ_API_KEY: z.string().optional().default(''),
  OPENAQ_BASE_URL: z.string().url().default('https://api.openaq.org/v3'),
  OPENMETEO_BASE_URL: z
    .string()
    .url()
    .default('https://api.open-meteo.com/v1/air-quality')
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  return envSchema.parse(source);
}
