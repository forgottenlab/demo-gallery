# Demo Gallery 演示目录

按主题浏览交互式技术演示。默认使用英文，点击 **中文** 可切换为简体中文。[English README](./README.md)

[打开演示目录](https://forgottenlab.github.io/demo-gallery/)

## 人工引导式对话管理

| 演示 | 可体验的内容 |
| --- | --- |
| [动态上下文引导](https://forgottenlab.github.io/demo-gallery/demos/context-steering/) | 调整抽象研究重点的顺序，保留原始时间线与次要探索。 |
| [对话关系](https://forgottenlab.github.io/demo-gallery/demos/conversation-relationships/) | 标记示例消息、关联主题，并检验研究顺序是否构成图路径。 |
| [持久化任务计划](https://forgottenlab.github.io/demo-gallery/demos/task-plan/) | 编辑和排序任务、查看来源消息，并审核模拟 AI 状态建议。 |
| [对话分支](https://forgottenlab.github.io/demo-gallery/demos/conversation-branching/) | 决定如何处理话题偏移，以及把哪些发现带回主线上下文。 |
| [综合工作台](https://forgottenlab.github.io/demo-gallery/demos/conversation/) | 在同一个工作台切换对话、研究上下文、任务进度与支线探索。 |

目录展示项目讨论和任务进度贡献，分支页另行标注相关社区提案。[Discussion #64264](https://github.com/openai/codex/discussions/64264) · [Issue #64255](https://github.com/openai/codex/issues/64255) · [社区 Issue #50606](https://github.com/openai/codex/issues/50606)

## 本地运行

在仓库根目录用 Python 3 启动静态服务，再打开[演示目录](http://127.0.0.1:8000/)。按 **Ctrl+C** 停止服务。

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

关系、任务、分支与综合工作台共用示例场景及浏览器状态。点击 **重置演示数据** 可恢复这四个演示中的两个场景。原始抽象原型可单独重置。语言设置在整个目录中共享。示例使用虚构数据与预设建议，演示不会向外部服务发送数据。

## 维护目录

- 在 `demos/<slug>/` 增加独立演示，在 `assets/catalog.js` 登记标题、简介、路径及所属主题。在目录数据中添加主题即可在首页生成对应区块。引用支持 Issue、Discussion 和 Pull Request。
- 复用 `assets/` 中的顶部导航、语言控制和样式，使用相对 URL，为独立主题分配各自的本地存储键。对话主题继续使用 `demo-gallery:conversation:v1` 以读取现有浏览器数据。
- 检查桌面与移动端的英中页面。可从父目录启动本地服务打开 `/demo-gallery/`，访问每个目录入口并测试返回主题的路径。
- 本地工程上下文、私有日志和截图放在公开文件范围之外。
