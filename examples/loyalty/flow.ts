import type { PosimosSDK, SdkOrder } from '../../src/pos-sdk';
import { buildTransaction, type LoyaltyClient } from './client';

/** Where the card number waits until the order is paid. */
export const cardKey = (order: SdkOrder): string => `card:${order.clientTimestampMs}`;

/** Card number, customer, points to spend, discount. */
export async function runLoyaltyFlow(pos: PosimosSDK, client: LoyaltyClient): Promise<void> {
  const order = await pos.orders.getCurrent();
  if (!order) {
    pos.interface.notify({ message: 'Open an order first', severity: 'warn' });
    return;
  }

  const input = await pos.interface.prompt({
    title: 'Loyalty program',
    fields: [
      { key: 'code', type: 'text', label: 'Loyalty card', placeholder: 'Scan or type the number', scannable: true, required: true },
    ],
  });
  const code = String(input?.code ?? '').trim();
  if (!code) return;

  const user = await client.getUser(code);
  if (!user) {
    pos.interface.notify({ message: 'This card is not known', severity: 'warn' });
    return;
  }
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Customer';

  const points = await askPoints(pos, client, order, code, name, user.balance);
  if (points === null) return;

  // pos.cart works with the order on the screen: make sure it is still ours.
  const current = await pos.orders.getCurrent();
  if (current?.clientTimestampMs !== order.clientTimestampMs) return;

  await pos.cart.findOrCreateAndSetCustomer({ name, phone: user.phone, loyaltyCard: code });
  // A customer found by phone keeps the card saved before, so ours is remembered here.
  await pos.storage.set(cardKey(order), code);
  if (points > 0) await pos.cart.setDiscount({ amountCents: Math.round(points * 100) });

  pos.interface.notify({
    message: points > 0 ? `${name}: ${points} points applied` : `${name} is on the order`,
    severity: 'success',
  });
}

/** Asks until the provider agrees. null when the cashier cancelled. */
async function askPoints(
  pos: PosimosSDK,
  client: LoyaltyClient,
  order: SdkOrder,
  code: string,
  name: string,
  balance: number,
): Promise<number | null> {
  while (true) {
    const answer = await pos.interface.prompt({
      title: name,
      message: `${balance} points available`,
      fields: [
        { key: 'points', type: 'number', label: 'Points to spend', placeholder: '0', min: 0, max: Math.min(balance, order.totalCents / 100) },
      ],
      submitLabel: 'Apply',
    });
    if (!answer) return null;

    // Whole cents, so that the discount and what we send are the same.
    const points = Math.round(Number(answer.points ?? 0) * 100) / 100;
    if (await client.check(buildTransaction(order, code, points))) return points;

    pos.interface.notify({ message: 'These points cannot be spent on this order. Try another amount.', severity: 'warn' });
  }
}
