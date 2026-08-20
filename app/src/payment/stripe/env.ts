import * as z from "zod";
import { paymentPlansSchema } from "../env";

// RAILWAY: defaults keep the server bootable without a Stripe account. The Stripe SDK
// constructor rejects an empty key, so the default is a non-empty inert placeholder;
// checkout fails with Stripe's own "Invalid API Key" until you set a real key.
export const stripeEnvSchema = paymentPlansSchema.extend({
  STRIPE_API_KEY: z.string().default("sk_test_not_configured"),
  STRIPE_WEBHOOK_SECRET: z.string().default("whsec_not_configured"),
});
