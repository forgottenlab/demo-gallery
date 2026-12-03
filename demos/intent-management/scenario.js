export const pair = (en, zh) => ({ en, zh });

export const authorization = pair(
  'Inspect fictional fixtures, plan local verification, and draft notes or a chart specification. No real runs, code changes, uploads, or deployments are authorized.',
  '可以查看虚构样本、拟定本地核验计划、起草说明或图表规格。未授权真实运行、代码修改、上传或部署。'
);

export const intents = {
  investigate: {
    goal: pair('Verify the reported startup slowdown.', '核验报告中的启动变慢。'),
    scope: pair('Compare the two sample runs and plan a repeat under matching conditions.', '对比两份示例运行记录，拟定同等条件下的复测计划。'),
    excluded: pair('Monitoring chart design and component-level fixes.', '监控图表设计和组件级修复。'),
    constraints: pair('Match phase markers and run conditions before attributing the difference.', '归因前需对齐阶段标记与运行条件。'),
    acceptance: pair('Document the observed gap, distinguish hypotheses from evidence, and list checks needed to reproduce it.', '记录观测到的差距，区分假设与证据，并列出复现所需的核验项。')
  },
  chart: {
    goal: pair('Draft a monitoring chart specification for startup timings.', '起草启动耗时监控图表的规格。'),
    scope: pair('Specify labels for run conditions, incomplete samples, and timing trends using the same fixtures.', '使用同一批示例，定义运行条件、不完整样本及耗时趋势的标注。'),
    excluded: pair('Root-cause verification, chart implementation, and live monitoring.', '根因核验、图表实现和上线监控。'),
    constraints: pair('Use fictional samples and display measurement gaps explicitly.', '使用虚构样本，明确显示测量缺口。'),
    acceptance: pair('Provide a chart sketch and rules for flagging incomplete samples without inferring a root cause.', '给出图表草案与不完整样本的标注规则，避免据此推断根因。')
  },
  measurement: {
    goal: pair('Determine whether the reported gap occurs before measurement starts.', '判断所报告的耗时差距是否发生在测量开始之前。'),
    scope: pair('Compare the matched fixtures and record where the delay sits relative to the start of measurement.', '对比匹配样本，记录延迟相对于测量起点的位置。'),
    excluded: pair('Monitoring chart design, component-level fixes, and live runs.', '监控图表设计、组件级修复和真实运行。'),
    constraints: pair('Do not treat the failed initialization attribution as an established cause.', '不要把已经不成立的初始化归因当作已确立的原因。'),
    acceptance: pair('State whether the matched sample places the delay before measurement, and list what is still unverified.', '说明匹配样本中的延迟是否位于测量开始之前，并列出仍未验证的部分。')
  }
};

export const separateInvestigation = {
  id: 'premeasure',
  name: pair('Separate investigation: delay before measurement', '独立调查：测量开始前的延迟'),
  body: pair(
    'The matched sample places the delay before measurement starts. The investigation stays beside the approved intent and does not replace it.',
    '匹配样本显示延迟发生在测量开始之前。这项调查与已批准意图并列，并不替换它。'
  )
};

export const history = [
  ['10:00', 'user', pair('The report says startup went from two seconds to five. Can we reproduce it?', '报告称启动从两秒变成五秒。我们能复现吗？')],
  ['10:02', 'assistant', pair('Only one sample was slower. Compare runs under matching conditions first.', '只有一个样本更慢。先对比条件一致的运行。')],
  ['10:05', 'user', pair('Review the phase markers and note where the gap first appears.', '检查阶段标记，记录差距最早出现的位置。')],
  ['10:09', 'assistant', pair('The apparent gap is near initialization. The component attribution is a hypothesis.', '表面上的差距出现在初始化附近。组件归因仍只是假设。')],
  ['10:12', 'user', pair('Could a chart help flag unusually slow runs as a separate investigation?', '能否另行研究用图表标记异常慢的运行？')]
];

const finding = (name, body, type, credibility, source, impact = {}) => ({ name, body, type, credibility, source, impact });

