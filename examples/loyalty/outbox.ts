import type { PosimosSDK } from '../../src/pos-sdk';
import { LoyaltyError, type LoyaltyClient } from './client';
import type { LoyaltyTransaction } from './types';

/** Keeps paid sales on the device until the provider has them: an order can be paid without a connection. */
export function createOutbox(pos: PosimosSDK, client: LoyaltyClient) {
  // One job after another, or two sales at once would overwrite each other's list.
  let queue: Promise<void> = Promise.resolve();
  const run = (job: () => Promise<void>): void => {
    queue = queue.then(job).catch((err) => console.warn('Loyalty: will try again with the next sale', err));
  };
  const load = async () => (await pos.storage.get<LoyaltyTransaction[]>('outbox')) ?? [];

  async function flush(): Promise<void> {
    const waiting = await load();
    while (waiting[0]) {
      try {
        await client.createTransaction(waiting[0]);
      } catch (err) {
        // 4xx is a no for good, 401 and 429 are not: keep those and everything else.
        const refused = err instanceof LoyaltyError && err.status < 500 && ![401, 429].includes(err.status);
        if (!refused) throw err;
        console.error('Loyalty: sale refused', err.status, waiting[0]);
      }
      waiting.shift();
      await pos.storage.set('outbox', waiting);
    }
  }

  return {
    send: () => run(flush),
    add(sale: LoyaltyTransaction): void {
      run(async () => pos.storage.set('outbox', [...(await load()), sale]));
      run(flush);
    },
  };
}
