// The skis picker on the start menu: a swatch per pair. Locked ones show how many snowflakes they
// need; under the row, the lifetime count and a bar to the next pair. The pick is saved.
import { SKIS, isUnlocked, lifetime, nextUnlock, pick, picked, skisById, type Skis } from './gear';

export class Picker {
  private row: HTMLElement;
  private note: HTMLElement;
  private bar: HTMLElement;
  private current: Skis;

  constructor(el: HTMLElement, private onPick: (s: Skis) => void) {
    // ?skis=cyan tries a pair without unlocking it (for screenshots)
    const test = skisById(new URLSearchParams(location.search).get('skis'));
    this.current = test ?? picked(localStorage);
    el.innerHTML = '<div class="gear-head"><span>Skis</span><span class="gear-note"></span></div>'
      + '<div class="gear-row"></div><div class="gear-bar"><i></i></div>';
    this.row = el.querySelector('.gear-row')!;
    this.note = el.querySelector('.gear-note')!;
    this.bar = el.querySelector('.gear-bar i')!;
    for (const s of SKIS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.id = s.id;
      b.className = `swatch ${s.id}`;
      b.style.setProperty('--c', s.color);
      b.addEventListener('click', () => {
        if (!pick(localStorage, s.id)) return;
        this.current = s;
        this.onPick(s);
        this.refresh();
      });
      this.row.append(b);
    }
    this.onPick(this.current);
    this.refresh();
  }

  refresh(): void {
    const total = lifetime(localStorage);
    for (const b of Array.from(this.row.children) as HTMLButtonElement[]) {
      const s = skisById(b.dataset.id ?? null)!;
      const open = isUnlocked(s, total) || s === this.current;
      b.classList.toggle('locked', !open);
      b.classList.toggle('on', s === this.current);
      b.textContent = open ? '' : String(s.need);
      b.setAttribute('aria-label', open ? `${s.name} skis` : `${s.name} skis, ${s.need} snowflakes to unlock`);
      b.setAttribute('aria-pressed', String(s === this.current));
    }
    const next = nextUnlock(total);
    const prev = [...SKIS].reverse().find((s) => s.need <= total)?.need ?? 0;
    this.note.textContent = next ? `${total} flakes · ${next.name} at ${next.need}` : `${total} flakes · all unlocked`;
    this.bar.style.width = next ? `${Math.round(((total - prev) / (next.need - prev)) * 100)}%` : '100%';
  }
}
