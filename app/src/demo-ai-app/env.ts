import * as z from "zod";

// RAILWAY: the OpenAI SDK constructor rejects an empty key, so the default is a
// non-empty inert placeholder. Set OPENAI_API_KEY to enable the demo AI scheduler.
export const demoAiAppEnvSchema = z.object({
  OPENAI_API_KEY: z.string().default("sk-not-configured"),
});
