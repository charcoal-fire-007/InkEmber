import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { readRp } from '../engine/scripts/rp-read.mjs';
import { readRecords } from '../engine/scripts/rp-records.mjs';
import { parsePayload, field } from '../engine/scripts/parse-payload.mjs';

const script = fileURLToPath(new URL('../engine/scripts/proto.mjs', import.meta.url));
const cli = fileURLToPath(new URL('../bin/axure-cli.mjs', import.meta.url));
const spec = fileURLToPath(new URL('../examples/mobile-panel.rp1', import.meta.url));
const filterSpec = fileURLToPath(new URL('./fixtures/conditional-kanban.rp1', import.meta.url));
const rowVisibilitySpec = fileURLToPath(new URL('./fixtures/rp11-row-visibility.rp1', import.meta.url));
const expressionsSpec = fileURLToPath(new URL('./fixtures/rp11-expressions.rp1', import.meta.url));

function runCli(...args) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, env: { ...process.env, PYTHONUTF8: '1' },
  });
}

function reviseWithCli(work, request) {
  const requestFile = join(work, 'request.json');
  writeFileSync(requestFile, JSON.stringify(request));
  const response = runCli('revise', requestFile);
  assert.ok(response.stdout, response.error?.message || response.stderr);
  const result = JSON.parse(response.stdout);
  assert.equal(response.status, ['planned', 'completed'].includes(result.status) ? 0 : 1, response.stderr);
  return result;
}

