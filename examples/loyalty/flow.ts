import { buildTransactionPayload, LoyaltyClient } from './client';

/**
 * Interactive loyalty flow triggered from a button:
 *   1. Prompt for the loyalty card code
 *   2. Fetch customer from the loyalty provider
 *   3. Prompt redeemable amount, validate with /check in a loop
 *   4. Associate customer in Posimos + apply the discount
 */
export async function runLoyaltyFlow(pos: any, client: LoyaltyClient): Promise<void> {
  // Step 1 — scan or type the loyalty card.
  const input = await pos.interface.prompt({
    title: 'Loyalty program',
    fields: [
      {
        key: 'code',
        type: 'text',
        label: 'Loyalty card',
        placeholder: 'Scan QR or enter code',
        scannable: true,
      },
    ],
  });
  if (!input) return;

  const code = String(input.code).trim();
  if (!code) return;

  // Step 2 — look up customer.
  const userResult = await client.getUser(code);
  if (userResult.status !== 'ok' || !userResult.data) {
    pos.interface.notify({ message: 'Customer not found', severity: 'warn' });
    return;
  }

  const user = userResult.data;
  const balance = user.balance ?? 0;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Customer';

  const order = await pos.orders.getCurrent();
  if (!order) {
    pos.interface.notify({ message: 'No active order', severity: 'warn' });
    return;
  }

  // Can't redeem more than the order subtotal (whole units).
  const maxBonus = Math.min(balance, Math.floor(order.subtotalCents / 100));

  // Step 3 — prompt redemption, validate with /check in a loop.
  const bonusAmount = await promptAndValidateBonus(pos, client, order, code, name, balance, maxBonus);
  if (bonusAmount === null) return;

  // Step 4 — associate customer + apply discount.
  await pos.cart.findOrCreateAndSetCustomer({
    name,
    phone: user.phone ?? undefined,
    loyaltyCard: code,
  });

  if (bonusAmount > 0) {
    // setDiscount marks this plugin as the discount owner, so you can
    // recognise it on `order:closed` via `order.appContext.isDiscountOwner`.
    await pos.cart.setDiscount({ amountCents: bonusAmount * 100 });
  }

  pos.interface.notify({
    message: bonusAmount > 0 ? `${name}: ${bonusAmount} bonuses applied` : `${name} linked`,
    severity: 'success',
  });
}

async function promptAndValidateBonus(
  pos: any,
  client: LoyaltyClient,
  order: any,
  code: string,
  name: string,
  balance: number,
  maxBonus: number,
): Promise<number | null> {
  while (true) {
    const bonusInput = await pos.interface.prompt({
      title: `${name} — ${balance} bonuses available`,
      fields: [
        { key: 'amount', type: 'number', label: 'Bonuses to apply', placeholder: '0', min: 0, max: maxBonus },
      ],
      submitLabel: 'Apply',
    });

    if (!bonusInput) return null;

    const bonusAmount = Number(bonusInput.amount) || 0;
    const payload = buildTransactionPayload(order, code, bonusAmount);
    const checkResult = await client.check(payload);

    if (checkResult.status === 'ok') return bonusAmount;

    pos.interface.notify({ message: 'Validation failed — try a different amount', severity: 'error' });
  }
}
