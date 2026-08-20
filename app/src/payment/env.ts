import * as z from "zod";

// RAILWAY: upstream requires every plan id at server startup. Defaulting them keeps a
// freshly deployed template bootable with no payment account; set them to the real plan
// ids from your Stripe / Lemon Squeezy / Polar dashboard to enable checkout.
export const paymentPlansSchema = z.object({
  PAYMENTS_HOBBY_SUBSCRIPTION_PLAN_ID: z.string().default("hobby-plan-id"),
  PAYMENTS_PRO_SUBSCRIPTION_PLAN_ID: z.string().default("pro-plan-id"),
  PAYMENTS_CREDITS_10_PLAN_ID: z.string().default("credits-10-plan-id"),
});
