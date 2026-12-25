// Beta sign-up for /fit-beta/: saves the address in a Resend segment and sends one email with the link.
// Environment variables (Vercel, never in the repo): RESEND_API_KEY (full access), RESEND_AUDIENCE_ID (the id of a Resend
// segment; Resend renamed audiences to segments), BETA_FROM (e.g. "Ime <beta@verified-domain>").
// Addresses are never logged.
import { createHash } from 'node:crypto';

const BETA = 'https://skiski-self.vercel.app/fit-gold/', PRIVACY = 'https://skiski-self.vercel.app/fit-beta/#zasebnost';
const reply = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export async function POST(request) {
  if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return reply(415, { ok: false, error: 'json' });
  const origin = request.headers.get('origin'), host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (origin && host && !(URL.canParse(origin) && new URL(origin).host === host)) return reply(403, { ok: false, error: 'origin' });

  let data; try { const text = await request.text(); data = text.length < 2000 ? JSON.parse(text) : null; } catch { data = null; }
  if (!data || typeof data !== 'object') return reply(400, { ok: false, error: 'address' });
  if (data.website) return reply(200, { ok: false });   // the hidden field was filled in: nothing is saved and ok stays false
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@<>"(),:;[\]\\]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(email)) return reply(400, { ok: false, error: 'address' });

  const { RESEND_API_KEY: key, RESEND_AUDIENCE_ID: segment, BETA_FROM: from } = process.env;
  if (!key || !segment || !from) return reply(503, { ok: false, error: 'closed' });

  const call = (path, body, headers = {}) => fetch('https://api.resend.com' + path, { method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { authorization: `Bearer ${key}`, ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }).catch(() => null);

  let saved = await call('/contacts', { email, segments: [{ id: segment }] });
  // Perhaps the contact exists already: then only the segment is needed.
  if (!saved?.ok && saved?.status !== 401 && saved?.status !== 403) saved = await call(`/contacts/${encodeURIComponent(email)}/segments/${encodeURIComponent(segment)}`);
  if (!saved?.ok) { console.error('beta: contact not saved', saved?.status ?? 'no answer'); return reply(502, { ok: false, error: 'contact' }); }

  // The key keeps repeated sign-ups with one address to one email in 24 hours.
  const sent = await call('/emails', { from, to: [email], subject: 'Lačne mišice: tvoja povezava do bete', text: TEXT, html: HTML }, { 'idempotency-key': 'fit-beta/' + createHash('sha256').update(email).digest('hex') });
  if (!sent?.ok) { console.error('beta: email not sent', sent?.status ?? 'no answer'); return reply(502, { ok: false, error: 'email' }); }
  return reply(200, { ok: true });
}

const TEXT = `Živjo!

Tukaj je tvoja povezava do bete aplikacije Lačne mišice:
${BETA}

Pred prvim vpisom:
1. Povezavo odpri na telefonu v Safariju (iPhone) ali Chromu (Android).
2. V meniju izberi »Dodaj na začetni zaslon« in aplikacijo odpiraj z ikono.
3. Vpisi so samo na tvojem telefonu. V nastavitvah občasno shrani varnostno kopijo.

To sporočilo dobivaš, ker je bil tvoj naslov vpisan na strani za beto. Če to nisi bil ti, ga prezri. Kako naslov izbrišemo: ${PRIVACY}
`;
const HTML = `<div style="font:16px/1.55 system-ui,-apple-system,sans-serif;color:#1b1a24;max-width:520px">
<p>Živjo!</p><p>Tukaj je tvoja povezava do bete aplikacije Lačne mišice:</p>
<p><a href="${BETA}" style="display:inline-block;padding:13px 24px;border-radius:99px;background:#d8bd7e;color:#1c1608;font-weight:600;text-decoration:none">Odpri beto</a></p>
<p style="font-size:14px"><a href="${BETA}" style="color:#80602a">${BETA}</a></p>
<p>Pred prvim vpisom:</p><ol><li>Povezavo odpri na telefonu v Safariju (iPhone) ali Chromu (Android).</li><li>V meniju izberi »Dodaj na začetni zaslon« in aplikacijo odpiraj z ikono.</li><li>Vpisi so samo na tvojem telefonu. V nastavitvah občasno shrani varnostno kopijo.</li></ol>
<p style="font-size:13px;color:#66616b">To sporočilo dobivaš, ker je bil tvoj naslov vpisan na strani za beto. Če to nisi bil ti, ga prezri. <a href="${PRIVACY}" style="color:#66616b">Kako naslov izbrišemo</a>.</p></div>`;
