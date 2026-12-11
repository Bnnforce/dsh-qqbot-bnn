# dsh-qqbot-bnn

> 基于 [腾讯官方 dsh-qqbot](https://github.com/tencent-connect/dsh-qqbot)（MIT）的**模块化分支**：
> QQ 通道 + 模块系统。核心只提供基础设施，玩法与功能以模块扩展。

## 为什么有这个仓库

官方版是干净、活跃、MIT 的 QQ 通道，但没有扩展机制；
zaofan 版有扩展包但 24 MB、AFL-3.0、改 dist 无版本控制。

这个分支取两者之长：

| | 官方 | zaofan | **本仓库** |
|---|---|---|---|
| 代码量 | 437 KB | 24 MB | **437 KB + 模块层** |
| 许可 | MIT | AFL-3.0 | **MIT** |
| 会话/队列/媒体 | ✅ | ✅ | ✅（继承官方） |
| 扩展机制 | ❌ | ✅ | **✅ 模块系统** |
| 加功能要改核心 | 要 | 不要 | **不要** |

## 架构

```
QQ ──► 官方基础设施（继承，不改）
         ├── 网关 / 心跳 / 重连
         ├── 会话 / 队列 / 超时 / 历史
         ├── 媒体 / 富媒体理解 / 视觉
         └── 内置命令（new/model/stop/ping/help…）
                │
                ├──► lib/modules/（本仓库新增）
                │      ├── scan    扫 {workspace}/Bot/modules/
                │      ├── state   启用状态 _state.json
                │      ├── loader  动态 import + ctx
                │      └── index   聚合 + 命令表注入
                │
                └──► 模块（不在本仓库，用户自己放）
                       ├── 命令 / 工具 / 能力
                       ├── 定时任务 / 事件
                       └── 静态资源
```

## 模块能做什么

```js
export default {
  id: 'play-dice',
  register(ctx) {
    // 斜杠命令
    ctx.command({ name: ['骰子', 'dice'], description: '掷骰子', run: async (msg) => '掷出 ' + ctx.rng.int(1, 6) });

    // 模型工具
    ctx.tool({ name: 'roll_dice', description: '掷骰子', schema: {}, run: async () => ({ ok: true, msg: '6' }) });

    // 定时任务
    ctx.task({ id: 'daily_reset', everyMs: 86400000, run: async () => {} });

    // 事件
    ctx.on('message', (msg) => {});

    // 能力（给别的模块/扩展包调）
    ctx.cap('play.dice', () => 6);
  },
};
```

## 装模块

```
{workspace}/Bot/modules/
  my-module/
    module.prop      id / name / version / apiVersion=1
    index.mjs        export default { register(ctx) }
    assets/          可选
  simple.mjs         单文件模块也行
```

然后启用：

```json
// {workspace}/Bot/modules/_state.json
{ "version": 1, "enabled": ["my-module"], "disabled": [] }
```

**新装模块默认停用**，必须在 `_state.json` 里显式启用。

## 安装

```bash
dsh plugin --profile web add dsh-qqbot-bnn
```

配置（`cordis.patch.yml`）：

```yaml
- id: im-qqbot-bnn
  name: 'dsh-qqbot-bnn'
  config:
    appId: '你的AppID'
    appSecret: '你的AppSecret'
    requireMention: false
    modulesEnabled: true
    modulesDefaultEnabled: false
```

## 与官方版的差异

只改了 3 个文件：

| 文件 | 改动 |
|---|---|
| `lib/index.js` | apply 里加载模块（bootstrapGateway 之前） |
| `lib/gateway/middleware-setup.js` | 命令表 concat 模块命令 |
| `lib/modules/*` | 新增模块系统（约 400 行） |

其余继承官方 0.5.6，未改一行。升级时只 rebase 这 3 个文件。

## 许可

MIT。上游版权见 `LICENSE`（腾讯官方）。
