// Optional desktop smoke check: generate tests/fixtures/rp11-expressions.rp1,
// open it with `axure preview`, and pass the returned loopback URL here.
// Set CHROME_BIN to a local Chrome/Edge executable on Windows.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { launchChrome } from './support/chrome-cdp.mjs';

const server = new URL(process.argv[2]);
assert.ok(server.protocol === 'http:' && server.hostname === '127.0.0.1' && !server.username && !server.password);
const browser = await launchChrome({ width: 680, height: 470, dpr: 1 });
const results = [];
const q = JSON.stringify;
const widgets = id => `[...document.querySelectorAll('[data-label]')].filter(e =>
  e.dataset.label === ${q(id)} || e.dataset.label.includes('-' + ${q(id)} + '-'))`;
const widget = id => `(${widgets(id)})[0]`;

try {
  const page = await browser.openPage(new URL('functions.html', server).href);
  async function verify(id, expected) {
    const actualText = `(${widget(id)})?.innerText`;
    try {
      await page.waitForFunction(`${actualText} === ${q(expected)}`, 5000);
      results.push({ id, expected, ok: true });
    } catch {
      results.push({ id, expected, actual: await page.evaluate(actualText), ok: false });
    }
  }
  async function click(selector) {
    const center = `(() => { const e = ${selector}; if (!e) return null;
      const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      return e.contains(document.elementFromPoint(x, y)) ? {x, y} : null; })()`;
    await page.waitForFunction(center, 5000);
    const { x, y } = await page.evaluate(center);
    await page.mouseClick(x, y);
  }
  await verify('caption', '= 合计');
  await verify('escaped', '=var.price');
  await verify('calculate', '=');
  await verify('clean', 'a_b_c');
  await click(widget('calculate'));
  await verify('result', '-2');
  await verify('copied', '= 合计');
  await click(`(${widgets('sku')}).find(e => e.querySelector('input'))?.querySelector('input')`);
  for (const type of ['keyDown', 'keyUp']) {
    await page.send('Input.dispatchKeyEvent', { type, modifiers: 2, key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65 });
  }
  await page.send('Input.insertText', { text: '   X-Y-Z  ' });
  await verify('clean', 'X_Y_Z');
  if (process.argv[3]) writeFileSync(process.argv[3], await page.screenshot(), { flag: 'wx' });
  console.log(JSON.stringify(results, null, 2));
  assert.ok(results.every(r => r.ok), 'RP 11 preview assertions failed');
} finally {
  await browser.close();
}
