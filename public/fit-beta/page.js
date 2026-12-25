// The page works without this file except for the sign-up, the slides' buttons and the closer look.
const all = (s, r = document) => [...r.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- sign-up ---------- */
const SAY = {
  ok: 'Poslano. Povezava do bete je na poti na tvoj e-naslov. Če je čez nekaj minut še ni, poglej med neželeno pošto.',
  address: 'Preveri e-naslov, nekaj manjka.',
  closed: 'Prijava na beto še ni odprta. Tvoj naslov ni bil shranjen. Poskusi znova kasneje.',
  email: 'Naslov je shranjen, sporočila s povezavo pa ni bilo mogoče poslati. Poskusi znova čez nekaj minut.',
  failed: 'Prijava ni uspela. Poskusi znova čez nekaj minut.',
  offline: 'Ni povezave s strežnikom. Preveri internet in poskusi znova.',
};
for (const form of all('[data-beta]')) {
  const field = form.elements.email, button = form.querySelector('button'), msg = form.querySelector('.msg');
  const say = (key, cls = '') => { msg.className = 'msg ' + cls; msg.textContent = SAY[key] || key; };
  field.addEventListener('input', () => field.removeAttribute('aria-invalid'));
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (button.disabled) return;
    const email = field.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { field.setAttribute('aria-invalid', 'true'); say('address'); field.focus(); return; }
    button.disabled = true; say('Pošiljam …', 'wait');
    try {
      const r = await fetch('/api/beta', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, website: form.elements.website.value }) });
      const d = await r.json().catch(() => ({}));
      // Only an explicit ok counts as success. No function on the server (404, 405) means the same as no settings (503).
      if (r.ok && d.ok === true) { say('ok', 'ok'); form.reset(); }
      else say(r.status === 400 ? 'address' : [404, 405, 503].includes(r.status) ? 'closed' : d.error === 'email' ? 'email' : 'failed');
    } catch { say('offline'); }
    button.disabled = false;
  });
}

/* ---------- slides ---------- */
{
  const box = document.querySelector('.highlights'), track = box.querySelector('.track'), slides = all('.slide', track), dots = all('.dots button', box), play = box.querySelector('.play');
  let at = 0, timer;
  const mark = i => { if (i === at) return; dots[at].removeAttribute('aria-current'); dots[at = i].setAttribute('aria-current', 'true'); };
  const go = i => { i = (i + slides.length) % slides.length; mark(i); track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: still ? 'auto' : 'smooth' }); };
  dots.forEach((d, i) => { d.onclick = () => go(i); });
  track.addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(() => {
    if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 2) return mark(slides.length - 1);
    const d = slides.map(s => Math.abs(s.offsetLeft - slides[0].offsetLeft - track.scrollLeft)); mark(d.indexOf(Math.min(...d)));
  }, 120); }, { passive: true });
  track.addEventListener('keydown', e => { const n = { ArrowRight: at + 1, ArrowLeft: at - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); go(Math.max(0, Math.min(slides.length - 1, n))); });
  if (!still) {   // the bar in the dot is the clock: when it is full, the next slide comes
    const hold = (k, v) => { hold[k] = v; box.classList.toggle('hold', !!(hold.away || hold.mouse || hold.focus || hold.off)); };
    box.classList.add('moving'); play.hidden = false; hold('away', true);
    box.addEventListener('animationend', e => { if (e.animationName === 'grow') go(at + 1); });
    play.onclick = () => { hold('off', !hold.off); box.classList.toggle('off', hold.off); play.setAttribute('aria-label', hold.off ? 'Predvajaj slike' : 'Ustavi slike'); };
    track.addEventListener('pointerenter', e => e.pointerType === 'mouse' && hold('mouse', true)); track.addEventListener('pointerleave', () => hold('mouse', false));
    track.addEventListener('focus', () => hold('focus', track.matches(':focus-visible'))); track.addEventListener('blur', () => hold('focus', false));
    new IntersectionObserver(([e]) => hold('away', e.intersectionRatio < .5), { threshold: [0, .5, 1] }).observe(track);
  }
}

/* ---------- closer look ---------- */
{
  const img = document.querySelector('.picture img'), pills = all('[data-look]'); let want = '';
  for (const b of pills) b.onclick = async () => {
    pills.forEach(x => x.setAttribute('aria-pressed', x === b)); const src = want = `/fit-beta/img/${b.dataset.look}.webp`, next = new Image(); next.src = src; img.classList.add('swap');
    await next.decode().catch(() => {}); if (want !== src) return; setTimeout(() => { if (want !== src) return; img.src = src; img.alt = b.dataset.alt; img.classList.remove('swap'); }, still ? 0 : 200);
  };
}

/* ---------- scrolling ---------- */
if (!still) {
  const seen = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }, { rootMargin: '0px 0px -10% 0px', threshold: .05 });
  for (const el of all('main > section:not(.hero) > * > :not(.slide)')) if (el.getBoundingClientRect().top > innerHeight * .9) { el.classList.add('reveal'); seen.observe(el); }
  const p = document.querySelector('[data-light]'), words = all('strong', p); let frame = 0; p.classList.add('lights');
  const light = () => { frame = 0; const r = p.getBoundingClientRect(), k = (innerHeight * .85 - r.top) / (r.height + innerHeight * .4); words.forEach((w, i) => w.classList.toggle('lit', k >= (i + .5) / words.length)); };
  light(); addEventListener('scroll', () => { frame ||= requestAnimationFrame(light); }, { passive: true });
}
