/**
 * Entry of the app.
 *
 * The register loads this bundle in a sandboxed iframe and calls `activate(pos)` once.
 * Nothing has to be cleaned up: when the register unloads the app, it deletes the iframe
 * with all listeners and timers in it and removes the app's buttons.
 *
 * This demo shows an event, a button, a prompt, storage, a question and a window.
 * A complete app: `examples/loyalty/`. All of the SDK: https://docs.posimos.com
 */

import type { ClickOrigin, PosimosSDK, PromptResult } from './pos-sdk';
import './style.css';

export async function activate(pos: PosimosSDK): Promise<void> {
  pos.on('order:closed', ({ order }) => {
    console.log('[app] paid:', order.orderNumber, order.totalCents);
  });

  // With `emitIconClicked` a tap comes as the event `app:icon_clicked`. The app's own button
  // on the Functions screen sends the same event, so one handler is enough for both.
  pos.interface.addButton('order_actions', {
    label: 'Open demo',
    icon: 'pi pi-star',
    emitIconClicked: true,
  });

  pos.on('app:icon_clicked', async ({ place }) => {
    try {
      await runDemo(pos, place);
    } catch (err) {
      console.error('[app]', err);
      pos.interface.notify({ severity: 'error', message: 'Something went wrong. Try again.' });
    }
  });
}

async function runDemo(pos: PosimosSDK, place: ClickOrigin): Promise<void> {
  // A form drawn by the register. null when the cashier cancelled.
  const input = await pos.interface.prompt({
    title: 'Quick demo',
    message: `You tapped: ${place}`,
    fields: [
      { key: 'name', type: 'text', label: 'Your name', placeholder: 'e.g. Sam', required: true },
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

  // Kept on this device. For data all registers of the merchant share, use `pos.extras`.
  await pos.storage.set('last_input', input);

  const confirmed = await pos.interface.confirm({
    title: 'Open the window?',
    message: 'Your answers are saved on this device.',
    acceptLabel: 'Yes',
    rejectLabel: 'No',
  });
  if (confirmed) openWindow(pos, input);
}

/** The window shows the page of the app: draw into `document.body`. */
function openWindow(pos: PosimosSDK, input: NonNullable<PromptResult>): void {
  const heading = document.createElement('h1');
  heading.textContent = `Hello, ${input.name}`;

  const details = document.createElement('p');
  details.textContent = `Count: ${input.count ?? 'not set'}. Tier: ${input.tier || 'not set'}.`;

  const close = document.createElement('button');
  close.textContent = 'Close';

  const page = document.createElement('main');
  page.className = 'demo';
  page.append(heading, details, close);
  document.body.replaceChildren(page);

  const modal = pos.interface.showModal({ title: 'Window demo', width: 520, height: 360 });
  close.addEventListener('click', () => modal.close());
}
