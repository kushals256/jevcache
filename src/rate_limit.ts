/** SPDX-License-Identifier: MIT */
type Bucket = { tokens: number; updated: number };

/** Token bucket per client key. A bucket that has refilled completely is equivalent to no bucket. */
export class RateLimiter {
  private buckets = new Map<string, Bucket>();
  private calls = 0;

  constructor(
    private rpm: number,
    /** Sweep idle buckets every N calls so a stream of distinct keys cannot grow memory without bound. */
    private sweepEvery = 1024,
  ) {}

  allow(key: string, now = Date.now()): boolean {
    if (this.rpm <= 0) return true;
    if (++this.calls % this.sweepEvery === 0) this.sweep(now);
    const rate = this.rpm / 60_000;
    let b = this.buckets.get(key);
    if (!b) {
      b = { tokens: this.rpm, updated: now };
      this.buckets.set(key, b);
    }
    b.tokens = Math.min(this.rpm, b.tokens + (now - b.updated) * rate);
    b.updated = now;
    if (b.tokens < 1) return false;
    b.tokens -= 1;
    return true;
  }

  /** Drop buckets that would be full by now; they carry no state. */
  sweep(now = Date.now()): void {
    const fullAfterMs = 60_000;
    for (const [k, b] of this.buckets) {
      if (now - b.updated >= fullAfterMs) this.buckets.delete(k);
    }
  }

  size(): number {
    return this.buckets.size;
  }
}
