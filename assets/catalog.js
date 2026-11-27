const demo = (id, slug, icon, title, description, reference) => ({ id, path: 'demos/' + slug + '/', icon, title, description, reference });

export const topics = [{
  id: 'human-guided-conversation-management',
  title: { en: 'Human-guided Conversation Management', zh: '人工引导式对话管理' },
  description: {
    en: 'Explore how people can guide conversation context, track work, and follow side topics.',
    zh: '体验如何由人来引导对话上下文、跟踪任务和探索支线。'
  },
  demos: [
    demo('steering', 'context-steering', 'steering',
      { en: 'Dynamic Context Steering', zh: '动态上下文引导' },
      { en: 'Reorder research priorities and preserve the original conversation.', zh: '调整研究重点的推进顺序，保留原始对话。' }),
    demo('relationships', 'conversation-relationships', 'relationships',
      { en: 'Conversation Relationships', zh: '对话关系' },
      { en: 'Annotate messages, connect topics, and test a research path.', zh: '标记消息、关联主题，并检验研究顺序是否构成路径。' }),
    demo('tasks', 'task-plan', 'tasks',
      { en: 'Persistent Task Plan', zh: '持久化任务计划' },
      { en: 'Track tasks and review simulated AI status suggestions against source messages.', zh: '跟踪任务，并对照来源消息审核模拟 AI 状态建议。' }),
    demo('branch', 'conversation-branching', 'branch',
      { en: 'Conversation Branching', zh: '对话分支' },
      { en: 'Decide how to handle a topic shift and bring useful findings back.', zh: '决定如何处理话题偏移，并把有用的发现带回主线。' },
      { url: 'https://github.com/openai/codex/issues/50606', label: { en: 'Related community proposal · Issue #50606', zh: '相关社区提案 · Issue #50606' } }),
    demo('integrated', 'conversation', 'integrated',
      { en: 'Integrated Workspace', zh: '综合工作台' },
      { en: 'Switch between conversation, research context, tasks, and side exploration.', zh: '在对话、研究上下文、任务和支线探索之间切换。' })
  ],
  references: [
    { type: 'discussion', number: 64264, scope: 'project', url: 'https://github.com/openai/codex/discussions/64264' },
    { type: 'issue', number: 64255, scope: 'contribution', url: 'https://github.com/openai/codex/issues/64255' }
  ]
}];

export function findDemo(id) {
  for (const topic of topics) {
    const demo = topic.demos.find(item => item.id === id);
    if (demo) return { topic, demo };
  }
}
