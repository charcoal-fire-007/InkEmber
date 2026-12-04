import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const cli = fileURLToPath(new URL('../bin/axure-cli.mjs', import.meta.url));
const spec = fileURLToPath(new URL('./fixtures/rp11-expressions.rp1', import.meta.url));

function rp1(...args) {
  const run = spawnSync(process.execPath, [cli, 'rp1', ...args], {
    encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, env: { ...process.env, PYTHONUTF8: '1' },
  });
  assert.ok(run.stdout, run.error?.message || run.stderr);
  return { status: run.status, ...JSON.parse(run.stdout) };
}

function temporary(t) {
  const folder = mkdtempSync(join(tmpdir(), 'inkember-rp1-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return (name, value) => {
    const path = join(folder, name);
    writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value));
    return path;
  };
}

test('literal equals, punctuation in quoted function arguments and live expressions coexist', t => {
  const file = temporary(t);
  const steps = file('steps.json', [{ input: 'sku', value: '  X-Y-Z  ' }, { target: 'calculate' }]);
  const diagnosis = rp1('diagnose', spec);
  assert.equal(diagnosis.status, 0, JSON.stringify(diagnosis));
  assert.equal(diagnosis.verification.nativePreview, false);
  const simulation = rp1('simulate', spec, '--steps', steps);
  assert.equal(simulation.status, 0, JSON.stringify(simulation));
  const text = (state, id) => Object.entries(state.widgets).find(([name]) => name.includes(`-${id}-`))?.[1].text;
  const initial = simulation.trace[0].state;
  for (const [id, expected] of Object.entries({caption: '= 合计', escaped: '=var.price', clean: 'a_b_c', calculate: '='})) {
    assert.equal(text(initial, id), expected);
  }
  assert.equal(initial.variables.separator, '= 合计');
  assert.equal(text(simulation.final, 'clean'), 'X_Y_Z');
  assert.equal(text(simulation.final, 'result'), '-2');
  assert.equal(text(simulation.final, 'copied'), '= 合计');
  const checked = rp1('check', spec);
  assert.equal(checked.status, 0, JSON.stringify(checked));
  assert.equal(checked.target, 11);
});

test('diagnose shows independent binding/action failures, source locations and actionable function hints', t => {
  const file = temporary(t);
  const bad = file('bad.rp1', [
    'rp/1 target=11 name="Invalid expressions" domain=web',
    'page #home name="Home"',
    '  label #first [160x36] "=lowre(\'A\', \'B\')"',
    '  label #second [160x36] "=trim()"',
    '  button #submit [160x36] "Check"',
    '    +onClick [{"type":"set-text","target":"first","text":"=uppre(\'hi\')"},{"type":"set-text","target":"second","text":"=round(\'bad\')"}]',
    '',
  ].join('\n'));
  const result = rp1('diagnose', bad);
  assert.equal(result.status, 1);
  assert.equal(result.ok, false);
  assert.equal(result.semanticHash, null);
  assert.equal(result.dependentChecksComplete, false);
  assert.deepEqual(result.diagnostics.map(d => d.code), ['E_FUNCTION', 'E_ARGUMENT', 'E_FUNCTION', 'E_TYPE']);
  assert.equal(result.diagnostics[0].line, 3);
  assert.equal(result.diagnostics[1].line, 4);
  assert.equal(result.diagnostics[2].line, 6);
  assert.equal(result.diagnostics[3].line, 6);
  assert.deepEqual(result.diagnostics[0].suggestions, ['lower']);
  assert.match(result.diagnostics[0].nextAction, /lower\(text\)/);
  assert.match(result.diagnostics[1].message, /trim\(text\)/);
  const limited = rp1('diagnose', bad, '--limit', '2');
  assert.equal(limited.total, 4);
  assert.equal(limited.diagnostics.length, 2);
  assert.equal(limited.truncated, true);
  assert.equal(rp1('check', bad).diagnostics[0].code, 'E_FUNCTION');
});

test('capabilities and both schema surfaces agree with compiler vocabulary', () => {
  const cap = rp1('capabilities', '--topic', 'functions');
  assert.equal(cap.status, 0, JSON.stringify(cap));
  assert.deepEqual(cap.nativeTargets, [9, 11]);
  assert.equal(cap.functions.find(f => f.name === 'replace').minArgs, 3);
  assert.equal(cap.functions.find(f => f.name === 'round').returnType, 'number');
  const fnNames = cap.functions.map(f => f.name);
  const getNames = schema => schema.$defs.runtime.oneOf.find(s => s.properties?.fn).properties.fn.enum;
  assert.deepEqual(getNames(rp1('schema')), fnNames);
  assert.deepEqual(getNames(JSON.parse(readFileSync(new URL('../engine/references/rp-language.schema.json', import.meta.url), 'utf8'))), fnNames);
  assert.equal(rp1('capabilities', '--topic', 'syntax').syntax.forceLiteralPrefix, '\\=');
  assert.ok(rp1('capabilities', '--topic', 'widgets').nodeTypes.includes('repeater'));
});

test('replace refuses an empty or dynamic search term before the Axure runtime', t => {
  const file = temporary(t);
  const bad = file('bad.rp1', [
    'rp/1 target=11 name="Invalid search" domain=web',
    'var needle = "-"',
    'page #home name="Home"',
    '  label #empty [160x36] "=replace(\'A-B\', \'\', \'_\')"',
    '  label #dynamic [160x36] "=replace(\'A-B\', var.needle, \'_\')"',
    '',
  ].join('\n'));
  const result = rp1('diagnose', bad);
  assert.equal(result.status, 1);
  assert.deepEqual(result.diagnostics.map(d => [d.code, d.line]), [['E_ARGUMENT', 4], ['E_ARGUMENT', 5]]);
  assert.ok(result.diagnostics.every(d => d.message.includes('nonempty literal')));
});
