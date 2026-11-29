// Verifies HTML produced by Axure RP 11, not the compiler's reference model.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchChrome } from '../../tests/support/chrome-cdp.mjs';

const [kind, preview, screenshots] = process.argv.slice(2);
if (!['product', 'repeater'].includes(kind) || !preview) {
  throw new Error('Usage: node check-preview.mjs <product|repeater> <local preview URL> [screenshots directory]');
}
const url = new URL(preview);
assert.ok(url.protocol === 'http:' && url.hostname === '127.0.0.1' && !url.username && !url.password);
const browser = await launchChrome({ width: 1360, height: 920, dpr: 1 });
try {
  const file = kind === 'product' ? 'field_01.html' : 'row_visibility.html';
  const page = await browser.openPage(new URL(file, url).href);
  await page.evaluate(`window.inkWidgets = (key) => [...document.querySelectorAll('[data-label]')].filter(e =>
    (e.dataset.label === key || e.dataset.label.includes('-' + key + '-')) &&
    e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0 &&
    e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })); true`);
  const nodes = id => `inkWidgets(${JSON.stringify(id)})`;
  const visible = (id, count = 1) => page.waitForFunction(`${nodes(id)}.length === ${count}`);
  const text = (id, value) => page.waitForFunction(`${nodes(id)}[0]?.innerText?.includes(${JSON.stringify(value)})`);
  const click = async (id, { settle = true } = {}) => {
    const coords = `(() => { const e = ${nodes(id)}[0]; if (!e) return null;
      const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      return e.contains(document.elementFromPoint(x, y)) ? { x, y } : null; })()`;
    if (settle) await page.waitForFunction(coords);
    const result = await page.evaluate(coords);
    assert.ok(result, `Missing or covered: ${id}`);
    await page.mouseClick(result.x, result.y);
  };
  const capture = async name => {
    if (!screenshots) return;
    mkdirSync(screenshots, { recursive: true });
    await page.evaluate(`Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => {}))]).then(() => true)`);
    await new Promise(r => setTimeout(r, 350)); // finish explicit open/close transitions
    writeFileSync(join(screenshots, `${name}.png`), await page.screenshot({ clip: { x: 0, y: 0, w: 1360, h: 920 } }));
  };
  if (kind === 'product') {
    await visible('berry_hero');
    await visible('bag_title', 0);
    await capture('product');
    await click('open_bag');
    await text('empty_title', '还没有商品');
    await click('continue_empty');
    await click('choose_stone');
    await visible('stone_hero');
    await text('stock_wait', '补货中');
    await visible('add', 0);
    await capture('sold-out');
    await click('angle_detail');
    await visible('detail_hero');
    await click('angle_full');
    await visible('stone_hero');
    await click('tab_shipping');
    await text('return_note', '15 天');
    await click('tab_specs');
    await text('battery', '40');
    await click('choose_berry');
    await click('add');
    await text('bag_qty', '1');
    await text('subtotal', '2699');
    await click('increase');
    await text('subtotal', '5398');
    await capture('bag');
    await click('increase');
    await text('subtotal', '8097');
    await visible('increase', 0);
    await visible('limit_note');
    await click('dismiss');
    await click('add');
    await text('bag_qty', '3');
    await click('decrease');
    await text('bag_qty', '2');
    await click('remove');
    await text('empty_title', '还没有商品');
    await click('close_bag');
    await text('open_bag', '0');
  } else {
    const waitRows = async rows => {
      await page.waitForFunction(`(() => {
        const ids = inkWidgets('row_id'), fresh = inkWidgets('badge_new'), closed = inkWidgets('badge_closed');
        if (ids.length !== ${rows.length} || inkWidgets('private').length) return false;
        const atRow = (r, e) => Math.abs(r.getBoundingClientRect().top - e.getBoundingClientRect().top) < 12;
        return ${JSON.stringify(rows)}.every(([id, badge], i) => ids[i].innerText.trim() === id &&
          [...fresh, ...closed].filter(e => atRow(ids[i], e)).map(e => e.innerText.trim()).join(',') === badge);
      })()`);
    };
    const all = [['TK-01', 'New'], ['TK-02', 'Closed'], ['TK-03', 'New']];
    await waitRows(all);
    // Intentionally do not wait out the former 250 ms fade before rebuilding rows.
    for (let i = 0; i < 8; i++) {
      await click('closed');
      await click('all', { settle: false });
    }
    await waitRows(all);
    await click('closed');
    await waitRows([['TK-02', 'Closed']]);
    await click('resolve');
    await waitRows([['TK-01', 'Closed'], ['TK-02', 'Closed']]);
    await click('all');
    await waitRows([['TK-01', 'Closed'], ['TK-02', 'Closed'], ['TK-03', 'New']]);
    await new Promise(r => setTimeout(r, 300));
  }
  assert.deepEqual(page.scriptErrors, []);
  console.log(`Axure RP 11 native browser preview: ${kind} passed.`);
} finally {
  await browser.close();
}
