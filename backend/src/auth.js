// BetterAuth setup. Email + password to start; magic links via Resend.
// OAuth (Google / GitHub) can be added later by extending socialProviders.
//
// BetterAuth manages its own tables (users, sessions, accounts, verifications)
// via the schema in backend/schema.sql. We pass it our `pg` Pool so it shares
// the same connection.

import { betterAuth } from 'better-auth';
import { Resend } from 'resend';
import { pool } from './db.js';

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

if (!resend) {
  console.warn(
    '[auth] RESEND_API_KEY not set — emails (verify, reset) will be logged to stdout instead of sent.',
  );
}

async function sendMail({ to, subject, text }) {
  if (!resend) {
    console.log(`[auth/mail][stdout] to=${to} subject=${subject}\n${text}`);
    return;
  }
  const from = process.env.MAIL_FROM || 'ADHD OS <onboarding@resend.dev>';
  await resend.emails.send({ from, to, subject, text });
}

export const auth = betterAuth({
  database: pool,
  baseURL: process.env.BACKEND_URL || 'http://localhost:8787',
  trustedOrigins: (process.env.TRUSTED_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // flip to true once email sending is wired
    minPasswordLength: 8,
    maxPasswordLength: 128,
    sendResetPassword: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: 'Reset your ADHD OS passphrase',
        text:
          `Someone asked to reset the passphrase for this account.\n\n` +
          `If that was you, open this link within 1 hour:\n${url}\n\n` +
          `If it wasn't you, ignore this email — your account stays unchanged.`,
      });
    },
  },

  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: 'Verify your ADHD OS account',
        text:
          `Welcome to ADHD OS. Confirm this email by opening the link:\n${url}\n\n` +
          `If this wasn't you, ignore this email.`,
      });
    },
  },

  // Sessions live 30 days; the cookie is refreshed on every authenticated request.
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24, // re-issue cookie if older than 1 day
  },

  // OAuth providers. Empty when credentials aren't set — only enabled
  // providers show up in /auth/sign-in/social. Add more (github, apple,
  // microsoft, ...) the same way; BetterAuth has built-ins.
  socialProviders: {
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
  },

  // Account linking: same email across email/password and OAuth → one user.
  // Without this, signing in with Google on an existing email/password account
  // creates a second user. Trusted providers list keeps the merge safe.
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['google'],
    },
  },
});
