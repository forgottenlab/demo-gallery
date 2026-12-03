const demo = (id, slug, icon, title, description, reference) => ({ id, path: 'demos/' + slug + '/', icon, title, description, reference });
const group = (title, demos) => ({ title, demos });

const continuationComment = {
  url: 'https://github.com/openai/codex/issues/36584#issuecomment-7254808426',
  label: { en: 'My comment on a community proposal · Issue #36584', zh: '我在社区提案中的评论 · Issue #36584' }
};

const continuation = {
  ...demo('continuation', 'conversation-continuation', 'continuation',
    { en: 'Linked Conversation Continuation', zh: '关联对话续接' },
    { en: 'Continue long-running conversations with a structured handoff and traceable references to original messages.', zh: '通过结构化交接和可追溯的原始消息引用，延续长期对话与任务。' },
    continuationComment),
  relatedReferences: [
    { url: 'https://github.com/openai/codex/issues/36584', label: { en: 'Issue #36584 · One-click handoff', zh: 'Issue #36584 · 一键交接' } },
    { url: 'https://github.com/openai/codex/issues/41531', label: { en: 'Issue #41531 · Recovery after a hard limit', zh: 'Issue #41531 · 硬性上限后的恢复' } },
    { url: 'https://github.com/openai/codex/discussions/28865', label: { en: 'Discussion #28865 · Message IDs and selective transfer', zh: 'Discussion #28865 · 消息标识与选择性迁移' } }
  ]
};

export const topics = [{
  id: 'human-guided-conversation-management',
  title: { en: 'Human-guided Conversation Management', zh: '人工引导式对话管理' },
  description: {
    en: 'Explore how to balance creativity, task goals, research direction, and user control within a long conversation.',
    zh: '探索如何在一段长期对话中平衡创造性、任务目标、研究方向与用户控制。'
  },
  groups: [
    group({ en: 'Context & Exploration', zh: '上下文与探索' }, [
      demo('steering', 'context-steering', 'steering',
        { en: 'Dynamic Context Steering', zh: '动态上下文引导' },
        { en: 'Reorder research priorities and preserve the original conversation.', zh: '调整研究重点的推进顺序，保留原始对话。' }),
      demo('relationships', 'conversation-relationships', 'relationships',
        { en: 'Conversation Relationships', zh: '对话关系' },
        { en: 'Annotate messages, connect topics, and test a research path.', zh: '标记消息、关联主题，并检验研究顺序是否构成路径。' }),
      {
        ...demo('intent-management', 'intent-management', 'steering',
          { en: 'Dynamic Intent & Context Management', zh: '动态意图与上下文管理' },
          { en: 'Compare a pointer Goal with the approved intent, distinguish runtime from governance, and confirm any revision.', zh: '对照指针式 Goal 与已批准意图，区分运行状态与治理状态，并确认任何修订。' },
          { url: 'https://github.com/openai/codex/discussions/64264#discussioncomment-19997850', label: { en: 'Discussion · Research priority and task scope', zh: '讨论 · 研究优先级与任务范围' } }),
        relatedReferences: [
          { kind: 'official', url: 'https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex', label: { en: 'Using Goals in Codex', zh: '在 Codex 中使用 Goal' } },
          { kind: 'official', url: 'https://github.com/openai/codex/blob/main/codex-rs/ext/goal/src/spec.rs', label: { en: 'Goal tool status contract', zh: 'Goal 工具的状态约定' } },
          { kind: 'official', url: 'https://github.com/openai/codex/blob/main/codex-rs/ext/goal/templates/goals/continuation.md', label: { en: 'Goal continuation prompt', zh: 'Goal 续接提示' } },
          { kind: 'community', url: 'https://github.com/openai/codex/discussions/64264#discussioncomment-20019393', label: { en: 'SebastiaanBoon · pointer and TASK.md convention, described as untested', zh: 'SebastiaanBoon · 指针与 TASK.md 约定，作者标明未经测试' } },
          { kind: 'community', url: 'https://github.com/openai/codex/discussions/64264#discussioncomment-20028007', label: { en: 'SebastiaanBoon · pointer Goal and reassessment options, untested', zh: 'SebastiaanBoon · 指针式 Goal 与重新评估选项，未经测试' } },
          { kind: 'community', url: 'https://github.com/openai/codex/discussions/64264#discussioncomment-20034899', label: { en: 'SebastiaanBoon · pause, continuation, and blocked status, untested', zh: 'SebastiaanBoon · 暂停、续接与 blocked 状态，未经测试' } }
        ]
      }
    ]),
    group({ en: 'Task & Direction', zh: '任务与方向' }, [
      demo('tasks', 'task-plan', 'tasks',
        { en: 'Persistent Task Plan', zh: '持久化任务计划' },
        { en: 'Track tasks and review simulated AI status suggestions against source messages.', zh: '跟踪任务，并对照来源消息审核模拟 AI 状态建议。' }),
      demo('branch', 'conversation-branching', 'branch',
        { en: 'Conversation Branching', zh: '对话分支' },
        { en: 'Decide how to handle a topic shift and bring useful findings back.', zh: '决定如何处理话题偏移，并把有用的发现带回主线。' },
        { url: 'https://github.com/openai/codex/issues/50606', label: { en: 'Related community proposal · Issue #50606', zh: '相关社区提案 · Issue #50606' } })
    ]),
    group({ en: 'Combined Experience', zh: '综合体验' }, [
      demo('integrated', 'conversation', 'integrated',
        { en: 'Integrated Workspace', zh: '综合工作台' },
        { en: 'Switch between conversation, research context, tasks, and side exploration.', zh: '在对话、研究上下文、任务和支线探索之间切换。' })
    ]),
    group({ en: 'Reading & Interaction', zh: '阅读与交互' }, [
      demo('streaming-scroll', 'streaming-scroll', 'streaming',
        { en: 'Streaming Response Scroll & Follow', zh: '流式响应滚动与跟随机制' },
        { en: 'Compare keeping your place with following a live reply, and try both modes using the keyboard.', zh: '比较保持阅读位置和跟随实时回复两种方式，并用键盘体验切换。' })
    ])
  ],
  references: [
    { type: 'discussion', number: 64264, scope: 'project', url: 'https://github.com/openai/codex/discussions/64264' },
    { type: 'issue', number: 64255, scope: 'contribution', url: 'https://github.com/openai/codex/issues/64255' }
  ]
}, {
  id: 'long-running-conversation-continuity',
  title: { en: 'Long-running Conversation Continuity', zh: '长期对话连续性' },
  description: {
    en: 'Explore work recovery after a conversation reaches its length limit, with structured handoffs and traceable access to original evidence.',
    zh: '探索长期对话达到长度上限后的工作恢复、结构化交接与可追溯的原始证据检索。'
  },
  demos: [continuation],
  references: [{ ...continuationComment, type: 'issue', number: 36584, scope: 'comment' }]
}];

