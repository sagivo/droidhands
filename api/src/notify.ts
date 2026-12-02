/**
 * Emails the owner when someone signs up, through Cloudflare Email Routing's `send_email` binding
 * (https://developers.cloudflare.com/email-routing/email-workers/send-email-workers/).
 */
import { EmailMessage } from 'cloudflare:email';
import type { Env } from './auth.js';

/**
 * Best effort: signing up must never fail or wait on this. Does nothing until the EMAIL binding and
 * SIGNUP_NOTIFY_FROM are set. The email is plain text, so a name from Google can't inject markup.
 */
export async function notifySignup(env: Env, user: { name?: string | null; email: string }): Promise<void> {
  const from = env.SIGNUP_NOTIFY_FROM?.trim();
  const to = env.SIGNUP_NOTIFY_TO?.trim();
  if (!env.EMAIL || !from || !to) return;
  try {
    // Header values must not contain line breaks (a Google name or email is user-controlled).
    const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ');
    const raw = [
      `From: DroidHands <${from}>`,
      `To: ${to}`,
      `Subject: New DroidHands signup: ${oneLine(user.email)}`,
      `Message-ID: <${crypto.randomUUID()}@${from.split('@')[1]}>`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: base64',
      '',
      btoa(String.fromCharCode(...new TextEncoder().encode(`A new user signed up.\n\nName: ${oneLine(user.name ?? '')}\nEmail: ${oneLine(user.email)}\n`))),
    ].join('\r\n');
    await env.EMAIL.send(new EmailMessage(from, to, raw));
  } catch (err) {
    console.error('api: signup email failed', err instanceof Error ? err.message : String(err));
  }
}
