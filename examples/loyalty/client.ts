import type {
  LoyaltyCheckResponse,
  LoyaltyTransactionPayload,
  LoyaltyTransactionResponse,
  LoyaltyUserResponse,
} from './types';

/**
 * Build a loyalty-provider transaction payload from a Posimos order.
 * Posimos stores money in integer cents; most loyalty backends use whole units.
 */
export function buildTransactionPayload(order: any, code: string, bonusPayed: number): LoyaltyTransactionPayload {
  return {
    id: String(order.clientTimestampMs),
    code,
    sum: Math.round(order.subtotalCents / 100),
    bonusPayed,
    products: order.items.map((item: any) => ({
      id: item.productId,
      name: item.productName,
      quantity: item.quantity,
      price: Math.round(item.pricePerUnitCents / 100),
    })),
    closedAt: new Date().toISOString(),
  };
}

/**
 * Minimal HTTP client for a generic loyalty REST API.
 * Endpoints shown are illustrative — adjust for your provider.
 */
export class LoyaltyClient {
  constructor(
    private readonly apiUrl: string,
    private readonly apiToken: string,
  ) {}

  /** Fetch a customer by scanned card code. */
  getUser(code: string): Promise<LoyaltyUserResponse> {
    return this.request(`/api/public/users/${encodeURIComponent(code)}`);
  }

  /** Pre-validate a redemption before committing — e.g. check eligible products. */
  check(payload: LoyaltyTransactionPayload): Promise<LoyaltyCheckResponse> {
    return this.request('/api/public/check', { method: 'POST', body: JSON.stringify(payload) });
  }

  /** Record the finalised transaction after the order closes. */
  createTransaction(payload: LoyaltyTransactionPayload): Promise<LoyaltyTransactionResponse> {
    return this.request('/api/public/transactions', { method: 'POST', body: JSON.stringify(payload) });
  }

  private async request<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${this.apiUrl}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.apiToken}`,
        'Content-Type': 'application/json',
        ...((options?.headers as Record<string, string>) ?? {}),
      },
    });
    return res.json() as Promise<T>;
  }
}
