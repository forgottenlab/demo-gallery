# Demo Gallery

A static catalog of interactive technical demos. English is the default. Use **中文** to switch to Simplified Chinese. [简体中文说明](./README.zh-CN.md)

[Open Demo Gallery](https://forgottenlab.github.io/demo-gallery/)

## Human-guided Conversation Management

| Demo | Explore |
| --- | --- |
| [Dynamic Context Steering](https://forgottenlab.github.io/demo-gallery/demos/context-steering/) | Reorder abstract research priorities while preserving the original timeline and secondary explorations. |
| [Conversation Relationships](https://forgottenlab.github.io/demo-gallery/demos/conversation-relationships/) | Annotate sample messages, connect topics, and check whether the research order forms a graph path. |
| [Persistent Task Plan](https://forgottenlab.github.io/demo-gallery/demos/task-plan/) | Edit and reorder tasks, read source messages, and review simulated AI status suggestions. |
| [Conversation Branching](https://forgottenlab.github.io/demo-gallery/demos/conversation-branching/) | Decide how to handle a topic shift and bring selected findings back into the main context. |
| [Integrated Workspace](https://forgottenlab.github.io/demo-gallery/demos/conversation/) | Switch between conversation, research context, task progress, and side exploration in one workspace. |

The gallery links the project discussion and task-progress contribution. The branching demo separately links a community proposal. [Discussion #64264](https://github.com/openai/codex/discussions/64264) · [Issue #64255](https://github.com/openai/codex/issues/64255) · [Community Issue #50606](https://github.com/openai/codex/issues/50606)

## Run locally

Start a static server from the repository root using Python 3, then open [the gallery](http://127.0.0.1:8000/). Stop the server with **Ctrl+C**.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

The relationships, task plan, branching, and integrated demos share the same scenarios and browser state. **Reset demo data** restores both scenarios across those demos. The abstract prototype resets separately. The language setting applies across the gallery. All examples use sample data and preset suggestions, and the demos send no data to external services.

## Maintain the gallery

- Add a self-contained demo in `demos/<slug>/` and register its title, description, path, and topic in `assets/catalog.js`. Add a topic there to get its own section with no gallery layout changes. References support Issue, Discussion, and Pull Request types.
- Reuse the shared header, language control, and styles in `assets/`. Use relative URLs and give unrelated themes their own local-storage keys. The conversation theme retains `demo-gallery:conversation:v1` for existing browser data.
- Test the site at desktop and mobile widths in both languages. Validate the repository prefix by serving the parent directory locally and opening `/demo-gallery/`, then follow each catalog entry and its topic return link.
- Keep local engineering context, private logs, and screenshots outside the public file set.
