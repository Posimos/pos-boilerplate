/**
 * Example: a loyalty provider that gives each merchant a token of their own.
 *
 * To use it as your app, make `src/main.ts` this one line:
 *   export { activate } from '../examples/loyalty';
 */

import type { PosimosSDK } from '../../src/pos-sdk';
import { buildTransaction, LoyaltyClient, LoyaltyError, spentPoints } from './client';
import { cardKey, runLoyaltyFlow } from './flow';
import { createOutbox } from './outbox';
import type { LoyaltyAuth } from './types';

export async function activate(pos: PosimosSDK): Promise<void> {
  const auth = await pos.extras.get<LoyaltyAuth>('auth');
  if (!auth?.url || !auth.token) {
    pos.interface.notify({
      title: 'Loyalty',
      message: 'The loyalty program is not connected yet',
      severity: 'warn',
    });
    return;
  }

  const client = new LoyaltyClient(pos, auth);
  const outbox = createOutbox(pos, client);

  pos.interface.addButton('order_actions', {
    label: 'Loyalty',
    icon: 'pi pi-wallet',
    emitIconClicked: true,
  });

  // The button above, and the app's button on the Functions screen.
  pos.on('app:icon_clicked', async () => {
    try {
      await runLoyaltyFlow(pos, client);
    } catch (err) {
      console.error('Loyalty:', err);
      const { status, message } = err as Error & { status?: number };
      pos.interface.notify({
        title: 'Loyalty',
        // A 403 of Posimos, not of the provider.
        message: status === 403 && !(err instanceof LoyaltyError) ? 'Not allowed on this register. Ask your manager.' : message,
        severity: 'error',
      });
    }
  });

  pos.on('order:closed', async ({ order }) => {
    const key = cardKey(order);
    const code = (await pos.storage.get<string>(key)) ?? order.customer?.loyaltyCard;
    if (!order.customer || !code) return;
    outbox.add(buildTransaction(order, code, spentPoints(order)));
    await pos.storage.remove(key);
  });

  outbox.send(); // what was left from the last time
}
