import { spawnSync } from 'node:child_process';
import { pythonExecutable } from './python-runtime.mjs';
import { createHash } from 'node:crypto';
import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertNotProtected, assertWritable } from './engine.mjs';
import { tryDetectFileVersion } from './version.mjs';
import { validateInput } from './validate-request.mjs';
import { buildInteractiveRp, compilePrototype } from './proto.mjs';
import { readRp } from './rp-read.mjs';

const WORKFLOW = fileURLToPath(new URL('./rp_workflow.py', import.meta.url));
const digest = value => createHash('sha256').update(value).digest('hex');
const fileHash = path => { assertNotProtected(path); return digest(readFileSync(path)); };

function runWorkflow(command, source, args) {
  const result = spawnSync(pythonExecutable, ['-X', 'utf8', '-B', WORKFLOW], {
    input: JSON.stringify({ command, source, ...args }), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr.trim() || `RP/1 workflow failed (${result.status})`);
  return JSON.parse(result.stdout);
}

function buildRevision(source, stage, { imageSource, imageSnapshotDir, nativeVersion }) {
  const directory = join(stage, 'build');
  let phase = 'compile';
  try {
    const compiled = compilePrototype(source, directory, { imageSource, imageSnapshotDir });
    if (!compiled.ok) return { status: 'failed', stage: phase, code: 'E_LAYOUT', message: '原型未通过布局检查。',
      diagnostics: (compiled.audit?.failures ?? []).map(message => typeof message === 'string' ? { message } : message) };
    const plan = JSON.parse(readFileSync(compiled.planPath, 'utf8'));
    phase = 'native';
    const output = join(stage, 'result.rp');
    const built = buildInteractiveRp(compiled.planPath, output, { version: nativeVersion, sourcePath: source });
    const rp = readRp(readFileSync(output), { path: output });
    const structure = { unparseable: rp.records.unparseable, danglingRefs: rp.counts.danglingRefs, problems: rp.counts.problems };
    if (Object.values(structure).some(Boolean) || built.eventCoverage.declared !== built.eventCoverage.materialized)
      throw new Error('原生结构或事件覆盖检查失败。');
    const buildReport = join(directory, 'build-report.json');
    writeFileSync(buildReport, JSON.stringify(built, null, 2) + '\n');
    const baseline = built.baselinePath;
    return { status: 'completed', output, baseline, structure, eventCoverage: built.eventCoverage,
      verification: { structure: true, axureOpened: false, guiEdited: false, saveReopened: false, preview: false },
      previews: Object.fromEntries(plan.pages.map(p => [p.slug, p.previews?.preview2x ?? p.previews?.preview ?? join(directory, `${p.slug}@2x.png`)])),
      contactSheet: compiled.previews?.contactSheet, statesSheet: compiled.previews?.statesSheet,
      artifacts: { directory, source, plan: compiled.planPath, ir: join(directory, 'language-ir.json'), audit: compiled.auditPath, buildReport, baseline } };
  } catch (error) {
    return { status: 'failed', stage: phase, code: `E_GENERATE_${phase.toUpperCase()}`, message: error.message,
      diagnostics: error.diagnostics ?? [{ message: error.message }] };
  }
}

const revisionSchema = {
  type: 'object', required: ['source', 'rp', 'operations'], additionalProperties: false,
  properties: {
    source: { type: 'string', minLength: 1 }, rp: { type: 'string', minLength: 1 },
    output: { type: 'string', minLength: 1 }, outSource: { type: 'string', minLength: 1 },
    operations: { type: 'array', minItems: 1, items: { type: 'object', additionalProperties: false, properties: {
      op: { type: 'string', enum: ['replace', 'add', 'remove', 'add-node', 'insert-node', 'addNode', 'remove-node', 'delete-node', 'removeNode', 'replace-node', 'replaceNode'] },
      target: { type: 'string' }, parent: { type: 'string' }, after: { type: 'string' }, before: { type: 'string' },
      index: { oneOf: [{ type: 'integer', minimum: 0 }, { type: 'string' }] },
      property: { type: 'string', minLength: 1 }, path: { type: 'string' }, value: {}, node: {}, oldValue: {},
    } } },
    async: { type: 'boolean', const: false }, dryRun: { type: 'boolean' },
    prefer: { type: 'string', enum: ['fail', 'source', 'native'] }, resolutions: { type: 'object' },
    expectedHash: { type: 'string' }, expectedRpSha256: { type: 'string' },
  },
};

const pathOccupied = path => Boolean(lstatSync(path, { throwIfNoEntry: false }));
function failIfOutputExists(error, path) {
  if (error?.code === 'EEXIST')
    throw Object.assign(new Error(`改稿输出已存在，请使用新文件名：${path}`), { code: 'E_OUTPUT_EXISTS' });
  throw error;
}
function copyTreeExclusive(fromDir, toDir, onRootCreated) {
  try {
    mkdirSync(toDir);
  } catch (error) {
    failIfOutputExists(error, toDir);
  }
  onRootCreated?.();
  const copyChildren = (src, dst) => {
    for (const entry of readdirSync(src, { withFileTypes: true })) {
      const srcPath = join(src, entry.name);
      const dstPath = join(dst, entry.name);
      assertWritable(dstPath);
      if (entry.isDirectory()) {
        mkdirSync(dstPath);
        copyChildren(srcPath, dstPath);
      } else {
        copyFileSync(srcPath, dstPath, constants.COPYFILE_EXCL);
      }
    }
  };
  copyChildren(fromDir, toDir);
}
export function revisePrototype(input) {
  validateInput(revisionSchema, input);
  const { source, rp, operations, expectedHash, expectedRpSha256, dryRun = false, prefer = 'fail', resolutions } = input;
  const sourcePath = resolve(source), rpPath = resolve(rp), baselinePath = `${rpPath}.baseline.json`;
  for (const path of [sourcePath, rpPath, baselinePath]) assertNotProtected(path);
  if (!existsSync(baselinePath))
    throw Object.assign(new Error('缺少共同基线；请先使用 axure gen 生成带基线的工程，或对已有文件使用原生编辑工具。'), { code: 'E_BASELINE_MISSING' });
  // `gen --version` (and `gen --preview`) can override an older source's target.
  const [rpHash, nativeVersion] = (() => {
    const bytes = readFileSync(rpPath);
    return [digest(bytes), tryDetectFileVersion(bytes) ?? undefined];
  })();
  const originalHashes = new Map([[sourcePath, fileHash(sourcePath)], [rpPath, rpHash],
    [baselinePath, fileHash(baselinePath)]]);
  if (expectedRpSha256 && originalHashes.get(rpPath) !== expectedRpSha256)
    throw Object.assign(new Error('原型已变化，请读取最新状态后重试。'), { code: 'E_STALE_SYNC_STATE' });
  const writeRoot = (process.env.AXURE_WRITE_ROOT || '').split(delimiter).filter(Boolean)[0] || process.cwd();
  let output = input.output && input.output !== 'auto' ? resolve(writeRoot, input.output) : null;
  if (!dryRun && !output) {
    const stem = rpPath.replace(/\.rp$/i, '').replace(/-v\d+$/, '');
    for (let v = 2; ; v++) {
      const candRp = `${stem}-v${v}.rp`;
      const candSrc = `${stem}-v${v}${extname(sourcePath)}`;
      if (!pathOccupied(candRp) && !pathOccupied(candSrc) && !pathOccupied(`${candSrc}.images`) && !pathOccupied(`${candRp}.baseline.json`) && !pathOccupied(`${candRp}.assets`)) {
        output = candRp;
        break;
      }
    }
  }
  const outSource = input.outSource ? resolve(writeRoot, input.outSource) : output ? output.slice(0, -3) + extname(sourcePath) : null;
  if (!dryRun && (!output || extname(output) !== '.rp')) throw new Error('改稿需要新的 output .rp 路径；只查看影响请传 dryRun:true。');
  if (outSource && !['.rp1', '.json'].includes(extname(outSource))) throw new Error('outSource 必须是 .rp1 或 .json。');
  const assets = output && `${output}.assets`;
  const sourceImages = outSource && `${outSource}.images`;
  const destinations = [output, outSource, output && `${output}.baseline.json`, assets, sourceImages].filter(Boolean);
  for (const path of destinations) {
    assertWritable(path);
    if (pathOccupied(path)) throw Object.assign(new Error(`改稿输出已存在，请使用新文件名：${path}`), { code: 'E_OUTPUT_EXISTS' });
  }
  const parent = dirname(output ?? rpPath);
  assertWritable(join(parent, '.revision'));
  mkdirSync(parent, { recursive: true });
  const stage = mkdtempSync(join(parent, '.revision-'));
  const published = [];
  try {
    const patched = runWorkflow('patch', sourcePath, { operations, expectedHash, format: extname(sourcePath) });
    if (!patched.ok) return { status: 'failed', stage: 'source-patch', ...patched };
    const candidateSource = join(stage, 'candidate' + extname(sourcePath));
    writeFileSync(candidateSource, patched.sourceText);
    const mergedSource = join(stage, 'merged' + extname(outSource ?? sourcePath));
    const merged = runWorkflow('merge-revision', candidateSource, { rp: rpPath, baseline: baselinePath, outSource: mergedSource,
      prefer, resolutions });
    if (!merged.ok) return { ...merged, source: sourcePath, stage: merged.stage ?? 'merge', impact: patched.diff };
    const restored = runWorkflow('restore-tokens', candidateSource, { merged: mergedSource, format: extname(mergedSource) });
    if (!restored.ok) return { status: 'failed', stage: 'source-preservation', ...restored };
    writeFileSync(mergedSource, restored.sourceText);
    const summary = { status: dryRun ? 'planned' : 'completed', impact: patched.diff, sync: merged.summary,
      operations: patched.operations, restoredTokenReferences: restored.restoredTokenReferences, originalFilesPreserved: true };
    if (dryRun) return { ...summary, verification: { semantic: true, nativePreview: false } };
    // Keep source text/expressions intact. The compiler finds images against the
    // real input source and snapshots just the relative references it renders.
    const stagedImages = join(stage, 'source-images');
    const built = buildRevision(mergedSource, stage, { imageSource: sourcePath, imageSnapshotDir: stagedImages, nativeVersion });
    if (built.status !== 'completed') return built;
    for (const [path, hash] of originalHashes) if (fileHash(path) !== hash)
      throw Object.assign(new Error(`改稿过程中输入已被修改：${path}`), { code: 'E_CONCURRENT_MODIFICATION' });
    const hasSourceImages = pathOccupied(stagedImages);
    if (hasSourceImages) {
      mkdirSync(dirname(sourceImages), { recursive: true });
      assertWritable(sourceImages);
      copyTreeExclusive(stagedImages, sourceImages, () => published.push(sourceImages));
    }
    copyTreeExclusive(built.artifacts.directory, assets, () => published.push(assets));
    const rebase = value => {
      if (typeof value === 'string') return value.replaceAll(built.artifacts.directory, assets)
        .replaceAll(stagedImages, sourceImages)
        .replaceAll(mergedSource, outSource).replaceAll(built.output, output).replaceAll(stage, assets);
      if (Array.isArray(value)) return value.map(rebase);
      if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rebase(v)]));
      return value;
    };
    const rewriteReports = dir => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) rewriteReports(path);
        else if (entry.name.endsWith('.json')) writeFileSync(path, JSON.stringify(rebase(JSON.parse(readFileSync(path, 'utf8'))), null, 2) + '\n');
      }
    };
    rewriteReports(assets);
    const durable = rebase(built);
    for (const [from, to] of [[mergedSource, outSource], [built.output, output]]) {
      mkdirSync(dirname(to), { recursive: true });
      try { copyFileSync(from, to, constants.COPYFILE_EXCL); }
      catch (error) { failIfOutputExists(error, to); }
      published.push(to);
    }
    const baseline = rebase(JSON.parse(readFileSync(built.baseline, 'utf8')));
    baseline.outputRp = output; baseline.sourcePath = outSource;
    baseline.rpSha256 = fileHash(output); baseline.sourceSha256 = fileHash(outSource);
    try { writeFileSync(`${output}.baseline.json`, JSON.stringify(baseline, null, 2) + '\n', { flag: 'wx' }); }
    catch (error) { failIfOutputExists(error, `${output}.baseline.json`); }
    published.push(`${output}.baseline.json`);
    const report = { ...summary, output, source: outSource, baseline: `${output}.baseline.json`,
      ...(hasSourceImages ? { sourceImages } : {}),
      sha256: fileHash(output), previews: durable.previews, artifacts: durable.artifacts,
      ...(durable.contactSheet ? { contactSheet: durable.contactSheet } : {}),
      ...(durable.statesSheet ? { statesSheet: durable.statesSheet } : {}),
      verification: built.verification,
      structure: built.structure, eventCoverage: built.eventCoverage,
      report: join(assets, 'revision-report.json') };
    writeFileSync(report.report, JSON.stringify(report, null, 2) + '\n');
    return report;
  } catch (error) {
    // Only directories/files created by this transaction are in published.
    for (const path of published) rmSync(path, { recursive: true, force: true });
    throw error;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
