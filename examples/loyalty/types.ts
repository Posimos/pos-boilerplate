/**
 * Generic loyalty-provider API shapes. Adapt field names to your provider.
 */

export interface LoyaltyAuth {
  url: string;
  token: string;
}

export interface LoyaltyApiResponse<T = unknown> {
  status: 'ok' | 'error';
  data?: T;
  message?: string;
}

export interface LoyaltyUser {
  firstName?: string;
  lastName?: string;
  phone?: string;
  /** Current redeemable balance in whole currency units (not cents). */
  balance: number;
}

export interface LoyaltyTransactionPayload {
  /** Stable identifier for this order — use clientTimestampMs. */
  id: string;
  code: string;
  /** Order subtotal in whole currency units (convert from cents). */
  sum: number;
  /** Points the customer redeemed on this order (whole units). */
  bonusPayed: number;
  products: { id: number; name: string; quantity: number; price: number }[];
  closedAt: string;
}

export type LoyaltyUserResponse = LoyaltyApiResponse<LoyaltyUser>;
export type LoyaltyCheckResponse = LoyaltyApiResponse;
export type LoyaltyTransactionResponse = LoyaltyApiResponse;
