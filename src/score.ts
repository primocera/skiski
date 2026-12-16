// The score and the combo. Every trick (airs, butters, and later grinds) goes in with addTrick.
// Tricks chain into a combo while you keep doing them: the combo's points are multiplied by how
// many tricks are in it, and banked once you have been back on the snow for WINDOW seconds
// without another one. A crash throws the combo away.

export interface ComboTrick { name: string; points: number }

export class Score {
  static WINDOW = 2.5;   // seconds on the snow before the combo banks
  static MAX_MULT = 10;

  total = 0;             // banked points
  chain: ComboTrick[] = [];
  chainPoints = 0;       // the combo's points before the multiplier
  timer = 0;             // snow time since the last trick

  /** How many tricks the combo multiplies by. */
  get multiplier(): number { return Math.min(Score.MAX_MULT, Math.max(1, this.chain.length)); }

  /** What the combo would bank right now. */
  get comboValue(): number { return Math.round(this.chainPoints * this.multiplier); }

  /** A trick landed (or a grind finished): it joins the combo and the clock starts again. */
  addTrick(name: string, points: number): void {
    this.chain.push({ name, points });
    this.chainPoints += points;
    this.timer = 0;
  }

  /** Keep the combo alive without adding to it (in the air, on a rail, mid-press). */
  hold(): void { this.timer = 0; }

  /**
   * Time passes. `onSnow`: riding normally on the snow, which runs the combo clock down.
   * Returns the points banked this step (0 most of the time).
   */
  update(dt: number, onSnow: boolean): number {
    if (!this.chain.length) return 0;
    if (!onSnow) { this.timer = 0; return 0; }
    this.timer += dt;
    return this.timer >= Score.WINDOW ? this.bank() : 0;
  }

  /** Bank the combo now (the window ran out, or the run finished). Returns the points. */
  bank(): number {
    const p = this.comboValue;
    this.total += p;
    this.chain = []; this.chainPoints = 0; this.timer = 0;
    return p;
  }

  /** A crash: the combo is lost. Returns what it was worth. */
  crash(): number {
    const lost = this.comboValue;
    this.chain = []; this.chainPoints = 0; this.timer = 0;
    return lost;
  }

  reset(): void { this.total = 0; this.chain = []; this.chainPoints = 0; this.timer = 0; }
}