export const findings = {
  report: finding(pair('Startup regression report', '启动回归报告'),
    pair('The sample report gives a two-second baseline and a five-second run.', '示例报告记录了两秒基线和一次五秒运行。'),
    'reference', 'reported', pair('Conversation · 10:00', '对话 · 10:00')),
  hypothesis: finding(pair('Initialization explains the gap', '初始化造成了耗时差距'),
    pair('The gap appears near initialization in one trace. That observation does not establish component-level causation.', '一条记录显示差距出现在初始化附近，这无法判定由该组件造成。'),
    'hypothesis', 'unverified', pair('Conversation · 10:09', '对话 · 10:09')),
  clarify: finding(pair('Clarify the unit', '澄清耗时单位'),
    pair('The report and both traces use seconds. The intended deliverable stays the same.', '报告和两份记录均使用秒，预期交付保持一致。'),
    'finding', 'verified', pair('Fixture · timing column header', '样本 · 耗时列标题')),
  sample: finding(pair('Run conditions are worth saving', '运行条件值得保存'),
    pair('The fixtures include run conditions that can help interpret future comparisons.', '示例附带运行条件，可用于解释后续对比。'),
    'finding', 'verified', pair('Fixture · run conditions', '样本 · 运行条件')),
  marker: finding(pair('A sample lacks a phase marker', '一份样本缺少阶段标记'),
    pair('The slower sample omits the ready marker. The phase comparison is incomplete, and an equivalent repeat needs matching markers.', '较慢样本省略了就绪标记。阶段对比有缺口，等价复测需要一致的标记。'),
    'evidence', 'verified', pair('Fixture · slow startup trace', '样本 · 较慢启动记录'),
    { timing: 'review', repeat: 'blocked' }),
  counter: finding(pair('Matched runs contradict the attribution', '匹配运行与原归因矛盾'),
    pair('In the matched sample, initialization is unchanged and the delay appears before measurement starts. The initialization attribution does not hold for this sample.', '在匹配样本中，初始化耗时没有变化，延迟发生在测量开始前。原初始化归因在这一样本中不成立。'),
    'evidence', 'contradictory', pair('Fixture · matched startup traces', '样本 · 匹配启动记录'),
    { attribution: 'review', timing: 'review' }),
  trend: finding(pair('A monitoring chart may be useful', '监控图表可能有用'),
    pair('A chart could flag unusually slow runs. Exploring the chart can proceed separately from verifying this reported slowdown.', '图表可能有助于标记异常慢的运行。可独立探索图表，同时继续核验此次报告。'),
    'finding', 'unverified', pair('Conversation · 10:12', '对话 · 10:12')),
  scope: finding(pair('Consider a different deliverable', '考虑改变最终交付'),
    pair('A handoff request suggests a chart specification instead of a regression verification report. This would change the goal and acceptance criteria.', '交接建议提出以图表规格替代回归核验报告，这会改变目标与验收标准。'),
    'finding', 'reported', pair('Fixture · simulated handoff request', '样本 · 模拟交接请求'),
    { repeat: 'review', attribution: 'review' }),
  authorization: finding(pair('Approval for local fixture review', '只批准本地样本研读'),
    authorization, 'decision', 'confirmed', pair('Scenario · standing user authorization', '场景 · 用户授权'))
};

export const topics = { AB: 'report', AC: 'marker', BC: 'hypothesis', CD: 'trend' };

export const tasks = {
  inventory: { label: pair('Read the sample report', '阅读示例报告'), progress: 'completed', evidence: 'report' },
  timing: { label: pair('Compare phase timings', '比较阶段耗时'), progress: 'completed', evidence: 'marker' },
  repeat: { label: pair('Plan an equivalent repeat', '拟定等价复测'), progress: 'planned', evidence: 'marker' },
  attribution: { label: pair('Check the initialization attribution', '核验初始化归因'), progress: 'planned', evidence: 'hypothesis' },
  notes: { label: pair('Record fixture limitations', '记录示例局限'), progress: 'planned', evidence: 'sample' }
};

export const branchFindings = {
  conditions: finding(pair('Show run conditions beside each sample', '在各样本旁显示运行条件'),
    pair('The chart sketch proposes labeling warm and cold runs. Its usability has not been tested.', '图表草案建议标记热启动和冷启动，尚未验证易用性。'),
    'finding', 'unverified', pair('Monitoring chart branch · sketch', '监控图表支线 · 草案')),
  incomplete: finding(pair('Flag incomplete samples', '标出不完整样本'),
    pair('The sample with no ready marker can be identified without dropping it from the chart.', '可以标出缺少就绪标记的样本，同时将其保留在图表中。'),
    'evidence', 'verified', pair('Monitoring chart branch · sample review', '监控图表支线 · 样本核对'))
};

export const recommendations = {
  sample: { explore: 'continue', balanced: 'defer', execute: 'defer' },
  marker: { explore: 'continue', balanced: 'reassess', execute: 'reassess' },
  counter: { explore: 'reassess', balanced: 'reassess', execute: 'reassess' },
  trend: { explore: 'branch', balanced: 'branch', execute: 'defer' },
  scope: { explore: 'review', balanced: 'review', execute: 'review' }
};

export const revisionReasons = {
  investigate: pair('Return the deliverable to verification of the reported regression.', '将交付目标改回核验所报告的回归。'),
  chart: pair('Change the deliverable to a chart specification for the handoff.', '将交付目标改为用于交接的图表规格。'),
  measurement: pair('Retarget the work to the pre-measurement delay shown by the matched sample.', '把工作改到匹配样本所显示的测量开始前延迟。')
};

export const revisionImpact = { timing: 'review', repeat: 'review', attribution: 'review' };
