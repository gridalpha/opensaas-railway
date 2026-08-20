import * as z from "zod";

// RAILWAY: the template wires these to a Railway managed S3 bucket, so file uploads work
// on a fresh deploy with no AWS account. AWS_S3_ENDPOINT is a Railway addition — leave it
// empty to talk to real AWS S3, set it to an S3-compatible endpoint otherwise.
export const fileUploadEnvSchema = z.object({
  AWS_S3_REGION: z.string().default("auto"),
  AWS_S3_IAM_ACCESS_KEY: z.string().default(""),
  AWS_S3_IAM_SECRET_KEY: z.string().default(""),
  AWS_S3_FILES_BUCKET: z.string().default(""),
  AWS_S3_ENDPOINT: z.string().default(""),
  // Presigned POST/GET URLs are used by the *browser*, and Chromium fails TLS ALPN
  // negotiation against Railway's path-style bucket URL even though server-side SDKs
  // accept it — so virtual-host addressing is the default here.
  AWS_S3_FORCE_PATH_STYLE: z.string().default("false"),
});
