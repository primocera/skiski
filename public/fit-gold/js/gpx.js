// Reads GPX and TCX files. Pure text in, numbers out, so it runs in the browser and in tests. The file never leaves the device.
const R = 6371000, rad = x => x * Math.PI / 180;
export const metres = (a, b) => { const p = rad(b.lat - a.lat), q = rad(b.lon - a.lon), h = Math.sin(p / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(q / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); };
const tag = (x, n) => { const m = x.match(new RegExp(`<(?:[\\w-]+:)?${n}\\b[^>]*>\\s*([^<]*?)\\s*<`, 'i')); return m ? m[1] : null; };
const num = x => { const n = parseFloat(x); return Number.isFinite(n) ? n : null; };
const SPORT = [[/run|jog|tek|^9$/i, 'run'], [/bik|cycl|rid|kolo|^1$/i, 'ride'], [/swim|plav/i, 'swim'], [/hik|walk|mount|pohod|hoja/i, 'hike']];
const sportOf = t => (SPORT.find(([r]) => r.test(t || '')) || [0, 'other'])[1];

function points(text) {
  const out = [];
  if (/<(?:[\w-]+:)?trkpt\b/i.test(text)) {
    for (const m of text.matchAll(/<(?:[\w-]+:)?trkpt\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:[\w-]+:)?trkpt>)/gi)) {
      const lat = num(m[1].match(/lat\s*=\s*["']([^"']+)/i)?.[1]), lon = num(m[1].match(/lon\s*=\s*["']([^"']+)/i)?.[1]), b = m[2] || '';
      out.push({ lat, lon, ele: num(tag(b, 'ele')), t: Date.parse(tag(b, 'time')) || null, hr: num(tag(b, 'hr')) });
    }
  } else for (const m of text.matchAll(/<(?:[\w-]+:)?Trackpoint\b[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?Trackpoint>/gi)) {
    const b = m[1], hr = b.match(/<(?:[\w-]+:)?HeartRateBpm\b[^>]*>[\s\S]*?<(?:[\w-]+:)?Value>\s*([\d.]+)/i);
    out.push({ lat: num(tag(b, 'LatitudeDegrees')), lon: num(tag(b, 'LongitudeDegrees')), ele: num(tag(b, 'AltitudeMeters')), t: Date.parse(tag(b, 'Time')) || null, hr: hr ? +hr[1] : null, d: num(tag(b, 'DistanceMeters')) });
  }
  return out;
}
// Metres climbed: a rise counts once it passes 3 m from the last low point, which filters out GPS jitter.
export function climb(eles) {
  let up = 0, ref = eles[0];
  for (const e of eles) { if (e >= ref + 3) { up += e - ref; ref = e; } else if (e < ref) ref = e; }
  return Math.round(up);
}
export const HIDE = 200;   // metres left out of the drawn route at both ends, so a home address is not visible
// Keeps only a shape in metres from its own corner. The real coordinates are not stored.
function shape(p) {
  const total = p.at(-1).d, ends = total > 6 * HIDE ? HIDE : 0, l = p.filter(x => x.lat !== null && x.d >= ends && x.d <= total - ends);
  if (l.length < 2) return [];
  const k = Math.cos(rad(l[0].lat)), step = Math.max(1, Math.ceil(l.length / 180)), xy = l.filter((_, i) => i % step === 0 || i === l.length - 1).map(x => [rad(x.lon - l[0].lon) * R * k, rad(l[0].lat - x.lat) * R, x.d / 1000]);
  const x0 = Math.min(...xy.map(a => a[0])), y0 = Math.min(...xy.map(a => a[1]));
  return xy.map(([x, y, d]) => [Math.round(x - x0), Math.round(y - y0), Math.round(d * 100) / 100]);
}
export function readTrack(text) {
  const raw = points(text); let last = null, d = 0, moving = 0; const p = [];
  for (const x of raw) {
    if (x.lat === null && x.d == null) continue;
    if (x.lat !== null && (Math.abs(x.lat) > 90 || x.lon === null || Math.abs(x.lon) > 180)) continue;
    if (last) {
      const step = x.d != null && last.raw != null ? Math.max(0, x.d - last.raw) : x.lat !== null && last.lat !== null ? metres(last, x) : 0;
      const dt = x.t && last.t ? (x.t - last.t) / 1000 : 0;
      if (dt > 0 && step / dt > 45) continue;             // a jump faster than 160 km/h is a GPS error
      d += step; if (dt > 0 && (step / dt >= 0.4 || dt <= 2)) moving += Math.min(dt, 600);
    }
    last = { ...x, raw: x.d, d }; p.push(last);
  }
  if (p.length < 2 || d < 50) return null;
  const t = p.find(x => x.t)?.t; if (!t) return null;
  const hr = p.filter(x => x.hr > 30 && x.hr < 250).map(x => x.hr), ele = p.filter(x => x.ele !== null).map(x => x.ele);
  const type = text.match(/<Activity\b[^>]*Sport\s*=\s*["']([^"']+)/i)?.[1] || tag(text.match(/<trk\b[\s\S]*?<trkseg/i)?.[0] || '', 'type');
  return { t, sport: sportOf(type), km: Math.round(d / 10) / 100, min: Math.round(moving / 6) / 10 || null, ...(ele.length > 1 ? { up: climb(ele) } : {}), ...(hr.length ? { hr: Math.round(hr.reduce((a, b) => a + b, 0) / hr.length) } : {}), pts: shape(p) };
}
