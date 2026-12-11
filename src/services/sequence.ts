export class SignSequence {
  private signs: string[] = [];
  private current: string | null = null;
  private currentStart = 0;
  private emittedCurrent = false;
  private lastSignTime = 0;

  private readonly stabilityMs: number;
  private readonly dedupeMs: number;
  private readonly flushPauseMs: number;

  private onFlush: (signs: string[]) => void;

  constructor(
    onFlush: (signs: string[]) => void,
    opts?: {
      stabilityMs?: number;
      dedupeMs?: number;
      flushPauseMs?: number;
    }
  ) {
    this.onFlush = onFlush;
    this.stabilityMs = opts?.stabilityMs ?? 700; // hold a sign this long to confirm
    this.dedupeMs = opts?.dedupeMs ?? 1200; // min gap between repeated same sign
    this.flushPauseMs = opts?.flushPauseMs ?? 2500; // pause before sending to LLM
  }

  /**
   * Call every detection tick with the currently recognized sign (or null).
   * Automatically flushes to onFlush after a pause in signing.
   */
  update(detectedSign: string | null, now: number): void {
    if (detectedSign) {
      if (detectedSign === this.current) {
        // Same sign continuing - confirm after stability window
        if (!this.emittedCurrent && now - this.currentStart >= this.stabilityMs) {
          const lastSame =
            this.signs.length > 0 ? this.signs[this.signs.length - 1] : null;
          if (
            lastSame !== detectedSign ||
            now - this.lastSignTime >= this.dedupeMs
          ) {
            this.signs.push(detectedSign);
            this.lastSignTime = now;
            this.emittedCurrent = true;
          }
        }
      } else {
        // New or changed sign
        this.current = detectedSign;
        this.currentStart = now;
        this.emittedCurrent = false;
      }
    } else {
      // No sign detected - reset current tracking
      this.current = null;
      this.emittedCurrent = false;
    }

    // Flush after a pause in signing activity
    if (
      this.signs.length > 0 &&
      now - this.lastSignTime >= this.flushPauseMs
    ) {
      this.flush();
    }
  }

  /** Manually flush the buffered signs to the callback and clear. */
  flush(): void {
    if (this.signs.length === 0) return;
    const snapshot = [...this.signs];
    this.signs = [];
    this.current = null;
    this.emittedCurrent = false;
    this.lastSignTime = 0;
    this.onFlush(snapshot);
  }

  /** Clear the buffer without flushing. */
  clear(): void {
    this.signs = [];
    this.current = null;
    this.emittedCurrent = false;
    this.lastSignTime = 0;
  }

  get buffered(): string[] {
    return [...this.signs];
  }

  get isEmpty(): boolean {
    return this.signs.length === 0;
  }
}
