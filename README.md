# Posimos register app: starter

Plain TypeScript with Vite. An app for the [Posimos](https://posimos.com) register is one file, `bundle.js`, that exports `activate(pos)`. It runs in a sandboxed iframe in the register, reacts to orders, shows buttons and windows, and calls your server.

Step by step from nothing to a working app: [Build your first register app](https://docs.posimos.com/pos-terminal/guides/first-register-app).

## Start

You need Node.js 22 or newer.

```bash
git clone https://github.com/posimos/pos-boilerplate.git my-app
cd my-app
npm install
```

| Command | What it does |
|---|---|
| `npm run dev` | Builds at each change and serves `http://localhost:3000/bundle.js` |
| `npm run build` | Builds `dist/bundle.js` |
| `npm run typecheck` | Checks the types |
| `npm run deploy` | Builds, signs and uploads the bundle |

## Files

```
src/main.ts                 your app: exports activate(pos)
src/style.css               its styles, the build puts them into bundle.js
src/pos-sdk.ts              types of the SDK
examples/loyalty/           a complete app to read, it is not built
vite.config.ts              build settings
deploy.mjs                  builds, signs and uploads the bundle
posimos.app.json.example    copy it to posimos.app.json for the upload
```

`src/main.ts` shows an event, a button, a prompt, storage, a question and a window. Replace it with your code.

The register calls `activate` once each time it loads the app. There is nothing to clean up: when it unloads the app, it deletes the iframe with all timers and listeners in it and removes the app's buttons.

## Run it in the register

1. Install your app from the **Marketplace** in the dashboard. A draft is visible to you and to your test merchants.
2. Run `npm run dev`.
3. Open the register in a browser on the same computer and sign in again.
4. Open **Functions**, move the mouse over your app in the row at the top and press the gear.
5. Turn on **Development mode**, enter `http://localhost:3000/bundle.js` as **Bundle URL** and press **Save & Reload**.

After that the register loads each new build by itself within a few seconds.

## Upload

```bash
cp posimos.app.json.example posimos.app.json
```

Fill in the App ID and the Secret key from the **Integration** tab of your application. The file is in `.gitignore`: keep it out of your repository.

```bash
npm run deploy
npm run deploy -- "What is new in this version"
```

## Loyalty example

`examples/loyalty/` scans a card, asks a loyalty service for the points, takes them off the order as a discount and sends the paid sale, also when it was paid without a connection. See [its README](examples/loyalty/README.md).

## Documentation

- [Register SDK](https://docs.posimos.com/pos-terminal/overview)
- [`AGENTS.md`](https://docs.posimos.com/AGENTS.md): rules, types and examples in one file for AI coding assistants. Put it into the root of your project.
