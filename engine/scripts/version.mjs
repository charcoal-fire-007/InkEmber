// Axure 版本边界：文件头识别 + 目标版本解析 + 宿主/模板/安装根按版本绑定。
//
// 文件头结构：magic 0xAC 0xEF + u16 LE 版本号。
//   Axure RP 9  -> ac ef 09 00
//   Axure RP 11 -> ac ef 0b 00
// 版本号是「文件自己的属性」。写侧的字段编码必须跟它走，不能按「本机此刻开着哪个 Axure」猜，
// 也不能只改文件头当降级器——两版的字段类型与值语义都不同（见 version-fields.mjs）。
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

export const DEFAULT_VERSION = 11;
export const MAGIC0 = 0xac;
export const MAGIC1 = 0xef;

function spec(version) {
  const v = Number(version);
  const table = {
    9: {
      version: 9,
      label: 'Axure RP 9',
      appPath: process.env.AXURE_APP_RP9 || '/Applications/Axure RP 9.app',
      templateEnv: 'AXURE_BLANK_TEMPLATE_RP9',
      defaultTemplate: join(homedir(), 'Library/Application Support/zee-axure/templates/axure-rp9-blank.rp'),
    },
    11: {
      version: 11,
      label: 'Axure RP 11',
      appPath: process.env.AXURE_APP_RP11 || '/Applications/Axure RP 11.app',
      templateEnv: 'AXURE_BLANK_TEMPLATE_RP11',
      defaultTemplate: join(homedir(), 'Library/Application Support/zee-axure/templates/axure-rp11-blank.rp'),
    },
  };
  const found = table[v];
  if (!found) {
    throw new Error(`Unsupported Axure version ${JSON.stringify(version)}. Supported: ${Object.keys(table).join(', ')}`);
  }
  return found;
}

export function versionSpec(version) { return spec(version); }
export function versionLabel(version) { return spec(version).label; }
const windowsInstallPaths = new Map();
function windowsInstallPath(version) {
  if (windowsInstallPaths.has(version)) return windowsInstallPaths.get(version);
  const exe = `AxureRP${version}.exe`;
  const candidates = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]
    .filter(Boolean).map(root => join(root, 'Axure', `Axure RP ${version}`));
  for (const key of [
    'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
    'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
    'HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
  ]) {
    if (candidates.some(path => existsSync(join(path, exe)))) break;
    const result = spawnSync('reg.exe', ['query', key, '/s', '/v', 'InstallLocation'], {
      encoding: 'utf8', windowsHide: true, timeout: 4000,
    });
    for (const match of (result.stdout ?? '').matchAll(/^\s*InstallLocation\s+REG_SZ\s+([^\r\n]+)/gm)) {
      const path = match[1].trim();
      if (path && existsSync(join(path, exe))) { candidates.push(path); break; }
    }
  }
  const path = candidates.find(candidate => existsSync(join(candidate, exe)));
  windowsInstallPaths.set(version, path);
  return path;
}

export function resolveAppPath(version) {
  const s = spec(version);
  return (process.platform === 'win32' && !process.env[`AXURE_APP_RP${s.version}`]
    ? windowsInstallPath(s.version) : null) ?? s.appPath;
}

export function installRoot(version) {
  const app = resolveAppPath(version);
  const bundle = join(app, 'Contents/Resources/DefaultSettings'); // macOS .app bundle
  if (existsSync(bundle)) return bundle;
  const direct = join(app, 'DefaultSettings'); // Windows/Linux install layout
  if (existsSync(direct)) return direct;
  return bundle;
}

// 从 .rp 字节流读版本；不是 Axure 容器或版本未知时抛错（不猜）。
export function detectFileVersion(file) {
  if (!file || file.length < 8) throw new Error('Not an Axure .rp container: too short');
  if (file[0] !== MAGIC0 || file[1] !== MAGIC1) {
    throw new Error(`Not an Axure .rp container: magic ${file[0]?.toString(16)} ${file[1]?.toString(16)} != ac ef`);
  }
  const version = file.readUInt16LE(2);
  spec(version);                       // 未支持的版本在这里抛错
  return version;
}

export function tryDetectFileVersion(file) {
  try { return detectFileVersion(file); } catch { return null; }
}

// 目标版本：显式参数 > AXURE_TARGET_VERSION > 默认 11（保持 RP 11 默认行为不变）。
export function resolveTargetVersion(explicit) {
  if (explicit !== undefined && explicit !== null && explicit !== '') return spec(explicit).version;
  const env = process.env.AXURE_TARGET_VERSION;
  if (env) return spec(env).version;
  return DEFAULT_VERSION;
}

export function templateCandidates(version) {
  const s = spec(version);
  const out = [];
  if (process.env[s.templateEnv]) out.push({ path: process.env[s.templateEnv], from: s.templateEnv });
  out.push({ path: s.defaultTemplate, from: 'default' });
  out.push({ path: join(tmpdir(), `axure-rp${s.version}-blank.rp`), from: 'tmp-fallback' });
  if (tmpdir() !== '/tmp') out.push({ path: `/tmp/axure-rp${s.version}-blank.rp`, from: 'tmp-fallback' });
  return out;
}
