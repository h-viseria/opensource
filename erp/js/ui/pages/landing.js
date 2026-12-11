/**
 * Marketing landing — first screen for fresh and returning visitors.
 * Product UI is an in-page mock (SVG charts), not a live book.
 */

import { APP_NAME } from '../../core/constants.js';
import * as bookService from '../../services/bookService.js';
import { escapeHtml } from '../modal.js';

/**
 * @param {import('../../core/router.js').RouteContext} _ctx
 * @param {HTMLElement} outlet
 */
export async function renderLanding(_ctx, outlet) {
  const books = await bookService.listBooks();
  const session = await bookService.getSessionContext();
  const hasBooks = books.length > 0;
  const openHref = session.book ? '#/dashboard' : hasBooks ? '#/portfolio' : '#/books';
  const openLabel = hasBooks ? 'Open app' : 'Create a book';

  outlet.innerHTML = `
    <div class="landing">
      <header class="landing-nav">
        <a class="landing-nav__brand" href="#/">
          <img src="icons/icon-192.png" width="32" height="32" alt="" />
          <span>${escapeHtml(APP_NAME)}</span>
        </a>
        <nav class="landing-nav__links" aria-label="Landing">
          <button type="button" class="landing-nav__text" data-scroll="product">Product</button>
          <button type="button" class="landing-nav__text" data-scroll="reports">Reports</button>
          <a href="#/guide">Guide</a>
          <a href="mailto:support@picoai.org">Contact</a>
        </nav>
        <div class="landing-nav__cta">
          ${hasBooks ? `<a class="btn btn--ghost btn--sm" href="#/books">Books</a>` : ''}
          <a class="btn btn--primary btn--sm" href="${openHref}">${escapeHtml(openLabel)}</a>
        </div>
      </header>

      <section class="landing-hero">
        <p class="landing-pill">
          <span class="landing-pill__dot"></span>
          Offline-first · open source · in your browser
        </p>
        <p class="landing-hero__kicker">The home of</p>
        <h1 class="landing-hero__title">OFFLINE BOOKS</h1>
        <p class="landing-hero__lede">
          Double-entry accounting, invoicing, stock, payroll, and reports —
          stored on this device. No server, no subscription, no cloud lock-in.
        </p>
        <div class="landing-hero__actions">
          <a class="btn btn--primary btn--lg" href="${openHref}">${escapeHtml(openLabel)}</a>
          <a class="btn btn--secondary btn--lg" href="#/guide">Read the guide</a>
        </div>
        ${
          hasBooks
            ? `<p class="landing-hero__hint">${books.length} book${
                books.length === 1 ? '' : 's'
              } already on this browser — open the app to continue.</p>`
            : `<p class="landing-hero__hint">Create a book in under a minute. Data never leaves this browser unless you export a backup.</p>`
        }

        <div class="landing-stage" id="product" tabindex="-1">
          ${heroDashboardHtml()}
        </div>
      </section>

      <section class="landing-stats">
        <div>
          <div class="landing-stats__value">100%</div>
          <div class="landing-stats__label">Data stays on this device</div>
        </div>
        <div>
          <div class="landing-stats__value">Dr = Cr</div>
          <div class="landing-stats__label">True double-entry ledgers</div>
        </div>
        <div>
          <div class="landing-stats__value">Tally</div>
          <div class="landing-stats__label">XML + GNUCash CSV import</div>
        </div>
        <div>
          <div class="landing-stats__value">PWA</div>
          <div class="landing-stats__label">Install and work offline</div>
        </div>
      </section>

      <section class="landing-features" id="reports">
        <h2 class="landing-section-title">Less time posting. More time seeing the books.</h2>
        <p class="landing-section-lede">
          One book per company. Chart of accounts, journals, GST-ready tax, stock,
          and people — wired so Trial Balance stays honest.
        </p>
        <div class="landing-bento">
          <article class="landing-card landing-card--wide">
            <h3>A live picture of the year</h3>
            <p>Revenue, cash, and expense mix update as you post vouchers — no month-end dump to a spreadsheet.</p>
            ${sparklineHtml()}
          </article>
          <article class="landing-card">
            <h3>Invoices that post</h3>
            <p>Sales and purchase bills write the GL, tax, and stock in one save.</p>
            ${invoiceMockHtml()}
          </article>
          <article class="landing-card">
            <h3>Bring old books in</h3>
            <p>Map Tally XML or GNUCash CSV, validate, then import. Bank statements too.</p>
            <ul class="landing-ticks">
              <li>Tally groups &amp; vouchers</li>
              <li>GNUCash accounts CSV</li>
              <li>Bank statement mapping</li>
            </ul>
          </article>
        </div>
      </section>

      <section class="landing-shots">
        <div class="landing-shots__copy">
          <h2 class="landing-section-title">Reports you already know</h2>
          <p class="landing-section-lede">
            Trial Balance, P&amp;L, Balance Sheet, ledger, day book, cash flow, stock summary —
            filter by financial year and export.
          </p>
        </div>
        ${pnlMockHtml()}
      </section>

      <section class="landing-grid-features">
        ${featureTile('☰', 'Chart of accounts', 'Industry templates, nested groups, opening balances.')}
        ${featureTile('↔', 'Vouchers', 'Journal, payment, receipt, contra, sales, purchase, notes.')}
        ${featureTile('▦', 'Invoices', 'Printable templates, returns, tax on the line.')}
        ${featureTile('▣', 'Inventory', 'Weighted average, warehouses, catalogue SKUs.')}
        ${featureTile('☺', 'People & payroll', 'Attendance, leave, salary runs, payslips.')}
        ${featureTile('☁', 'Backup', 'JSON / zip on disk, optional Google Drive sync.')}
      </section>

      <section class="landing-cta">
        <h2>Account for what’s next</h2>
        <p>Start a book on this machine. You can export a backup anytime.</p>
        <a class="btn btn--primary btn--lg" href="${openHref}">${escapeHtml(openLabel)}</a>
      </section>

      <footer class="landing-foot">
        <span>${escapeHtml(APP_NAME)}</span>
        <a href="#/guide">User guide</a>
        <a href="#/books">Manage books</a>
        <a href="mailto:support@picoai.org">support@picoai.org</a>
      </footer>
    </div>
  `;

  outlet.querySelectorAll('[data-scroll]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-scroll');
      const el = id ? outlet.querySelector(`#${id}`) : null;
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

function featureTile(icon, title, body) {
  return `
    <article class="landing-tile">
      <div class="landing-tile__icon" aria-hidden="true">${icon}</div>
      <h3>${title}</h3>
      <p>${body}</p>
    </article>`;
}

function heroDashboardHtml() {
  const bars = [42, 55, 48, 62, 70, 66, 78, 74, 88, 82, 90, 96];
  const months = ['A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D', 'J', 'F', 'M'];
  const max = Math.max(...bars);
  const barW = 18;
  const gap = 8;
  const chartH = 88;
  const barsSvg = bars
    .map((v, i) => {
      const h = Math.round((v / max) * chartH);
      const x = i * (barW + gap);
      const y = chartH - h;
      return `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${
        i === bars.length - 1 ? '#c45c26' : '#1a5c5e'
      }" opacity="${0.45 + (v / max) * 0.55}"/>`;
    })
    .join('');
  const labels = months
    .map(
      (m, i) =>
        `<text x="${i * (barW + gap) + barW / 2}" y="${chartH + 16}" text-anchor="middle" fill="#8a918c" font-size="9">${m}</text>`
    )
    .join('');

  return `
    <div class="landing-window" aria-hidden="true">
      <div class="landing-window__chrome">
        <span class="landing-window__dot"></span>
        <span class="landing-window__dot"></span>
        <span class="landing-window__dot"></span>
        <span class="landing-window__url">${escapeHtml('PicoERP · Demo Trading')}</span>
      </div>
      <div class="landing-dash">
        <div class="landing-dash__kpis">
          ${kpi('Sales (YTD)', '₹42.8L', '+12% vs last year', 'up')}
          ${kpi('Cash & bank', '₹9.4L', '3 ledgers', '')}
          ${kpi('Receivable', '₹2.1L', '11 open invoices', '')}
          ${kpi('Payable', '₹1.3L', 'due this week ₹48k', 'warn')}
        </div>
        <div class="landing-dash__row">
          <div class="landing-dash__panel">
            <div class="landing-dash__panel-h">
              <span>Revenue by month</span>
              <span class="muted">FY 2025-26</span>
            </div>
            <svg viewBox="0 0 312 110" width="100%" height="110" role="img">
              ${barsSvg}
              ${labels}
            </svg>
          </div>
          <div class="landing-dash__panel landing-dash__panel--donut">
            <div class="landing-dash__panel-h"><span>Expense mix</span></div>
            <div class="landing-donut-wrap">
              ${donutHtml()}
              <ul class="landing-legend">
                <li><i style="background:#0f3d3e"></i> COGS 48%</li>
                <li><i style="background:#1a5c5e"></i> Payroll 22%</li>
                <li><i style="background:#c45c26"></i> Overheads 18%</li>
                <li><i style="background:#d4cfc5"></i> Other 12%</li>
              </ul>
            </div>
          </div>
        </div>
        <div class="landing-dash__table">
          <div class="landing-dash__panel-h"><span>Latest journals</span></div>
          <table>
            <thead><tr><th>Date</th><th>No.</th><th>Narration</th><th class="num">Amount</th></tr></thead>
            <tbody>
              <tr><td>08 Mar</td><td>JV-0142</td><td>Rent — warehouse B</td><td class="num">₹85,000</td></tr>
              <tr><td>07 Mar</td><td>SV-0088</td><td>Invoice 1044 · Acme Mills</td><td class="num">₹2,46,000</td></tr>
              <tr><td>06 Mar</td><td>PV-0211</td><td>GST payment Feb</td><td class="num">₹1,12,440</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
}

function kpi(label, value, hint, tone) {
  return `
    <div class="landing-kpi">
      <div class="landing-kpi__label">${label}</div>
      <div class="landing-kpi__value">${value}</div>
      <div class="landing-kpi__hint ${tone ? `landing-kpi__hint--${tone}` : ''}">${hint}</div>
    </div>`;
}

function donutHtml() {
  const r = 36;
  const c = 2 * Math.PI * r;
  const segs = [0.48, 0.22, 0.18, 0.12];
  const colors = ['#0f3d3e', '#1a5c5e', '#c45c26', '#d4cfc5'];
  let offset = 0;
  const circles = segs
    .map((p, i) => {
      const dash = p * c;
      const el = `<circle cx="44" cy="44" r="${r}" fill="none" stroke="${colors[i]}" stroke-width="12"
        stroke-dasharray="${dash} ${c - dash}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 44 44)"/>`;
      offset += dash;
      return el;
    })
    .join('');
  return `<svg viewBox="0 0 88 88" width="88" height="88">${circles}</svg>`;
}

function sparklineHtml() {
  const pts = [20, 28, 24, 36, 32, 48, 44, 58, 52, 70, 66, 78];
  const w = 420;
  const h = 72;
  const path = pts
    .map((y, i) => {
      const x = (i / (pts.length - 1)) * w;
      const yy = h - y;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${yy}`;
    })
    .join(' ');
  return `
    <svg class="landing-spark" viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none">
      <path d="${path}" fill="none" stroke="#1a5c5e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
}

function invoiceMockHtml() {
  return `
    <div class="landing-mini-doc">
      <div class="landing-mini-doc__top">
        <strong>INV-1044</strong>
        <span>₹2,46,000</span>
      </div>
      <div class="landing-mini-doc__line"><span>Cotton yarn 40s</span><span>₹1,80,000</span></div>
      <div class="landing-mini-doc__line"><span>GST 18%</span><span>₹32,400</span></div>
      <div class="landing-mini-doc__line"><span>Freight</span><span>₹33,600</span></div>
    </div>`;
}

function pnlMockHtml() {
  const rows = [
    ['Sales', '42,80,000', ''],
    ['Cost of goods', '20,54,000', ''],
    ['Gross profit', '22,26,000', 'emph'],
    ['Payroll', '6,10,000', ''],
    ['Overheads', '4,88,000', ''],
    ['Net profit', '11,28,000', 'emph'],
  ];
  return `
    <div class="landing-window landing-window--report" aria-hidden="true">
      <div class="landing-window__chrome">
        <span class="landing-window__dot"></span>
        <span class="landing-window__dot"></span>
        <span class="landing-window__dot"></span>
        <span class="landing-window__url">Reports · Profit &amp; Loss</span>
      </div>
      <table class="landing-pnl">
        <thead><tr><th>Particulars</th><th class="num">Amount (₹)</th></tr></thead>
        <tbody>
          ${rows
            .map(
              ([n, a, k]) =>
                `<tr class="${k}"><td>${n}</td><td class="num">${a}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>`;
}
