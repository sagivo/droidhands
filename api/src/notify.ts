/** Emails the owner when someone signs up, through Resend (https://resend.com/docs/api-reference/emails/send-email). */
import type { Env } from './auth.js';

const DEFAULT_FROM = 'DroidHands <onboarding@resend.dev>';

/**
 * Best effort: signing up must never fail or wait on this. Does nothing until RESEND_API_KEY and
 * SIGNUP_NOTIFY_TO are set. The email is plain text, so a name from Google can't inject markup.
 */
export async function notifySignup(env: Env, user: { name?: string | null; email: string }): Promise<void> {
  const key = env.RESEND_API_KEY?.trim();
  const to = env.SIGNUP_NOTIFY_TO?.trim();
  if (!key || !to) return;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.SIGNUP_NOTIFY_FROM?.trim() || DEFAULT_FROM,
        to: [to],
        subject: `New DroidHands signup: ${user.email}`,
        text: `A new user signed up.\n\nName: ${user.name ?? ''}\nEmail: ${user.email}\n`,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error(`api: signup email failed: Resend answered ${res.status}`);
  } catch (err) {
    console.error('api: signup email failed', err instanceof Error ? err.message : String(err));
  }
}