test('RP/1 target=11 generates a native two-state panel and actions', {
  skip: process.env.AXURE_BLANK_TEMPLATE_RP11 ? false : 'Set AXURE_BLANK_TEMPLATE_RP11 to a single-page RP 11 blank file',
}, (t) => {
  const work = mkdtempSync(join(tmpdir(), 'zee-rp11-test-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const output = join(work, 'panel.rp');
  const result = spawnSync(process.execPath, [script, 'generate', '--spec', spec, '--out-dir', work, '--out-rp', output],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  const { rpBuilt, compiled } = JSON.parse(result.stdout);
  assert.equal(JSON.parse(readFileSync(compiled.planPath)).target, 11);
  assert.equal(rpBuilt.version, 11);
  assert.deepEqual(rpBuilt.threeZeros, { danglingRefs: 0, sentinelSlotsNonZero: 0, problems: 0 });
  assert.deepEqual(rpBuilt.panels.map(p => p.states), [['overview', 'details']]);
  const bytes = readFileSync(output);
  const summary = readRp(bytes);
  assert.equal(summary.counts.dynamicPanels, 1);
  assert.equal(summary.counts.panelStates, 2);
  assert.equal(summary.counts.actions, 2);
  let layers = 0;
  for (const record of readRecords(bytes).filter(r => ['Axure:Page', 'Axure:PanelState'].includes(r.className))) {
    for (const object of parsePayload(record).objects.values()) {
      if (object.className !== 'Axure:DiagramObject:Layer') continue;
      layers++;
      assert.equal(field(object.body, 'Error')?.value, false);
      assert.equal(field(object.body, 'ExpandedOnOutlineTreeView')?.value, true);
    }
  }
  assert.ok(layers > 0);
});

test('RP 11 expression filters serialize their rule in Filter', {
  skip: process.env.AXURE_BLANK_TEMPLATE_RP11 ? false : 'Set AXURE_BLANK_TEMPLATE_RP11 to a single-page RP 11 blank file',
}, (t) => {
  const work = mkdtempSync(join(tmpdir(), 'zee-rp11-filter-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const output = join(work, 'filter.rp');
  const result = spawnSync(process.execPath, [script, 'generate', '--spec', filterSpec, '--version', '11', '--out-dir', work, '--out-rp', output],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  assert.equal(result.status, 0, result.stderr || result.stdout || result.error?.message);
  const rules = [];
  for (const record of readRecords(readFileSync(output)).filter(r => r.className === 'Axure:Page')) {
    const { objects } = parsePayload(record);
    for (const object of objects.values()) {
      if (object.className !== 'Axure:AddFilterToRepeaterInfo') continue;
      const expression = objects.get(field(object.body, 'Filter').value);
      rules.push(field(expression.body, 'value')?.text);
      assert.equal(field(object.body, 'UseCondition')?.value, false);
    }
  }
  assert.ok(rules.length > 0);
  assert.ok(rules.every(rule => /^\[\[.+\]\]$/.test(rule)), JSON.stringify(rules));
  assert.ok(rules.some(rule => rule.includes('TargetItem.status')));
});

test('RP 11 writes the literal button label and typed expressions into the native records', {
  skip: process.env.AXURE_BLANK_TEMPLATE_RP11 ? false : 'Set AXURE_BLANK_TEMPLATE_RP11 to a single-page RP 11 blank file',
}, (t) => {
  const work = mkdtempSync(join(tmpdir(), 'inkember-rp11-expressions-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const output = join(work, 'expressions.rp');
  const result = runCli('gen', expressionsSpec, output, '--version', '11');
  assert.equal(result.status, 0, result.stderr || result.stdout || result.error?.message);
  assert.deepEqual(JSON.parse(result.stdout).rpBuilt.threeZeros, { danglingRefs: 0, sentinelSlotsNonZero: 0, problems: 0 });
  const exprs = readRecords(readFileSync(output)).filter(r => r.className === 'Axure:Page')
    .flatMap(r => [...parsePayload(r).objects.values()])
    .filter(o => o.className === 'Axure:Expr:StringLiteral')
    .map(o => field(o.body, 'value')?.text);
  assert.ok(exprs.some(s => s?.includes('.trim()') && s?.includes('.replace(')));
  assert.ok(exprs.some(s => s?.includes('Math.floor(')));
  assert.ok(exprs.includes('= 合计'));
});

test('RP 11 repeater row visibility is immediate without changing normal page fades', {
  skip: process.env.AXURE_BLANK_TEMPLATE_RP11 ? false : 'Set AXURE_BLANK_TEMPLATE_RP11 to a single-page RP 11 blank file',
}, (t) => {
  const work = mkdtempSync(join(tmpdir(), 'zee-rp11-row-vis-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const output = join(work, 'row-visibility.rp');
  const result = spawnSync(process.execPath, [script, 'generate', '--spec', rowVisibilitySpec, '--out-dir', work, '--out-rp', output],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  assert.equal(result.status, 0, result.stderr || result.stdout || result.error?.message);
  const fades = [];
  for (const record of readRecords(readFileSync(output)).filter(r => r.className === 'Axure:Page')) {
    for (const object of parsePayload(record).objects.values()) {
      if (object.className !== 'Axure:FadeWidgetInfo') continue;
      const values = ['duration', 'easing', 'DurationHide', 'EasingHide'].map(key => field(object.body, key)?.value);
      fades.push({ action: field(object.body, 'fade-action-type')?.value, values });
    }
  }
  assert.deepEqual(fades.filter(fade => fade.action !== 2).map(fade => fade.action).sort(), [0, 0, 0, 1, 1]);
  for (const fade of fades.filter(fade => fade.action !== 2)) assert.deepEqual(fade.values, [0, 0, 0, 0]);
  assert.deepEqual(fades.filter(fade => fade.action === 2).map(fade => fade.values), [[250, 1, 250, 1]]);
});

function embeddedImages(path) {
  const images = [];
  for (const record of readRecords(readFileSync(path)).filter(r => ['Axure:Page', 'Axure:PanelState'].includes(r.className))) {
    const { objects } = parsePayload(record);
    for (const object of objects.values()) {
      if (object.className !== 'Axure:DiagramObject:ImageBox') continue;
      const style = objects.get(field(object.body, 'MyStyle')?.value);
      const image = field(style?.body ?? {}, 'PropList')?.items.find(p => (field(p, 'DOAName')?.value & 0x3fffffff) === 27);
      const stream = field(field(image, 'Value'), 'Stream');
      assert.ok(stream?.value, 'ImageBox must have embedded bytes');
      images.push(Buffer.from(stream.value, 'base64').toString('base64'));
    }
  }
  return images.sort();
}

test('revise carries local images across folders and subsequent CLI generation or revision', {
  skip: process.env.AXURE_BLANK_TEMPLATE_RP11 ? false : 'Set AXURE_BLANK_TEMPLATE_RP11 to a single-page RP 11 blank file',
}, (t) => {
  const work = mkdtempSync(join(tmpdir(), 'zee-rp11-images-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const project = join(work, 'input words');
  const nested = join(project, 'graphics', 'catalog');
  mkdirSync(nested, { recursive: true });
  mkdirSync(join(work, 'shared'));
  const blue = readFileSync(new URL('./fixtures/transparent.png', import.meta.url));
  const arrow = readFileSync(new URL('../engine/assets/mobile-primitives/icons/icon-down.png', import.meta.url));
  const untouched = join(nested, 'unreferenced.txt');
  writeFileSync(untouched, 'not an image used by the source');
  writeFileSync(join(nested, '标记.png'), blue);
  writeFileSync(join(work, 'shared', 'outside.png'), arrow);
  const sourceV1 = join(project, 'catalog.rp1');
  const sourceText = [
    'rp/1 target=9 name="Book club" domain=mobile theme=enterprise-light',
    '',
    'component Cover (path=text)',
    '  image #cover [40x40] src="$path"',
    '',
    'page #home name="Book club" device=iphone-17',
    '  phone-shell #shell title="Book club" gap=16',
    '    // Keep this comment through revision.',
    '    dynamic-panel #mode [fillx120]',
    '      :state overview',
    '        image #overview [40x40] src="../shared/outside.png"',
    '      :state details',
    '        use #detail component=Cover args={"path":"graphics/catalog/标记.png"}',
    '    image #builtin [16x16] src="back"',
    '    button #show_details [fillx44] "Show details"',
    '      +onClick [{"type":"set-panel-state","target":"mode","state":"details"}]',
    '',
  ].join('\n');
  writeFileSync(sourceV1, sourceText);
  const rpV1 = join(project, 'catalog.rp');
  const gen = (source, output) => {
    const p = spawnSync(process.execPath, [script, 'generate', '--spec', source, '--out-dir', dirname(output), '--out-rp', output, '--version', '11'],
      { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    assert.equal(p.status, 0, p.stderr || p.error?.message);
    return JSON.parse(p.stdout);
  };
  gen(sourceV1, rpV1);
  const originalRp = readFileSync(rpV1);
  const originalBaseline = readFileSync(`${rpV1}.baseline.json`);
  const v1Images = embeddedImages(rpV1);
  assert.ok(v1Images.length >= 3); // Device frame can contribute additional ImageBoxes.
  assert.ok(v1Images.includes(blue.toString('base64')));
  assert.ok(v1Images.includes(arrow.toString('base64')));
  const v2rp = join(work, 'versions', 'v2', 'catalog.rp');
  const v2src = join(work, 'sources', 'v2', 'catalog.rp1');
  const operations = title => [{ target: 'home/show_details', property: 'text', value: title }];
  const revise = (source, rp, output, value, extra) => reviseWithCli(work, { source, rp, output, operations: operations(value), ...extra });
  const result = revise(sourceV1, rpV1, v2rp, 'See details', { outSource: v2src });
  assert.equal(result.status, 'completed', JSON.stringify(result));
  assert.equal(result.sourceImages, `${v2src}.images`);
  assert.equal(readdirSync(result.sourceImages).length, 3);
  assert.match(readFileSync(v2src, 'utf8'), /Keep this comment through revision/);
  assert.match(readFileSync(v2src, 'utf8'), /graphics\/catalog\/标记\.png/);
  assert.match(readFileSync(v2src, 'utf8'), /\$path/);
  assert.deepEqual(embeddedImages(v2rp), v1Images);
  assert.deepEqual(readFileSync(rpV1), originalRp);
  assert.deepEqual(readFileSync(`${rpV1}.baseline.json`), originalBaseline);
  assert.equal(readFileSync(sourceV1, 'utf8'), sourceText);
  const baseline = JSON.parse(readFileSync(result.baseline, 'utf8'));
  assert.equal(baseline.sourcePath, v2src);
  assert.equal(baseline.outputRp, v2rp);
  assert.equal(baseline.sourceSha256, createHash('sha256').update(readFileSync(v2src)).digest('hex'));
  assert.equal(baseline.rpSha256, createHash('sha256').update(readFileSync(v2rp)).digest('hex'));
  assert.ok(!readFileSync(result.artifacts.plan, 'utf8').includes('.revision-'));

  // Simulate moving the new source plus its companion folder to a third location,
  // with neither original image path available.
  renameSync(project, join(work, 'old-project'));
  renameSync(join(work, 'shared'), join(work, 'old-shared'));
  const portable = join(work, 'portable');
  renameSync(join(work, 'sources', 'v2'), portable);
  const portableSource = join(portable, 'catalog.rp1');
  const regen = join(work, 'catalog-regen.rp');
  gen(portableSource, regen);
  assert.deepEqual(embeddedImages(regen), v1Images);
  const v3rp = join(work, 'versions', 'v3', 'catalog.rp');
  const next = revise(portableSource, v2rp, v3rp, 'Open details');
  assert.equal(next.status, 'completed', JSON.stringify(next));
  assert.deepEqual(embeddedImages(v3rp), v1Images);
  const finalRp = readRp(readFileSync(v3rp));
  assert.equal(finalRp.version, 11);
  assert.equal(finalRp.counts.actions, 1);
  assert.ok(finalRp.pages.some(p => p.widgets.some(w => w.text === 'Open details')));

  const failRp = join(work, 'blocked.rp');
  const blockedSourceImage = join(next.sourceImages, readdirSync(next.sourceImages).find(name => name.endsWith('.png')));
  const prior = process.env.AXURE_PROTECTED_PATHS;
  process.env.AXURE_PROTECTED_PATHS = blockedSourceImage;
  try {
    const denied = revise(next.source, v3rp, failRp, 'This must not publish');
    assert.equal(denied.status, 'failed', JSON.stringify(denied));
    assert.match(JSON.stringify(denied.diagnostics), /Image path is protected/);
    assert.ok(!existsSync(failRp) && !existsSync(`${failRp}.assets`) && !existsSync(join(work, 'blocked.rp1.images')));
    assert.ok(!readdirSync(work).some(name => name.startsWith('.revision-')));
  } finally {
    if (prior === undefined) delete process.env.AXURE_PROTECTED_PATHS;
    else process.env.AXURE_PROTECTED_PATHS = prior;
  }
});

test('CLI revise detects same-field native edits and preserves both inputs', {
  skip: !process.env.AXURE_BLANK_TEMPLATE_RP11,
}, (t) => {
  const work = mkdtempSync(join(tmpdir(), 'yan-conflict-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const source = join(work, 'home.rp1');
  const rp = join(work, 'home.rp');
  const native = join(work, 'edited.rp');
  const output = join(work, 'revision.rp');
  writeFileSync(source, 'rp/1 target=11 name="Revision" domain=web\npage #home [360x160] name="Home"\n  box #canvas [360x160] layout=stack fill=#FFFFFF\n    label #title [240x40] "Original" x=24 y=24\n');
  const generated = runCli('gen', source, rp);
  assert.equal(generated.status, 0, generated.stderr);
  const baseline = readFileSync(`${rp}.baseline.json`);
  const readback = readRp(readFileSync(rp));
  const title = readback.pages[0].widgets.find(widget => widget.text === 'Original');
  const edited = runCli('set-widget-text', rp, native, 'Home', title.name, 'Edited in Axure');
  assert.equal(edited.status, 0, edited.stderr);
  writeFileSync(`${native}.baseline.json`, baseline);
  const nativeBytes = readFileSync(native);
  const request = { source, rp: native, output, operations: [{ target: 'home/title', property: 'text', value: 'New source text' }] };
  const refused = reviseWithCli(work, request);
  assert.equal(refused.code, 'E_SYNC_CONFLICT', JSON.stringify(refused));
  assert.ok(!existsSync(output));
  assert.deepEqual(readFileSync(native), nativeBytes);
  assert.deepEqual(readFileSync(`${native}.baseline.json`), baseline);
  const resolved = reviseWithCli(work, { ...request, prefer: 'native' });
  assert.equal(resolved.status, 'completed', JSON.stringify(resolved));
  assert.ok(readRp(readFileSync(output)).pages[0].widgets.some(widget => widget.text === 'Edited in Axure'));
});

test('CLI no longer exposes the upstream Studio or clipboard backend', () => {
  const help = runCli('--help');
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /axure revise/);
  assert.doesNotMatch(help.stdout, /\bstudio\b|axvg paste/i);
  assert.equal(runCli('studio').status, 1);
  assert.equal(runCli('axvg', 'paste').status, 1);
});
