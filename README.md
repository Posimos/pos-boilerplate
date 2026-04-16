# Posimos Plugin Boilerplate

Vanilla TypeScript starter for building plugins for the [Posimos POS](https://posimos.com). Plugins run inside a sandboxed iframe in the POS terminal and can react to order events, display custom UI, apply discounts, and call external APIs.

A plugin is a single `bundle.js` exporting `activate(pos)` and `deactivate()`. No framework required — bring your own (React, Vue, Svelte) if you need one.

## Quick start

```bash
git clone https://github.com/posimos/pos-boilerplate.git my-plugin
cd my-plugin
npm install

# Watch build + static server on dist/ (http://localhost:3000/bundle.js)
npm run dev

# Production build → dist/bundle.js
npm run build

# Typecheck
npm run typecheck
```

## Project structure

```
src/main.ts                 Plugin entry — exports activate / deactivate
examples/loyalty/           Reference loyalty-program integration (not built)
posimos.app.json.example    Deploy credentials template (copy to posimos.app.json)
deploy.mjs                  Build, sign (HMAC), upload to Posimos
vite.config.ts              Library-mode build → dist/bundle.js (ES)
tsconfig.json
```

The default `src/main.ts` is a single-file tour of the SDK: events, buttons, prompts, notifications, modal, storage. Swap it out for your own plugin code.

## Plugin entry contract

```typescript
export function activate(pos: any): void {
  // Subscribe to events, register buttons, etc.
  // The POS injects the SDK object when the bundle loads.
}

export function deactivate(): void {
  // Dispose listeners and buttons the host gave you.
}
```

Both exports are required.

## Loading in POS dev mode

1. Run `npm run dev` — Vite rebuilds on save, `serve` hosts `dist/` (port shown in terminal output)
2. POS → Settings → Applications → Development mode
3. Paste bundle URL: `http://localhost:3000/bundle.js`
4. Changes rebuild automatically — the POS hot-reloads on `dist/bundle.version` change

## Deploying

```bash
cp posimos.app.json.example posimos.app.json
# Edit posimos.app.json — set applicationId + applicationSecret (from the Developer Portal)

npm run deploy
npm run deploy -- "Added loyalty points feature"   # optional release notes
```

`deploy.mjs` builds, HMAC-signs `dist/bundle.js`, and POSTs it to `https://posimos.com/api/v1/applications/deploy`.

## Loyalty example

`examples/loyalty/` shows a full real-world flow: read installation config from `pos.extras`, scan a loyalty card, look up a customer in a third-party service, apply a points-as-discount, and record the transaction on `order:closed`. See `examples/loyalty/README.md`.

## SDK reference for AI assistants

Download [`AGENTS.md`](https://docs.posimos.com/AGENTS.md) from the Posimos docs and drop it into your project root. Tools like Claude Code, Codex, and Cursor pick it up as project context and can generate SDK-aware code.

Full developer docs: <https://docs.posimos.com>
