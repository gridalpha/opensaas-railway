import * as z from "zod";
import { paymentPlansSchema } from "../env";

// RAILWAY: see the note in ../stripe/env.ts — defaults keep the server bootable.
export const polarEnvSchema = paymentPlansSchema.extend({
  POLAR_ORGANIZATION_ACCESS_TOKEN: z.string().default("not-configured"),
  POLAR_SANDBOX_MODE: z.string().default("true"),
  POLAR_WEBHOOK_SECRET: z.string().default("not-configured"),
});
