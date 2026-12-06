#!/usr/bin/env node
// axure-cli.mjs — 统一 Agent 驱动入口。Windows 由 bin/axure.cmd 设置模板位置。
// 动词: gen / revise / preview / compile / read / blank / rp1 / help，其余透传结构命令注册表。
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { resolveAppPath } from '../engine/scripts/version.mjs';
import { pythonExecutable } from '../engine/scripts/python-runtime.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const ENGINE = join(ROOT, 'engine');
const [cmd, ...rest] = process.argv.slice(2);

function runNode(script, args) {
  const r = spawnSync(process.execPath, [script, ...args], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
function runPy(args) {
  const r = spawnSync(pythonExecutable, ['-X', 'utf8', ...args], { stdio: 'inherit' });
  if (r.error) console.error(r.error.message);
  process.exit(r.status ?? 1);
}
function need(cond, usage) { if (!cond) { console.error('usage: ' + usage); process.exit(1); } }

function runPreview(args, appRequired) {
  if (process.platform !== 'win32') return { status: 1, data: { ok: false, code: 'E_WINDOWS_ONLY', message: 'Axure desktop preview requires Windows.' } };
  // No shell interpolation: Windows paths may contain spaces, Chinese, and shell metacharacters.
  const r = spawnSync(pythonExecutable, [
    '-X', 'utf8', join(ROOT, 'tools', 'preview-windows.py'), ...args,
    ...(appRequired ? ['--exe', resolve(join(resolveAppPath(11), 'AxureRP11.exe'))] : []),
  ], { encoding: 'utf8', windowsHide: true });
  try { return { status: r.status ?? 1, data: JSON.parse(r.stdout) }; }
  catch { return { status: 1, data: { ok: false, code: 'E_PREVIEW_RUNNER', message: r.error?.message ?? (r.stderr?.trim() || 'No preview result.') } }; }
}

switch (cmd) {
  case 'gen': {
    const [spec, out, ...flags] = rest;
    need(spec && out, 'axure gen <spec.rp1> <out.rp> [--version 9|11] [--static] [--preview]');
    const args = ['generate', '--spec', spec, '--out-dir', dirname(out), '--out-rp', out, '--backend', 'native'];
    let preview = false, version;
    for (let i = 0; i < flags.length; i++) {
      if (flags[i] === '--static') args.push('--no-interactions');
      else if (flags[i] === '--preview') preview = true;
      else if (flags[i] === '--version') {
        need(['9', '11'].includes(flags[i + 1]), 'axure gen <spec.rp1> <out.rp> --version <9|11>');
        version = flags[++i];
      } else need(false, `unknown gen option: ${flags[i]}`);
    }
    const script = join(ENGINE, 'scripts', 'proto.mjs');
    if (!preview) runNode(script, [...args, ...(version ? ['--version', version] : [])]);
    need(process.platform === 'win32' && version !== '9', 'axure gen <spec.rp1> <out.rp> --preview [--version 11] (Windows only)');
    const built = spawnSync(process.execPath, [script, ...args, '--version', '11'],
      { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true });
    if (built.status !== 0) {
      if (built.stdout) process.stdout.write(built.stdout);
      if (built.stderr || built.error) console.error((built.stderr || built.error.message).trimEnd());
      process.exitCode = built.status ?? 1;
      break;
    }
    const result = JSON.parse(built.stdout);
    const opened = runPreview(['show', resolve(out)], true);
    console.log(JSON.stringify({ ...result, ok: Boolean(result.ok && opened.data.ok), generated: true, preview: opened.data }, null, 2));
    process.exitCode = opened.status;
    break;
  }
  case 'preview': {
    const usage = 'axure preview <file.rp> [--refresh] | axure preview --status | axure preview --close';
    if (rest.length === 1 && ['--status', '--close'].includes(rest[0])) {
      const { status, data } = runPreview([rest[0].slice(2)], false);
      console.log(JSON.stringify(data, null, 2));
      process.exitCode = status;
    } else {
      need(rest[0] && !rest[0].startsWith('--') && (rest.length === 1 || rest.length === 2 && rest[1] === '--refresh'), usage);
      const { status, data } = runPreview(['show', resolve(rest[0]), ...rest.slice(1)], true);
      console.log(JSON.stringify(data, null, 2));
      process.exitCode = status;
    }
    break;
  }
  case 'revise': {
    need(rest.length === 1, 'axure revise <request.json>');
    let result;
    try {
      const { assertNotProtected } = await import('../engine/scripts/engine.mjs');
      const requestFile = resolve(rest[0]);
      assertNotProtected(requestFile);
      const request = JSON.parse(readFileSync(requestFile, 'utf8').replace(/^\uFEFF/, ''));
      const { revisePrototype } = await import('../engine/scripts/revise.mjs');
      result = revisePrototype(request);
    } catch (error) {
      result = { status: 'error', code: error.code ?? 'E_REVISE_REQUEST', message: error.message };
    }
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = ['completed', 'planned'].includes(result.status) ? 0 : 1;
    break;
  }
  case 'proof':
    // Invoked by the agent only for a reference screenshot; never a generation hook.
    runNode(join(ROOT, 'tools', 'reference-proof.mjs'), rest);
    break;
  case 'compile': {
    const [spec, outdir] = rest;
    need(spec && outdir, 'axure compile <spec.rp1> <out-dir>');
    runNode(join(ENGINE, 'scripts', 'proto.mjs'), ['generate', '--compile-only', '--spec', spec, '--out-dir', outdir, '--backend', 'native']);
    break;
  }
  case 'read':
    need(rest[0], 'axure read <file.rp> [--json]');
    runNode(join(ENGINE, 'scripts', 'rp-read.mjs'), rest);
    break;
  case 'blank':
    need(rest[0] && rest[1], 'axure blank <in.rp> <out.rp> [keepPageName]');
    runNode(join(ROOT, 'tools', 'clean-blank.mjs'), rest);
    break;
  case 'rp1':
    need(rest[0], 'axure rp1 <capabilities|check|diagnose|inspect|simulate|decompile|...> ...');
    runPy([join(ENGINE, 'scripts', 'rp_language_cli.py'), ...rest]);
    break;
  case undefined: case 'help': case '--help': case '-h':
    console.log('axure — Axure 原型 CLI（默认离线生成；Windows 可选自动预览）\n');
    console.log('  axure gen <spec.rp1> <out.rp> [--version 9|11] [--static] [--preview]');
    console.log('  axure revise <request.json>                改稿、保留素材、生成新版本（不启动预览）');
    console.log('  axure preview <file.rp> [--refresh]         Windows RP 11：打开文件并触发预览');
    console.log('  axure preview --status | --close           查询/正常关闭工具自己打开的窗口');
    console.log('  axure proof <reference> <local-page-url> <new-dir> [--dpr 1|2|3]   对照截图校对实际页面一次');
    console.log('  axure compile <spec.rp1> <out-dir>         仅离线编译 + 2x 预览 + 审计');
    console.log('  axure read <file.rp> [--json]              读回校验（三零门禁）');
    console.log('  axure blank <in.rp> <out.rp> [pageName]    无 GUI 修复单页空白模板');
    console.log('  axure rp1 <subcommand> ...                 RP/1 语言工具');
    console.log('  axure rp1 capabilities --topic functions  查询 RP/1 支持的表达式函数（JSON）');
    console.log('  axure <structural-command> ...             结构级改稿（下表）\n');
    runNode(join(ENGINE, 'bin', 'structural.mjs'), ['--help']);
    break;
  default:
    runNode(join(ENGINE, 'bin', 'structural.mjs'), [cmd, ...rest]);
}
