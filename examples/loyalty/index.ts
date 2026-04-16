/**
 * Example plugin — Loyalty program integration.
 *
 * Reads an `auth` entry from `pos.extras` (your backend sets it after
 * installation), wires a loyalty button, and records a transaction when
 * an order closes.
 *
 * To use this as your plugin's entry point, either:
 *   - replace the contents of `src/main.ts` with this file, or
 *   - import `activate` / `deactivate` from here inside `src/main.ts`.
 */

import { buildTransactionPayload, LoyaltyClient } from './client';
import { runLoyaltyFlow } from './flow';
import type { LoyaltyAuth } from './types';

type Disposable = { dispose(): void };

const disposables: Disposable[] = [];

export function activate(pos: any): void {
  const auth = pos.extras.get('auth') as LoyaltyAuth | null;

  if (!auth?.url || !auth?.token) {
    pos.interface.notify({
      message: 'Loyalty: missing auth (url/token) in extras',
      severity: 'error',
    });
    return;
  }

  const client = new LoyaltyClient(auth.url, auth.token);

  // Button in the order actions bar — opens the interactive flow.
  disposables.push(
    pos.interface.addButton('order_actions', {
      label: 'Loyalty',
      icon: 'wallet',
      onClick: async () => {
        try {
          await runLoyaltyFlow(pos, client);
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Loyalty error';
          pos.interface.notify({ message, severity: 'error' });
        }
      },
    }),
  );

  // On close, record the transaction if the customer is linked.
  // Use appContext.isDiscountOwner to figure out how many points were redeemed.
  disposables.push(
    pos.on('order:closed', async ({ order }: any) => {
      if (!order?.customer?.loyaltyCard) return;

      const isOurDiscount =
        order.appContext?.isDiscountOwner && order.discountSource === 'app';
      const bonusPayed = isOurDiscount ? Math.round(order.discountCents / 100) : 0;

      try {
        await client.createTransaction(
          buildTransactionPayload(order, order.customer.loyaltyCard, bonusPayed),
        );
        pos.interface.notify({ message: 'Loyalty transaction recorded', severity: 'success' });
      } catch {
        pos.interface.notify({ message: 'Failed to record loyalty transaction', severity: 'warn' });
      }
    }),
  );
}

export function deactivate(): void {
  for (const d of disposables) d.dispose();
  disposables.length = 0;
}
