import { AxureSession } from '../scripts/engine.mjs';
import { getCommand, listCommands } from '../scripts/registry.mjs';

const argv = process.argv.slice(2);

const commandList = () => listCommands().map(c => `  ${c.command.padEnd(24)} ${c.summary}`).join('\n');

if (argv.length === 0 || argv[0] === '--help' || argv[0] === '-h') {
  console.log(`用法: axure <command> [args...]\n\n结构编辑命令（axure <command> --help 查看用法）：\n${commandList()}`);
  process.exit(0);
}

const resolved = getCommand(argv[0]);

if (!resolved) {
  console.error(`未知命令 "${argv.slice(0, 2).join(' ')}"；可用命令：\n${commandList()}`);
  process.exit(1);
}

const args = argv.slice(1);
if (args.includes('--help') || args.includes('-h')) {
  console.log(`${resolved.command} — ${resolved.summary}\n入口: axure ${resolved.command} [脚本参数...]\n脚本用法: ${resolved.usage}`);
  process.exit(0);
}

try {
  const result = new AxureSession().run(resolved.command, args);
  if (result.stdout.length) process.stdout.write(result.stdout);
  if (result.stderr.length) process.stderr.write(result.stderr);
  process.exit(result.status ?? 1);
} catch (error) {
  // 引擎拒绝（红线/白名单/未知命令）只走 stderr，不污染 stdout。
  console.error(error && error.message ? error.message : String(error));
  process.exit(1);
}
