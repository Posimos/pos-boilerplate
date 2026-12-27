import type { PosimosSDK, SdkOrder } from '../../src/pos-sdk';
import type { LoyaltyAuth, LoyaltyTransaction, LoyaltyUser } from './types';

/** The provider answered, but not with a yes. */
export class LoyaltyError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function buildTransaction(order: SdkOrder, code: string, bonusPayed: number): LoyaltyTransaction {
  return {
    id: String(order.clientTimestampMs),
    code,
    sum: order.totalCents / 100,
    bonusPayed,
    // The sum of the line, not price x quantity: weighted goods have grams and a price per 100 g.
    products: order.items.map((item) => ({
      id: item.productId,
      name: item.productName,
      quantity: item.quantity,
      sum: item.totalCents / 100,
    })),
  };
}

/** What our discount really took off, in points. Promotions and discounts of others are not in it. */
export function spentPoints(order: SdkOrder): number {
  if (!order.appContext?.isDiscountOwner) return 0;
  return order.items.reduce((sum, item) => sum + item.otherDiscountCents, 0) / 100;
}

/** The calls go through Posimos, so the provider needs no CORS headers for the register. */
export class LoyaltyClient {
  constructor(private readonly pos: PosimosSDK, private readonly auth: LoyaltyAuth) {}

  /** null when the card is not known. */
  async getUser(code: string): Promise<LoyaltyUser | null> {
    try {
      const res = await this.request(`/users/${encodeURIComponent(code)}`);
      return await res.json();
    } catch (err) {
      if (err instanceof LoyaltyError && err.status === 404) return null;
      throw err;
    }
  }

  /** Whether the provider would take this sale, for example because of excluded products. */
  async check(transaction: LoyaltyTransaction): Promise<boolean> {
    try {
      await this.request('/check', transaction);
      return true;
    } catch (err) {
      if (err instanceof LoyaltyError && err.status === 422) return false;
      throw err;
    }
  }

  async createTransaction(transaction: LoyaltyTransaction): Promise<void> {
    await this.request('/transactions', transaction);
  }

  private async request(path: string, body?: object): Promise<Response> {
    const res = await this.pos.api.fetchExternal(this.auth.url + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${this.auth.token}`, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    if (!res.ok) throw new LoyaltyError(res.status, `The loyalty service answered ${res.status}`);
    return res;
  }
}
