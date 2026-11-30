# Demo Gallery 演示目录

[English](./README.md) | [简体中文](./README.zh-CN.md)

汇集独立的交互式技术概念、研究原型与开源社区贡献。

[打开演示目录](https://forgottenlab.github.io/demo-gallery/)

## 🎯 为什么创建这个项目

Demo Gallery 用小型交互示例呈现技术提案，是供不同技术领域长期展示原型的平台。当前目录探索长期对话的两个方面。站点默认使用英文，每页均可点击 **中文** 切换为简体中文。

## 🧭 研究主题

| 主题 | 研究问题 |
| --- | --- |
| [人工引导式对话管理](https://forgottenlab.github.io/demo-gallery/#human-guided-conversation-management) | 用户怎样在一段长期对话中引导研究、任务和支线探索？ |
| [长期对话连续性](https://forgottenlab.github.io/demo-gallery/#long-running-conversation-continuity) | 对话达到长度上限后，怎样通过结构化交接和可追溯的证据，在关联会话中恢复工作？ |

[研究主题关系图](https://forgottenlab.github.io/demo-gallery/#topic-map)以无向连线展示两个主题共享的上下文管理、持久化任务状态与可追溯证据等设计思想。技术依赖、执行顺序、系统集成与官方认可均需要独立依据。选择节点可筛选主题目录及其社区引用，再点同一节点或点击 **显示全部主题** 可清除筛选。折叠关系图后仍可浏览目录。

## 🧪 交互演示

| 分组与演示 | 可体验的内容 |
| --- | --- |
| 上下文与探索 · [动态上下文引导](https://forgottenlab.github.io/demo-gallery/demos/context-steering/) | 调整研究优先级，保留原始时间线及次要探索。 |
| 上下文与探索 · [对话关系](https://forgottenlab.github.io/demo-gallery/demos/conversation-relationships/) | 标注概念关联，独立设置研究顺序，并检查顺序中相邻的重点是否已有显式关联。 |
| 上下文与探索 · [动态意图与上下文管理](https://forgottenlab.github.io/demo-gallery/demos/intent-management/) | 调整优先级、重新评估关联任务，并确认新的意图版本。执行授权单独记录。 |
| 任务与方向 · [持久化任务计划](https://forgottenlab.github.io/demo-gallery/demos/task-plan/) | 编辑和排序任务，跟踪进度与核验状态，查看证据，并确认或拒绝模拟状态建议。 |
| 任务与方向 · [对话分支](https://forgottenlab.github.io/demo-gallery/demos/conversation-branching/) | 选择继续、忽略建议或创建模拟分支，再决定带回主线上下文的发现。 |
| 综合体验 · [综合工作台](https://forgottenlab.github.io/demo-gallery/demos/conversation/) | 在同一个工作台使用共用的对话、研究、任务与分支示例。意图管理和续接原型有独立页面与状态。 |
| 阅读与交互 · [流式响应滚动与跟随机制](./demos/streaming-scroll/) | 比较跟随实时回复与从头阅读，体验键盘翻页、暂时暂停与恢复、四种回复场景及滚动诊断。 |
| 长期对话连续性 · [关联对话续接](https://forgottenlab.github.io/demo-gallery/demos/conversation-continuation/) | 达到模拟长度上限后，普通新建聊天或创建关联会话。审核交接内容、查看会话链，并追溯所选条目的来源消息。 |

**动态意图与上下文管理**保留原始对话、证据和早期意图版本。探索优先、均衡及执行优先三种模式影响可选意图守护助手的预设建议。

**关联对话续接**提供原始会话引用、结构化摘要、带来源索引的摘要三种方式。索引可定位具体来源消息。来源删除与权限撤销分别呈现不可用状态。历史授权记录的是过去的决定，执行前须核对当前指令和实际状态。

**流式响应滚动与跟随机制**使用本地预设回复，提供 30、75、180、360 四档速度，也可在 20 至 500 之间自定义。单位为每秒输出的 Unicode 码点数。可选择纯文本、混合 Markdown、预设准备摘要或生成途中增高的图表。混合 Markdown 用预设内容演示标题、段落、列表、表格和围栏代码块。聚焦对话记录后，可用空格或 Shift + 空格翻页。离开底部会暂时暂停跟随，设置开启时可滚回底部或点击「跳到最新内容」恢复。 [图 1 · 开启与关闭跟随](./docs/streaming-scroll/figure-1.png) · [图 2 · 暂停与恢复](./docs/streaming-scroll/figure-2.png)

## 💬 社区贡献与设计图示

- **ForgottenLab 自发提案。** 原始对话管理讨论与持久任务进度议题是第一个主题的设计依据。[Discussion #64264](https://github.com/openai/codex/discussions/64264) · [Issue #64255](https://github.com/openai/codex/issues/64255)
- **相关社区提案。** 分支演示引用 tianlrz 的受控交接提案。关于连续性，ForgottenLab 在另一位作者的议题下提出带来源索引的续接方案。其他相关提案讨论硬性长度上限后的恢复，以及用于选择性迁移的稳定消息标识。[Issue #50606](https://github.com/openai/codex/issues/50606) · [原 Issue #36584](https://github.com/openai/codex/issues/36584) · [ForgottenLab 的评论](https://github.com/openai/codex/issues/36584#issuecomment-7254808426) · [Issue #41531](https://github.com/openai/codex/issues/41531) · [Discussion #28865](https://github.com/openai/codex/discussions/28865)
- **意图管理设计参考。** 可选意图守护助手参考 theyv 的 Shape & Execute 建议。持久工作记录、规格版本与人工决定参考 dijarvrella 对 WorkLedger 的说明。[Shape & Execute](https://github.com/theyv/shape-and-execute) · [WorkLedger](https://workledger-ai.com/product) · [WorkLedger 回复](https://github.com/openai/codex/discussions/64264#discussioncomment-19997685)

| 图示 | 表达的设计 | 来源 |
| --- | --- | --- |
| Figure 1、1b | 固定的对话时间线、可调整的研究优先级和用户选择的研究路径 | [原始讨论](https://github.com/openai/codex/discussions/64264) |
| Figure 2 | 汇集任务、研究重点、探索和消息操作的工作台概念 | [原始讨论](https://github.com/openai/codex/discussions/64264) |
| Figure 3 | 区分研究优先级与演进中的任务意图 | [SVG](./docs/intent-management/figure-3.svg) · [PNG](./docs/intent-management/figure-3.png) · [研究优先级与范围回复](https://github.com/openai/codex/discussions/64264#discussioncomment-19997850) |
| Figure 4 | 人工处理研究中新出现的发现 | [SVG](./docs/intent-management/figure-4.svg) · [PNG](./docs/intent-management/figure-4.png) · [设计补充](https://github.com/openai/codex/discussions/64264#discussioncomment-19997697) |

## 🚀 本地运行

在仓库根目录用 Python 3 启动静态服务。打开本地目录，使用完毕后在终端按 **Ctrl+C** 停止服务。[本地演示目录](http://127.0.0.1:8000/)

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

启动服务器后可直接访问该演示。 [本地流式演示](http://127.0.0.1:8000/demos/streaming-scroll/)

## 🧱 项目结构与验证

| 路径 | 用途 |
| --- | --- |
| `index.html`、`assets/gallery.*`、`assets/topic-map.js` | 首页、目录渲染和主题筛选 |
| `assets/catalog.js`、`assets/site.*` | 主题、演示信息、社区引用及共享站点控件 |
| `demos/<slug>/` | 每个演示的独立入口 |
| `docs/intent-management/` | Figure 3 和 Figure 4 的 SVG 与 PNG |
| `docs/streaming-scroll/`、`tests/streaming_scroll.py` | 流式演示实录图与浏览器回归脚本 |

- 在 `assets/catalog.js` 所属主题下登记演示一次，使用唯一 ID 和稳定的 `demos/<slug>/` 路径。主题可使用平铺的 `demos` 或有序的双语 `groups`。`findDemo` 为演示返回链接提供所属主题。
- 保持现有主题锚点、`#topic-map` 和公开路径稳定。用 `topicRelationships` 的 `source`、`target` 及双语 `description` 登记明确的概念关联。独立主题无需连线。
- 主题引用放在 `references`，演示主引用放在 `demo.reference`，演示页面呈现的补充资料放在 `demo.relatedReferences`。复用共享页头、语言切换和相对 URL。
- 使用 Node.js 22 或更新版本运行下方目录校验，并用 `node --check` 检查变更的 JavaScript。桌面与移动端均检查两种语言。可从仓库父目录启动本地服务，验证 `/demo-gallery/`、演示返回链接和浏览器前进后退。

```powershell
node --input-type=module -e "import { validateCatalog } from './assets/catalog.js'; validateCatalog()"
```

流式演示的浏览器回归需要 Python Playwright 和已安装的 Chrome 或 Edge。脚本临时启动本地服务，并按 `/demo-gallery/` 子路径测试。追加 `--figures docs/streaming-scroll` 可重新生成两张对比 PNG。

```powershell
python tests/streaming_scroll.py --channel chrome
```

## 🛡 范围、隐私与贡献

演示使用虚构示例和预设建议，在浏览器中模拟操作，不使用账号、真实对话、在线模型、遥测或外部运行时请求。续接演示展示历史 Git 指令的含义，无实际 Git 操作。尚未测量检索的成本与性能。

语言偏好全站共享。对话关系、任务计划、分支和综合工作台共用 `demo-gallery:conversation:v1`。意图与续接演示分别使用 `demo-gallery:intent-management:v1` 和 `demo-gallery:continuation:v1`。重置仅影响各自的演示或共用状态的演示组。动态上下文引导的状态保留在当前页面。主题筛选是临时状态。

流式演示使用 `demo-gallery:streaming-scroll:follow:v1` 保存跟随偏好。提示词和回复保留在当前页面。重置清空对话和演示控件，保留跟随偏好。

提交反馈或改动可参考 ForgottenLab 的贡献指南。私有日志、本地记录和截图应留在公开改动范围之外。本仓库当前未声明许可证。[贡献指南](https://github.com/forgottenlab/.github/blob/main/CONTRIBUTING.md)
