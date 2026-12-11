/**
 * PicoERP — application bootstrap.
 */

import { APP_NAME, APP_VERSION, EVENTS } from './core/constants.js';
import { on } from './core/eventBus.js';
import * as router from './core/router.js';
import { getDatabase } from './db/database.js';
import * as bookService from './services/bookService.js';
import { initToasts, showToast } from './ui/toast.js';
import { mountShell, mountMarketing } from './ui/layout.js';
import { registerRoutes } from './routes.js';
import { registerServiceWorker } from './pwa/register.js';
import { mountPicoScanFab } from './ui/picoscanFab.js';

/** @type {boolean} */
let hasActiveBook = false;

/** @type {string | null} */
let mountedBookId = null;

/** @type {boolean} */
let booting = false;

/** @type {'marketing'|'shell'|null} */
let layoutKind = null;

function isMarketingPath(path) {
  return !path || path === '/';
}

const PUBLIC_PATHS = new Set([
  '/',
  '/books',
  '/settings',
  '/settings/drive-activity',
  '/portfolio',
  '/guide',
]);

async function main() {
  console.info(`${APP_NAME} v${APP_VERSION}`);

  initToasts();
  mountPicoScanFab();

  try {
    await getDatabase();
  } catch (err) {
    document.getElementById('app').innerHTML = `
      <div class="book-gate__body">
        <div class="book-gate__panel">
          <h1 class="book-gate__headline">Storage unavailable</h1>
          <p class="book-gate__lede">
            IndexedDB could not be opened. Use a modern browser and serve this app over
            <span class="mono">http://localhost</span> (not a <span class="mono">file://</span> URL).
          </p>
          <p class="muted" style="font-size:0.875rem">${err instanceof Error ? err.message : String(err)}</p>
        </div>
      </div>`;
    return;
  }

  on(EVENTS.BOOK_CHANGED, (payload = {}) => {
    const nextId = payload.bookId ?? null;
    if (nextId !== mountedBookId) {
      setTimeout(() => {
        boot().catch((e) => {
          console.error(e);
          showToast('Failed to refresh session', 'error');
        });
      }, 0);
    }
  });

  on(EVENTS.APP_ERROR, ({ message }) => {
    showToast(message || 'Something went wrong', 'error');
  });

  await boot();

  // PWA — register after first paint so IndexedDB boot is not blocked
  registerServiceWorker().catch((err) => console.warn('[PWA]', err));
}

async function boot() {
  if (booting) return;
  booting = true;

  try {
    router.stop();
    layoutKind = null;

    const session = await bookService.getSessionContext();
    const allBooks = await bookService.listBooks();
    hasActiveBook = Boolean(session.book);
    mountedBookId = session.book?.id ?? null;

    const path = router.getLocation().path || '/';
    /** @type {HTMLElement} */
    let outlet;
    if (isMarketingPath(path)) {
      ({ outlet } = mountMarketing());
      layoutKind = 'marketing';
    } else {
      ({ outlet } = mountShell(session));
      layoutKind = 'shell';
    }
    router.setOutlet(outlet);

    // Ensure inventory / tax ledgers exist for older books
    if (session.book) {
      const { ensureInventoryMasters } = await import('./services/inventoryService.js');
      const { ensureTaxMasters } = await import('./services/taxService.js');
      await ensureInventoryMasters(session.book.id);
      await ensureTaxMasters(session.book.id);
    }

    registerRoutes(outlet, {
      requireBook: () => hasActiveBook,
      onBookActivated: () => boot().catch(console.error),
      onReset: () => {
        location.reload();
      },
      ensureLayout: async (ctx) => {
        const wantMarketing = isMarketingPath(ctx.path);
        if (wantMarketing && layoutKind !== 'marketing') {
          const mounted = mountMarketing();
          router.setOutlet(mounted.outlet);
          layoutKind = 'marketing';
        } else if (!wantMarketing && layoutKind !== 'shell') {
          const nextSession = await bookService.getSessionContext();
          const mounted = mountShell(nextSession);
          router.setOutlet(mounted.outlet);
          layoutKind = 'shell';
        }
        hasActiveBook = Boolean((await bookService.getSessionContext()).book);
      },
    });
    router.start();

    if (!hasActiveBook) {
      const here = router.getLocation().path;
      if (!PUBLIC_PATHS.has(here)) {
        router.navigate(allBooks.length ? '/portfolio' : '/', { replace: true });
      }
    }

    // Google Drive sync: track local changes, periodic upload, launch compare
    import('./ui/backupActions.js')
      .then((backupActions) => backupActions.checkDriveSyncOnLaunch())
      .catch((err) => console.warn('[Drive sync]', err));
  } finally {
    booting = false;
  }
}

main().catch((err) => {
  console.error('[App] fatal:', err);
  const app = document.getElementById('app');
  if (app) {
    app.innerHTML = `
      <div class="book-gate__body">
        <div class="book-gate__panel">
          <h1 class="book-gate__headline">Startup failed</h1>
          <p class="book-gate__lede">${err instanceof Error ? err.message : String(err)}</p>
        </div>
      </div>`;
  }
});
