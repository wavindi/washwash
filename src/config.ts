import { z } from 'zod';

const publicConfigSchema = z.object({
  supabaseUrl: z.string().url().optional(),
  supabaseAnonKey: z.string().min(20).optional(),
  demoMode: z.boolean(),
  sentryDsn: z.string().url().optional(),
});

const optional = (value: string | undefined) => value?.trim() || undefined;

export const config = publicConfigSchema.parse({
  supabaseUrl: optional(process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: optional(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY),
  demoMode: process.env.EXPO_PUBLIC_ENABLE_DEMO_MODE !== 'false',
  sentryDsn: optional(process.env.EXPO_PUBLIC_SENTRY_DSN),
});

export const backendConfigured = Boolean(config.supabaseUrl && config.supabaseAnonKey);
