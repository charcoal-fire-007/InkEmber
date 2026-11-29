import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchChrome } from '../../tests/support/chrome-cdp.mjs';

const [preview, screenshots] = process.argv.slice(2);
if (!preview) throw new Error('Usage: node check-preview.mjs <local Axure preview URL> [screenshots-directory]');
const address = new URL(preview);
assert.ok(address.protocol === 'http:' && address.hostname === '127.0.0.1' && !address.username && !address.password,
  'Use the local Axure preview URL');
const browser = await launchChrome({ width: 1360, height: 812, dpr: 1 });
try {
  const page = await browser.openPage(new URL(encodeURIComponent('工单队列.html'), address).href);
  // Axure gives each repeated row its own DOM nodes. Only query visible instances.
  const widget = (id, index = 0) => `(() => [...document.querySelectorAll('[data-label]')].filter(e => {
    const name = e.dataset.label || '';
    return (name === ${JSON.stringify(id)} || name.includes('-' + ${JSON.stringify(id)} + '-')) &&
      e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0 &&
      e.checkVisibility({checkOpacity: true, checkVisibilityCSS: true});
  })[${index}])()`;
  const click = async (id, index) => {
    const expr = widget(id, index);
    await page.waitForFunction(`(() => { const e = ${expr}; if (!e) return false;
      const r = e.getBoundingClientRect();
      return e.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2)); })()`);
    const { x, y } = await page.evaluate(`(() => { const r = (${expr}).getBoundingClientRect();
      return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
    await page.mouseClick(x, y);
  };
  const hasText = (id, value, index) => page.waitForFunction(`(${widget(id, index)})?.innerText?.trim().includes(${JSON.stringify(value)})`);
  const absent = (id, index) => page.waitForFunction(`!(${widget(id, index)})`);
  const settled = id => page.waitForFunction(`(() => { let e = ${widget(id)}; if (!e) return false;
    for (; e; e = e.parentElement) if (Number(getComputedStyle(e).opacity) < 0.999) return false;
    return true; })()`);
  const capture = async name => {
    if (!screenshots) return;
    mkdirSync(screenshots, { recursive: true });
    await page.evaluate('document.fonts.ready.then(() => true)');
    writeFileSync(join(screenshots, `${name}.png`), await page.screenshot({ clip: { x: 0, y: 0, w: 1360, h: 812 } }));
  };
  await hasText('match_count', '共 8 条工单');
  await hasText('row_id', 'WO-1041', 7);
  await absent('detail_title');
  await capture('queue');
  await click('pending');
  await hasText('match_count', '共 3 条工单');
  await click('keyword');
  await page.send('Input.insertText', { text: 'wo-0000' });
  await click('search');
  await hasText('empty_title', '没有匹配的工单');
  await hasText('match_count', '共 0 条工单');
  await absent('row_open');
  await click('reset');
  await hasText('match_count', '共 3 条工单');
  await absent('empty_title');
  await click('keyword');
  await page.send('Input.insertText', { text: 'wo-1048' });
  await click('search');
  await hasText('match_count', '共 1 条工单');
  await click('row_open');
  await hasText('detail_ref', 'WO-1048');
  await hasText('store_value', '静安寺店');
  await settled('detail_title');
  await page.waitForFunction(`(${widget('drawer')})?.contains(document.elementFromPoint(1257, 380))`);
  await capture('detail');
  await click('assign');
  await click('cancel');
  await hasText('detail_status', '待分派');
  await click('assign');
  await click('save');
  await hasText('assign_error', '请选择一位负责人');
  // Keyboard selection exercises the native Axure dropdown instead of setting its DOM value.
  await click('picker');
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await page.waitForFunction(`(${widget('picker')})?.querySelector('select')?.selectedOptions[0]?.textContent === '陈伊'`);
  await page.waitForFunction(`!(${widget('assign_error')})?.innerText?.trim()`);
  await settled('assign_title');
  await capture('assign');
  await click('save');
  await hasText('detail_status', '处理中');
  await hasText('assignee_value', '陈伊');
  await click('back_queue');
  await hasText('waiting_count', '2');
  await hasText('working_count', '4');
  await hasText('match_count', '共 0 条工单');
  await click('active');
  await hasText('match_count', '共 1 条工单');
  await hasText('row_assignee', '陈伊');
  await click('row_open');
  await click('complete');
  await click('cancel_complete');
  await hasText('detail_status', '处理中');
  await click('complete');
  await click('commit_complete');
  await hasText('detail_status', '已完成');
  await click('back_queue');
  await hasText('working_count', '3');
  await hasText('done_count', '3');
  await hasText('match_count', '共 0 条工单');
  await click('finished');
  await hasText('match_count', '共 1 条工单');
  await hasText('row_id', 'WO-1048');
  await hasText('row_status', '已完成');
  await click('reset');
  await hasText('match_count', '共 3 条工单');
  assert.deepEqual(page.scriptErrors, []);
  console.log('Axure preview: search, empty state, cancellation, required assignee, dispatch, completion, and live queue counts passed.');
} finally {
  await browser.close();
}
