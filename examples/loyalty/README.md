# Loyalty Program Example

A reference implementation showing how to integrate a third-party **loyalty program** with Posimos. Abstracted — swap the `LoyaltyClient` class for your provider's SDK or REST API.

This example is **not built** by default. It illustrates patterns you can copy into `src/main.ts` (or split across multiple files) for your own plugin.

## What it demonstrates

- Reading installation-level config from `pos.extras` (API URL, auth token)
- Scanning a loyalty card via `pos.interface.prompt({ fields: [{ scannable: true }] })`
- Looking up a customer in a third-party service
- Applying a **points-as-discount** flow with pre-validation against the loyalty backend
- Associating a customer with the active order via `pos.cart.findOrCreateAndSetCustomer`
- Recording a transaction on `order:closed`, using `order.appContext.isDiscountOwner` to tell the loyalty backend how many points the customer just spent

## Files

- `index.ts` — `activate(pos)` / `deactivate()` — wires events and the button
- `flow.ts` — interactive flow: prompt → lookup → validate → apply discount
- `client.ts` — thin HTTP wrapper around a generic loyalty REST API
- `types.ts` — request/response shapes

## Installation-level config (`pos.extras`)

Your backend sets these when the merchant installs the plugin. You can POST them via the Applications Extras API:

```bash
curl -X POST https://posimos.com/api/v1/applications/extras \
  -H "Authorization: Bearer {app_installation_token}" \
  -H "Content-Type: application/json" \
  -d '{"key": "auth", "value": {"url": "https://loyalty.example.com", "token": "..."}}'
```

In the plugin, read them synchronously from cache at activation time:

```typescript
const auth = pos.extras.get<{ url: string; token: string }>('auth');
```

## Using it as your plugin entry

Replace `src/main.ts` with the contents of `examples/loyalty/index.ts` (and adjust imports). Or import selectively.
