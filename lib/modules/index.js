/**
 * modules/index — 模块系统入口
 *
 * 用法（在插件 apply 里）：
 *   const mods = await initModules({ config, logger, workspace });
 *   // mods.commands  交给 buildCommandList 拼接
 *   // mods.tools     逐个 ctx.tools.register
 *   // mods.caps      给扩展包调
 *
 * 为什么用 globalThis 传：官方插件的命令表在 gateway/middleware-setup 里构建，
 * 那里拿不到 apply 的局部变量。用 Symbol 桥传是最小侵入。
 */
import { join } from 'node:path';
import { loadModules, resetLoaded } from './loader.js';

export const MODULES_SYMBOL = Symbol.for('dsh-qqbot-bnn.modules.v1');

/** 解析模块目录：{workspace}/Bot/modules */
export function modulesRootOf(workspace) {
  return join(workspace || process.cwd(), 'Bot', 'modules');
}

/**
 * 初始化模块系统。
 *
 * @param {{config?:object, logger?:object, workspace?:string, defaultEnabled?:boolean}} p
 */
export async function initModules({ config = {}, logger = console, workspace, defaultEnabled = false } = {}) {
  if (config.modulesEnabled === false) {
    logger.info?.('[模块] 模块系统已关闭（config.modulesEnabled=false）');
    return { loaded: [], errors: [], sink: null, root: '' };
  }
  const root = modulesRootOf(workspace || config.cwd);
  const dataRoot = join(workspace || config.cwd || process.cwd(), 'Bot', '用户数据');
  resetLoaded();
  const r = await loadModules({ modulesRoot: root, dataRoot, logger, defaultEnabled });
  const result = {
    root: r.root,
    loaded: r.loaded,
    skipped: r.skipped,
    errors: r.errors,
    commands: r.sink.commands,
    tools: r.sink.tools,
    tasks: r.sink.tasks,
    caps: r.sink.caps,
    events: r.sink.events,
  };
  try { globalThis[MODULES_SYMBOL] = result; } catch { /* ignore */ }
  logger.info?.('[模块] 已加载 ' + r.loaded.length + ' 个（命令 ' + r.sink.commands.length + ' / 工具 ' + r.sink.tools.length + '）');
  for (const e of r.errors) logger.warn?.('[模块] ' + e.error);
  return result;
}

/** 取已加载的模块结果（middleware-setup 用）。 */
export function currentModules() {
  try { return globalThis[MODULES_SYMBOL] || null; } catch { return null; }
}
