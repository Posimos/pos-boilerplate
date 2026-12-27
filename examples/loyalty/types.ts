/** Shapes of a made-up loyalty provider. Change them to those of yours. */

/** Settings of one merchant. Your server writes them to `pos.extras`. */
export interface LoyaltyAuth {
  url: string;
  token: string;
}

export interface LoyaltyUser {
  firstName?: string;
  lastName?: string;
  phone?: string;
  /** Points to spend. One point is worth one unit of the currency, 12.5 points are possible. */
  balance: number;
}

/** Amounts are in units of the currency, not in cents. */
export interface LoyaltyTransaction {
  /** Stays the same when the same sale is sent again. */
  id: string;
  /** Card number. */
  code: string;
  sum: number;
  /** Points spent on this order. */
  bonusPayed: number;
  products: { id: number; name: string; quantity: number; sum: number }[];
}