// Edge endpoints are interchangeable. Topic membership is recorded above.
export const topicRelationships = [{
  source: 'human-guided-conversation-management',
  target: 'long-running-conversation-continuity',
  description: {
    en: 'Shared principles of context management, persistent task state, and traceable evidence.',
    zh: '共享上下文管理、持久化任务状态与可追溯证据等设计思想。'
  }
}];

export function demosForTopic(topic) {
  return topic.groups?.flatMap(group => group.demos) ?? topic.demos;
}

export function findDemo(id) {
  for (const topic of topics) {
    const demo = demosForTopic(topic).find(item => item.id === id);
    if (demo) return { topic, demo };
  }
}

export function validateCatalog(catalogTopics = topics, relationships = topicRelationships) {
  const ids = new Set(['topic-map', 'demos', 'topics', 'show-all-topics', 'site-header', 'lang']);
  const topicIds = new Set();
  const demoIds = new Set();
  const paths = new Set();
  const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  for (const topic of catalogTopics) {
    const anchors = [topic.id, `${topic.id}-title`, `${topic.id}-references`];
    if (typeof topic.id !== 'string' || !slug.test(topic.id) || anchors.some(anchor => ids.has(anchor))) {
      throw new Error(`Invalid or duplicate topic ID: ${topic.id}`);
    }
    anchors.forEach(anchor => ids.add(anchor));
    topicIds.add(topic.id);
    for (const demo of demosForTopic(topic)) {
      if (typeof demo.id !== 'string' || !slug.test(demo.id) || demoIds.has(demo.id)) {
        throw new Error(`Invalid or duplicate demo ID: ${demo.id}`);
      }
      if (!/^demos\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(demo.path) || paths.has(demo.path)) {
        throw new Error(`Invalid or duplicate demo path: ${demo.path}`);
      }
      demoIds.add(demo.id);
      paths.add(demo.path);
    }
  }

  const edges = new Set();
  for (const { source, target, description } of relationships) {
    if (!topicIds.has(source) || !topicIds.has(target) || source === target) {
      throw new Error(`Invalid topic relationship: ${source} / ${target}`);
    }
    const edge = [source, target].sort().join('/');
    if (edges.has(edge)) throw new Error(`Duplicate topic relationship: ${edge}`);
    if (!description?.en?.trim() || !description?.zh?.trim()) {
      throw new Error(`Missing bilingual relationship description: ${edge}`);
    }
    edges.add(edge);
  }
}
