// Personal settings from "Was this right?". On this device only, small steps, never past the caps. Safety checks never move.
export function calibrate(ex, past = []) {
  const f = past.filter(r => r?.feedback && !Array.isArray(r.feedback)).slice(-12), out = { sens: 1, target: {}, used: [] };
  let up = 0; for (const r of f) { const n = r.reps?.length || 0, t = r.feedback.repsTrue; if (Number.isFinite(t) && t > 0 && t !== n) up += n < t ? -0.12 : 0.12; }
  out.sens = Math.min(1.3, Math.max(0.7, 1 + up)); if (out.sens !== 1) out.used.push('reps');
  for (const c of ex.checks) {
    if (!c.personal || c.safety) continue;
    const hits = f.filter(r => r.feedback.wrongChecks?.includes(c.id)).length; if (hits < 2) continue; // one tap is not a pattern
    const step = Math.min(c.soft * 0.4, c.soft * 0.15 * (hits - 1)); out.target[c.id] = { lo: step, hi: step }; out.used.push(c.id);
  }
  return out;
}
