# Loyalty example

Connects the register to a loyalty service that gives each merchant a token of their own. The service here is made up: change `client.ts` and `types.ts` to yours.

1. The cashier taps **Loyalty** and scans the card.
2. The app asks the service for the guest and their points.
3. The cashier enters how many points to spend, and the service confirms that it is possible.
4. The app puts the customer on the order and sets the discount.
5. When the order is paid, the sale goes to the service. Without a connection it waits on the device and goes with the next sale or the next start.

| File | What is in it |
|---|---|
| `index.ts` | `activate(pos)`: the button and the events |
| `flow.ts` | Steps 1 to 4 |
| `client.ts` | Calls to the service, and the sale made from an order |
| `outbox.ts` | Keeps paid sales until the service has them |
| `types.ts` | Shapes of the data |

## Use it as your app

Make `src/main.ts` this one line:

```typescript
export { activate } from '../examples/loyalty';
```

## Settings of a merchant

The app reads the address and the token of the service from `pos.extras`. Your server writes them after the merchant has installed the app, with the installation token:

```bash
curl -X POST https://posimos.com/api/v1/applications/extras \
  -H "Authorization: Bearer {installation_token}" \
  -H "Content-Type: application/json" \
  -d '{"key": "auth", "value": {"url": "https://loyalty.example.com", "token": "..."}}'
```

Everyone who works at the register can read this value, so the token must not open more than the register needs. If your loyalty service is your own, you need no token: Posimos signs the calls. The [Loyalty App guide](https://docs.posimos.com/marketplace/guidelines/loyalty) shows this shorter version.

## Good to know

- Calls use `pos.api.fetchExternal`, so the service needs no CORS headers. The address must start with `https://`.
- The spent points are read from the paid order, not remembered from the prompt: the cashier can remove the discount, and the register can lower it.
- The `id` of a sale stays the same when it is sent again. The service must save each sale once.
- The points field takes decimals from register version 1.3.3. Older versions take whole numbers.
- Returns are not in this example. The guide shows them.
