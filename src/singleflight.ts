/** SPDX-License-Identifier: MIT */
type Entry<T> = {
  promise: Promise<T>;
};

export class SingleFlight {
  private inflight = new Map<string, Entry<unknown>>();

  /**
   * Run `fn` once per key at a time; concurrent callers share its result.
   * `holdUntil` lets the leader keep the key claimed after `fn` resolves, for work that
   * continues in the background (a stream still being read and stored), so callers that
   * arrive meanwhile join it instead of starting a second upstream call.
   */
  async do<T>(
    key: string,
    fn: () => Promise<T>,
    holdUntil?: (value: T) => Promise<unknown> | undefined,
  ): Promise<{ value: T; shared: boolean }> {
    const existing = this.inflight.get(key) as Entry<T> | undefined;
    if (existing) {
      return { value: await existing.promise, shared: true };
    }
    const promise = fn();
    const entry: Entry<T> = { promise };
    this.inflight.set(key, entry);
    const release = () => {
      if (this.inflight.get(key) === entry) this.inflight.delete(key);
    };
    let value: T;
    try {
      value = await promise;
    } catch (e) {
      release();
      throw e;
    }
    const hold = holdUntil?.(value);
    if (hold) hold.then(release, release);
    else release();
    return { value, shared: false };
  }

  size(): number {
    return this.inflight.size;
  }
}
