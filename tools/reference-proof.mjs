// A single read-only proof of a reference-based task; never called by plain gen/revise.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { launchChrome } from './chrome-cdp.mjs';
import { pythonExecutable } from '../engine/scripts/python-runtime.mjs';

function python(...args) {
  const run = spawnSync(pythonExecutable, ['-X', 'utf8', fileURLToPath(new URL('./reference-diff.py', import.meta.url)), ...args],
    { encoding: 'utf8', windowsHide: true, maxBuffer: 4 * 1024 * 1024 });
  if (run.status !== 0) throw Error(run.error?.message || run.stderr.trim() || 'Image comparison failed');
  return JSON.parse(run.stdout);
}

function localUrl(value) {
  const u = new URL(value);
  if (u.protocol !== 'http:' || u.hostname !== '127.0.0.1' || !u.port || u.username || u.password)
    throw Error('Use the local Axure preview URL (http://127.0.0.1:PORT/...).');
  return u;
}

async function main(args) {
  if (![3, 5].includes(args.length) || (args.length === 5 && (args[3] !== '--dpr' || !['1','2','3'].includes(args[4]))))
    throw Error('usage: axure proof <reference.png> <local-page-url> <new-proof-directory> [--dpr 1|2|3]');
  const [reference, url, dest] = args, start = localUrl(url), out = resolve(dest), dpr = Number(args[4] || 1);
  const [w, h] = python('size', reference);
  if (w % dpr || h % dpr) throw Error('Reference pixel dimensions must be divisible by DPR; crop the page viewport first.');
  if (existsSync(out)) throw Error('Choose a new proof directory; existing results are never overwritten.');
  if (!globalThis.WebSocket) throw Error('Screenshot proof needs Node.js 22+ with WebSocket support.');
  const browser = await launchChrome({ width: w/dpr, height: h/dpr, dpr });
  let actualUrl, png;
  try {
    const page = await browser.openPage(start.href);
    if (/\/start(?:_with_pages|_c_1)?\.html$/i.test(start.pathname)) {
      // Resolve the player to its actual page; the Axure player/sidebar must not be photographed.
      await page.waitForFunction(() => {
        try { return !!document.querySelector('#mainFrame')?.contentDocument?.querySelector('#base'); } catch { return false; }
      });
      const inner = localUrl(await page.evaluate(`document.querySelector('#mainFrame').contentWindow.location.href`));
      if (inner.origin !== start.origin) throw Error('Preview frame is not on the same Axure server.');
      await page.navigate(inner.href);
    }
    await page.waitForFunction(() => document.readyState === 'complete' && window.$axure &&
      document.querySelector('#base') && [...document.scripts].some(el => /\/files\/.+\/data\.js(?:\?|$)/.test(el.src)));
    actualUrl = localUrl(await page.evaluate('location.href')).href;
    if (new URL(actualUrl).origin !== start.origin) throw Error('Unexpected preview redirect.');
    await page.evaluate('document.fonts.ready.then(() => true)');
    await page.waitForFunction(() => [...document.images].every(i => i.complete));
    if (await page.evaluate(`[...document.images].some(i => i.currentSrc && !i.naturalWidth && i.getClientRects().length)`))
      throw Error('Preview contains a visible image that failed to load; fix the asset before comparison.');
    await page.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');
    png = await page.screenshot();
  } finally { await browser.close(); }
  mkdirSync(resolve(out, '..'), { recursive: true });
  mkdirSync(out); // exclusive, even if another job finished while we were capturing
  const actual = join(out, 'actual.png');
  writeFileSync(actual, png, { flag: 'wx' });
  const comparison = python('diff', reference, actual, out, String(dpr));
  const report = { ok: true, reference: resolve(reference), actual, preview: actualUrl,
    overlay: join(out, 'overlay.png'), ...comparison };
  writeFileSync(join(out, 'proof.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
}

main(process.argv.slice(2)).catch(e => { console.log(JSON.stringify({ ok: false, code: 'E_REFERENCE_PROOF', message: e.message })); process.exitCode = 1; });
