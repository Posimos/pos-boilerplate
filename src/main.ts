/**
 * Posimos Plugin — entry point.
 *
 * The POS host loads this bundle inside a sandboxed iframe and calls `activate(pos)`
 * once, passing in the SDK. Subscribe to events, register UI, and return.
 * Return cleanup from `deactivate()` so the next build can load cleanly.
 *
 * This file is a single-file demo that exercises the common SDK surface:
 *   - event listeners (`pos.on`)
 *   - buttons (`pos.interface.addButton`)
 *   - host-rendered prompts (`pos.interface.prompt`)
 *   - notifications (`pos.interface.notify`)
 *   - modals with custom HTML (`pos.interface.showModal`)
 *   - per-device storage (`pos.storage`)
 *
 * For a more complete real-world example (loyalty program integration),
 * see `examples/loyalty/`.
 *
 * SDK reference: https://docs.posimos.com/AGENTS.md
 */

type Disposable = { dispose(): void };

const disposables: Disposable[] = [];

export function activate(pos: any): void {
  pos.interface.notify({
    title: 'Plugin loaded',
    message: `Hello from ${pos.terminal.merchantName}`,
    severity: 'success',
  });

  // ── Events ────────────────────────────────────────────────────────────────
  // Subscribe to POS lifecycle events. Keep the returned Disposable so you
  // can dispose in deactivate() — otherwise listeners leak on hot reload.
  disposables.push(
    pos.on('order:opened', ({ order }: any) => {
      console.log('[plugin] order opened:', order.orderNumber);
    }),
    pos.on('order:closed', ({ order }: any) => {
      console.log('[plugin] order closed:', order.orderNumber, order.totalCents);
    }),
  );

  // ── Buttons ───────────────────────────────────────────────────────────────
  // Register a button in the order-actions bar. `emitIconClicked: true` routes
  // clicks through the `app:icon_clicked` event — handy when you want a single
  // handler for buttons AND the Settings → Applications card.
  disposables.push(
    pos.interface.addButton('order_actions', {
      label: 'Open demo',
      icon: 'star',
      emitIconClicked: true,
    }),
  );

  // ── app:icon_clicked ─────────────────────────────────────────────────────
  // Fired when the user taps any button with `emitIconClicked: true`, OR the
  // app card in Settings → Applications. `place` tells you where from.
  disposables.push(
    pos.on('app:icon_clicked', async ({ place }: any) => {
      // Chain a few host-rendered UIs to show the common flows:
      await handleIconClicked(pos, place);
    }),
  );
}

export function deactivate(): void {
  for (const d of disposables) d.dispose();
  disposables.length = 0;
}

async function handleIconClicked(pos: any, place: string): Promise<void> {
  // ── Prompt ─────────────────────────────────────────────────────────────
  // Host-rendered form — no need to build a modal UI for simple input.
  // Field types: 'text' | 'number' | 'select'. Returns null if cancelled.
  const input = await pos.interface.prompt({
    title: 'Quick demo',
    message: `You clicked from: ${place}`,
    fields: [
      { key: 'name', type: 'text', label: 'Your name', placeholder: 'e.g. Sam' },
      { key: 'count', type: 'number', label: 'Count', min: 1, max: 10 },
      {
        key: 'tier',
        type: 'select',
        label: 'Tier',
        options: [
          { label: 'Silver', value: 'silver' },
          { label: 'Gold', value: 'gold' },
        ],
      },
    ],
    submitLabel: 'Continue',
  });

  if (!input) return;

  // ── Storage ───────────────────────────────────────────────────────────────
  // Per-device, persisted locally across sessions. For multi-device sync
  // (e.g. API tokens shared by the whole installation) use `pos.extras`.
  await pos.storage.set('last_input', input);

  // ── Confirm ───────────────────────────────────────────────────────────────
  const confirmed = await pos.interface.confirm({
    title: 'Show modal?',
    message: `Saved input: ${JSON.stringify(input)}. Open the modal demo?`,
    acceptLabel: 'Yes',
    rejectLabel: 'No',
  });

  if (!confirmed) {
    pos.interface.notify({ message: 'Ok — nothing more', severity: 'info' });
    return;
  }

  // ── Modal ─────────────────────────────────────────────────────────────────
  // When showModal() is called, the iframe goes full-screen. Your plugin
  // renders directly into document.body — there is no shadow DOM.
  const modal = pos.interface.showModal({
    title: 'Modal demo',
    width: 520,
    height: 360,
    onOpen: () => {
      document.body.innerHTML = `
        <div style="font-family: system-ui; padding: 2rem; color: #fff; background: #111; min-height: 100vh; box-sizing: border-box;">
          <h1 style="margin: 0 0 1rem;">Hello, ${escapeHtml(String(input.name ?? ''))}</h1>
          <p style="opacity: .8">Count: ${Number(input.count ?? 0)} · Tier: ${escapeHtml(String(input.tier ?? ''))}</p>
          <button id="posimos-demo-close" style="margin-top: 2rem; padding: .75rem 1.5rem; font-size: 1rem;">Close</button>
        </div>
      `;
      document.getElementById('posimos-demo-close')!.addEventListener('click', () => modal.close());
    },
    onClose: () => {
      // Clean up any DOM you created.
      document.body.innerHTML = '';
    },
  });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}
