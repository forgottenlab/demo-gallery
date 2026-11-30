export const topic = { en: 'Startup regression', zh: '启动回归排查' };

export const modes = {
  reference: {
    title: { en: 'Original conversation reference', zh: '原始对话引用' },
    description: { en: 'Link to the predecessor by ID.', zh: '通过标识关联前序会话。' }
  },
  summary: {
    title: { en: 'Structured summary', zh: '结构化摘要' },
    description: { en: 'Carry reviewed context into the next chat.', zh: '把已审核的上下文带到新会话。' }
  },
  indexed: {
    title: { en: 'Structured summary + source index', zh: '结构化摘要 + 来源索引' },
    description: { en: 'Carry context and look up specific original messages.', zh: '延续上下文，并按需查阅指定原文。' }
  }
};

export const messages = {
  scope: {
    conversation: 'conv-01', id: 'msg-001', role: 'user',
    title: { en: 'Investigation scope', zh: '排查范围' },
    text: {
      en: 'Please reproduce the startup slowdown in the sample app. Keep the investigation local.',
      zh: '请复现示例应用启动变慢的问题。排查仅限本地。'
    }
  },
  reproduction: {
    conversation: 'conv-01', id: 'msg-016', role: 'assistant',
    title: { en: 'Reproduction result', zh: '复现结果' },
    text: {
      en: 'The sample reproduces the slowdown on cold starts. I recorded a baseline for comparison.',
      zh: '示例应用在冷启动时可复现变慢。我记录了用于比较的基线。'
    }
  },
  authorization: {
    conversation: 'conv-01', id: 'msg-024', role: 'user',
    title: { en: 'Git authorization', zh: 'Git 授权' },
    text: {
      en: 'You may commit the local changes, but do not push yet.',
      zh: '你可以提交本地更改，但先不要推送。'
    }
  },
  timing: {
    conversation: 'conv-02', id: 'msg-005', role: 'assistant',
    title: { en: 'Timing comparison', zh: '耗时对比' },
    text: {
      en: 'The first comparison places most of the delay in the cache warm-up.',
      zh: '首次对比显示，主要延迟出现在缓存预热阶段。'
    }
  },
  followup: {
    conversation: 'conv-03', id: 'msg-003', role: 'user',
    title: { en: 'Follow-up scope', zh: '后续检查范围' },
    text: {
      en: 'Test a smaller warm-up batch against the original baseline.',
      zh: '用更小的预热批次与原始基线做对比。'
    }
  }
};

export const fields = {
  objective: {
    label: { en: 'Current objective', zh: '当前目标' },
    text: { en: 'Find the cause of the sample app’s startup slowdown.', zh: '找出示例应用启动变慢的原因。' }
  },
  decision: {
    label: { en: 'Confirmed decisions', zh: '已确认决定' },
    text: { en: 'Git commit approved.', zh: '已批准 Git 提交。' }, source: 'authorization'
  },
  constraints: {
    label: { en: 'Constraints', zh: '约束' },
    text: { en: 'Keep the investigation local.', zh: '排查仅限本地。' }, source: 'scope'
  },
  completed: {
    label: { en: 'Completed work', zh: '已完成工作' },
    text: { en: 'Reproduced the issue and recorded a baseline.', zh: '已复现问题并记录基线。' }, source: 'reproduction'
  },
  pending: {
    label: { en: 'Pending work', zh: '待完成工作' },
    text: { en: 'Compare startup timing with and without cache warm-up.', zh: '比较有无缓存预热时的启动耗时。' }
  },
  questions: {
    label: { en: 'Unresolved questions', zh: '未解决的问题' },
    text: { en: 'Is cache warm-up responsible for most of the delay?', zh: '主要延迟是否来自缓存预热？' }
  },
  next: {
    label: { en: 'Next step', zh: '下一步' },
    text: { en: 'Run the comparison in the local test environment.', zh: '在本地测试环境中做对比。' }
  }
};

export const conversations = {
  I: { id: 'conv-01', source: 'scope', detail: { en: 'Reproduced the slowdown and recorded a cold-start baseline.', zh: '复现启动变慢，并记录冷启动基线。' } },
  II: { id: 'conv-02', source: 'timing', detail: { en: 'Continues the investigation with a timing comparison.', zh: '通过耗时对比继续排查。' } },
  III: { id: 'conv-03', source: 'followup', detail: { en: 'Carries the comparison into a follow-up experiment.', zh: '在后续实验中延续耗时对比。' } }
};
