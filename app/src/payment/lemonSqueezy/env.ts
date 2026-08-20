import * as z from "zod";
import { paymentPlansSchema } from "../env";

// RAILWAY: see the note in ../stripe/env.ts — defaults keep the server bootable.
export const lemonSqueezyEnvSchema = paymentPlansSchema.extend({
  LEMONSQUEEZY_API_KEY: z.string().default("not-configured"),
  LEMONSQUEEZY_WEBHOOK_SECRET: z.string().default("not-configured"),
  LEMONSQUEEZY_STORE_ID: z.string().default("not-configured"),
});
