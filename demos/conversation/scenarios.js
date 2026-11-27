const labels = (en, zh) => ({ en, zh });
const message = (id, time, role, topic, en, zh) => ({ id, time, role, topic, text: labels(en, zh) });
const relation = (from, to, strength, en, zh) => ({
  id: from + to, from, to, strength, note: labels(en, zh)
});

export const scenarios = {
  weather: {
    name: labels('Weather & clothing', '天气与穿衣'),
    goal: labels('Choose what to wear for a morning outing.', '为早晨外出选择合适的衣物。'),
    fixture: labels('Fictional weather data', '虚构天气数据'),
    topics: {
      A: labels('Forecast', '天气预报'),
      B: labels('Temperature change', '气温变化'),
      C: labels('Clothing choice', '穿衣选择'),
      D: labels('Weather principles', '气象原理')
    },
    messages: [
      message('m1', '08:30', 'human', 'A', 'I’m leaving at 8 a.m. tomorrow. What does the forecast look like?', '我明早八点出门，示例预报是什么样的？'),
      message('m2', '08:31', 'assistant', 'A', 'In this fictional forecast, it’s cloudy with a light breeze. The morning starts at 9°C.', '在这份虚构预报里，早晨多云，有微风，起初气温为 9°C。'),
      message('m3', '08:32', 'human', 'B', 'How much might it warm up by lunchtime?', '到午饭时间可能会升温多少？'),
      message('m4', '08:33', 'assistant', 'B', 'In the example, it reaches 16°C at noon, a 7°C rise from the morning.', '示例中，中午升到 16°C，比早晨高 7°C。'),
      message('m5', '08:34', 'human', 'C', 'What would work for both the cool morning and the warmer lunch break?', '怎么穿才能兼顾偏冷的早晨和较暖的午休时间？'),
      message('m6', '08:35', 'assistant', 'C', 'Try a long-sleeve shirt with a light jacket you can take off around noon.', '可以穿长袖衫，外搭一件中午方便脱下的薄外套。'),
      message('m7', '08:36', 'human', 'D', 'Why does it sometimes feel colder when the wind picks up?', '为什么风大起来时，有时会感觉更冷？')
    ],
    focus: ['A', 'B', 'C'],
    relations: [
      relation('A', 'B', 'high', 'Compare the morning and midday forecast values.', '比较预报中的早晨和中午气温。'),
      relation('A', 'C', 'medium', 'Use the forecast as one input for clothing.', '将预报作为穿衣的一项参考。'),
      relation('B', 'C', 'high', 'Discuss layers in light of the temperature change.', '结合气温变化讨论叠穿。'),
      relation('C', 'D', 'low', 'Explore how wind affects comfort outdoors.', '探索风如何影响户外体感。')
    ],
    tasks: [
      { id: 't1', title: labels('Review the example forecast', '查看示例预报'), status: 'completed', evidence: 'm2' },
      { id: 't2', title: labels('Compare morning and midday temperatures', '比较早晨和中午气温'), status: 'inProgress', evidence: 'm4' },
      { id: 't3', title: labels('Decide which layers to wear', '决定如何叠穿'), status: 'pending', evidence: 'm6' }
    ],
    shift: {
      source: 'm7',
      title: labels('Why wind feels cold', '为什么风吹起来会更冷'),
      reason: labels('The question shifts from choosing clothes to how the body loses heat.', '问题从穿衣选择转向人体如何散热。'),
      findings: [
        labels('Wind can remove the thin layer of warmer air next to skin.', '风会带走贴近皮肤的一薄层较暖空气。'),
        labels('A wind-resistant outer layer can help on a breezy morning.', '早晨有风时，防风外层可以帮助保暖。')
      ]
    }
  },
  software: {
    name: labels('Startup regression', '软件启动回归'),
    goal: labels('Narrow down a reported startup slowdown and identify what needs verification.', '缩小所报告的启动变慢问题的调查范围，并确定待核实事项。'),
    fixture: labels('Illustrative test data', '示意性测试数据'),
    topics: {
      A: labels('Startup regression', '启动回归'),
      B: labels('Log review', '日志调查'),
      C: labels('Timing anomaly', '耗时异常'),
      D: labels('Metrics exploration', '指标支线研究')
    },
    messages: [
      message('m1', '10:00', 'human', 'A', 'The sample report shows startup moving from two seconds to five. Can we reproduce that difference?', '示例报告显示启动耗时从两秒变成五秒。我们能复现这个差异吗？'),
      message('m2', '10:02', 'assistant', 'A', 'The fixture shows one slower run. Repeat both runs under the same conditions before drawing a conclusion.', '示例记录中有一次运行较慢。先在相同条件下重复两组运行，再得出结论。'),
      message('m3', '10:05', 'human', 'B', 'Compare the phase markers in the two sample logs. Where does the gap first appear?', '对比两份示例日志的阶段标记，差距最早出现在哪里？'),
      message('m4', '10:06', 'assistant', 'B', 'The first visible gap falls between the initialization and ready markers in this sample.', '在这份示例中，最早可见的时间差出现在初始化和就绪标记之间。'),
      message('m5', '10:08', 'human', 'C', 'One run lacks a marker. Could the measurement itself account for part of the gap?', '有一次运行缺少一个标记。测量本身是否可能解释部分差距？'),
      message('m6', '10:09', 'assistant', 'C', 'That is a hypothesis. Capture matching phase markers before attributing the slowdown to any component.', '这是一个假设。先采集一致的阶段标记，再判断是否能将变慢归因于某个组件。'),
      message('m7', '10:12', 'human', 'D', 'Could we explore a chart that flags unusually slow startup runs over time?', '能否研究一种图表，用来标出一段时间内启动异常慢的运行？')
    ],
    focus: ['A', 'B', 'C'],
    relations: [
      relation('A', 'B', 'high', 'Use phase markers to investigate the reported slowdown.', '通过阶段标记调查所报告的启动变慢。'),
      relation('A', 'C', 'medium', 'Check whether the measurement may explain the report.', '检查测量方式能否解释报告中的现象。'),
      relation('B', 'C', 'high', 'Compare whether the phase markers are complete.', '对比阶段标记是否完整。'),
      relation('C', 'D', 'low', 'Explore how to chart anomalies after reviewing the measurements.', '在检查测量后，探索如何在图表上展示异常。')
    ],
    tasks: [
      { id: 't1', title: labels('Read the sample regression report', '阅读示例回归报告'), status: 'completed', evidence: 'm2' },
      { id: 't2', title: labels('Compare phase markers', '对比阶段标记'), status: 'awaiting', evidence: 'm4' },
      { id: 't3', title: labels('Repeat runs with matching markers', '用一致的阶段标记重复测试'), status: 'blocked', evidence: 'm6', detail: labels('Waiting for a fixture with all phase markers.', '等待包含所有阶段标记的示例数据。') }
    ],
    shift: {
      source: 'm7',
      title: labels('Chart startup measurements', '绘制启动测量图表'),
      reason: labels('Designing a trend chart is a separate investigation from verifying this slowdown.', '设计趋势图与核实这次启动变慢是两个不同的调查方向。'),
      findings: [
        labels('Show the measurement conditions next to each sample.', '在每个样本旁展示测量条件。'),
        labels('Flag runs with missing phase markers for review.', '标记缺少阶段标记的运行，以便复查。')
      ]
    }
  }
};
