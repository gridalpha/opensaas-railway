import { type EmailSender } from "@wasp.sh/spec";

// RAILWAY: upstream ships `provider: "Dummy"`, which Wasp rejects when building for
// production ("app.emailSender must not be set to Dummy when building for production").
// The Railway template ships a Mailpit service, so SMTP is the provider that works with
// no external account: SMTP_HOST/SMTP_PORT/SMTP_USERNAME/SMTP_PASSWORD point at it.
// Point those variables at SendGrid/Mailgun/Resend — or set MP_SMTP_RELAY_* on Mailpit —
// to deliver mail to real inboxes.
export const emailSender: EmailSender = {
  provider: "SMTP",
  defaultFrom: {
    name: "Open SaaS App",
    email: "noreply@example.com",
  },
};
