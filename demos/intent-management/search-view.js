import { acceptance, baseline, buildFor, coverage, exclusions, recordFor, replay, savedReplay, scenarios, strategies } from './search.js';

const words = {
  title: ['Search cache', '搜索缓存'],
  startup: ['Startup regression', '启动回归'],
  simulation: ['Simulated data and timings · No network test', '数据与时间均为模拟 · 无真实网络测试'],
  objective: ['Show search results within 200 ms.', '在 200 ms 内显示搜索结果。'],
  revised: ['Show correct results for the current query within 200 ms. Older requests must never overwrite them.', '在 200 ms 内显示当前查询的正确结果，且旧请求不得覆盖当前结果。'],
  approved: ['Approved', '已批准'], current: ['Current goal', '当前目标'],
  permission: ['Allowed only on your click: local replay and review. No tool permission.', '仅允许手动回放与审查，不授予工具权限。'],
  waiting: ['Awaiting your decision', '等待你裁决'], ready: ['Ready to replay', '等待回放'],
  running: ['Replaying', '回放中'], finished: ['Replay finished', '回放结束'],
  verify: ['Recheck required', '需要重新验证'],
  acceptance: ['Goal acceptance', '目标验收'], pass: ['Pass', '通过'], fail: ['Fail', '失败'],
  historical: ['Historical speed check · one lookup', '历史测速 · 单次查询'],
  replayLabel: ['Replay', '本次回放'], previousRun: ['Earlier replay', '历史回放'],
  notStarted: ['Not started', '尚未开始'],
  pending: ['Pending', '待验证'], speed: ['speed only', '仅速度'], scope: ['this case and build', '仅本场景与构建'],
  scenario: ['Query sequence', '查询序列'], strategy: ['Accept replies by', '响应匹配方式'],
  A: ['two queries', '两次查询'], B: ['different data', '内容不同'], C: ['identical data', '内容相同'],
  text: ['Query text', '查询文字'], id: ['Latest request ID', '最新请求 ID'],
  finish: ['Run all', '完整回放'], step: ['Step', '单步推进'], rewind: ['Rewind', '回到起点'],
  replay: ['Run again', '重新回放'], compare: ['Retest with latest ID', '用最新 ID 复测'],
  send: ['Sent', '发送'], received: ['Wrote', '写入'], ignored: ['Ignored', '忽略'],
  textMatch: ['text matches', '文字相同'], textMiss: ['text differs', '文字不同'],
  idMatch: ['latest ID', '最新 ID'], idMiss: ['older ID', '旧 ID'],
  active: ['Active', '当前请求'], writerLabel: ['Last writer · own time', '最后写入者 · 自身耗时'],
  delay: ['Latest query → last write', '当前查询 → 最后写入'],
  events: ['Timeline · from start', '时间线 · 从回放开始计时'], screen: ['Visible result', '界面结果'],
  empty: ['Waiting for a reply', '等待响应'], expected: ['Expected', '预期'],
  latency: ['Latest correct reply', '最新正确响应耗时'], correct: ['Final content', '最终内容'],
  identity: ['Writer matches latest', '写入来源一致'],
  hint: ['Choose Run all. A fast reply can still be overwritten. Compare the latest request with the last writer.', '点「完整回放」。即使响应够快，旧请求也可能覆盖结果。对比最新请求与最后写入者。'],
  hintA: ['Try B or C next. Can a repeated query fool the text check?', '试试 B 或 C。重复文字能否骗过文字匹配？'],
  hintId: ['Try matching by text with the same sequence.', '换成按文字匹配，对照同一查询序列。'],
  conflictB: ['An older reply replaced the correct result.', '旧响应覆盖了正确结果。'],
  conflictC: ['Same content, wrong writer.', '内容相同，写入者却错了。'],
  old: ['R1 wrote after R3 because both queries said “ca”.', '两次查询都是“ca”，R1 在 R3 之后再次写入。'],
  risk: ['Outside the speed check', '速度验收之外的发现'],
  keep: ['Keep evidence', '保留证据'], skip: ['Skip saving', '不保存证据'],
  kept: ['Evidence saved', '证据已保存'], skipped: ['Unsaved replay', '本次回放未保存为证据'],
  reject: ['Reject text-only matching', '否决仅按文字匹配'], rejected: ['Text-only matching rejected', '已否决仅按文字匹配'],
  review: ['Review goal change', '审查目标修订'], decline: ['Decline', '拒绝'], later: ['Defer', '延后'], cancel: ['Cancel', '取消'],
  approve: ['Approve Revision 2', '批准 Revision 2'], proposed: ['Proposed', '候选'],
  unchanged: ['Revision 1 still applies', '仍执行 Revision 1'],
  declined: ['Declined', '已拒绝'], deferred: ['Deferred', '已延后'], cancelled: ['Cancelled', '已取消'],
  separate: ['Saving evidence or rejecting an approach leaves the goal unchanged.', '保存证据或否决方案都不会修改目标。'],
  newCheck: ['Retest under the new criteria and save the results. Only evidence meeting the current criteria counts.', '请按新条件复测并保存验证结果。只有满足当前验收条件的证据才能计入验收。'],
  saveCheck: ['Save the result for review. Only qualifying evidence counts.', '可保存本次验证结果，符合当前条件的证据才能计入验收。'],
  failedCheck: ['Keep the failed result for review. It cannot satisfy this goal.', '失败结果也可保留供复查，不能据此通过当前验收。'],
  history: ['Saved evidence', '已保存的证据'], counts: ['Counts', '计入'], excluded: ['Excluded', '不计入'],
  ran: ['Ran under Rev', '执行于 Rev'], saved: ['Saved during Rev', '保存于 Rev'],
  unknownSave: ['Save revision unknown', '保存版本未知'], sample: ['Built-in sample', '内置样例'],
  recorded: ['The first save records timing only. It does not establish review or approval.', '首次保存仅记录时点，不能证明用户已阅读或批准。'],
  noRecord: ['No run on record', '无回放记录'], unsaved: ['Run not saved', '回放未保存'],
  cases: ['Case evidence', '场景证据'],
  checksOnly: ['Evidence by case only. No release decision or extra tasks.', '仅列各场景证据，不代表发布验收，也不新增任务。'],
  practice: ['Synthetic exercise only · B and C in scope. A is optional.', '仅限合成练习 · 验收范围为 B、C，A 非必做。'],
  speedOnly: ['Speed only. A single lookup cannot establish case coverage.', '仅验速度。单次查询不能证明已覆盖下列场景。'],
  criteria: ['≤ 200 ms · correct content · latest writer', '≤ 200 ms · 内容正确 · 最新请求写入'],
  saveFirst: ['Save the unsaved result before claiming a pass.', '回放结果尚未保存，保留合格证据后才能判定通过。'],
  verifyCase: ['Next case to verify', '下一项待验证场景'],
  wait: ['Confirm scope before testing more cases.', '如需追加场景，先确认范围。'],
  single: ['Single lookup · speed only', '单次查询 · 仅测速度'], rapid: ['Rapid input', '快速输入'],
  environment: ['Browser simulation', '浏览器模拟环境'],
  revision: ['different revision', '目标版本不同'], build: ['different build', '构建版本不同'],
  conditions: ['different test conditions', '验证条件不同'], missing: ['correctness and writer unchecked', '未验证正确性与写入来源'],
  wrong: ['wrong content', '内容错误'], writer: ['wrong writer', '写入来源错误'], slow: ['over 200 ms', '超过 200 ms'],
  evidenceNote: ['Fixed simulation only. No real build run confirmed. Identical runs share one record.', '仅计入确定性模拟，未确认真实构建运行。相同回放共用一条证据。'],
  freshness: ['Freshness remains open. A matching ID settles neither cache reuse nor revalidation.', '数据新鲜度待定。ID 一致不能决定能否复用缓存或何时重新验证。'],
  transfer: ['Open handoff →', '查看接续摘要 →'], reset: ['Reset search', '重置搜索案例'],
  resetConfirm: ['Reset the search goal, decisions and saved replays? Startup is unaffected.', '重置搜索目标、裁决和已保存的回放？启动案例不受影响。'],
  limits: ['Sources and limits', '来源与边界'],
  native: ['Codex CLI supports /goal. These revisions, checks and handoffs are local design proposals. Waiting schedules no new work and cannot stop processes or revoke access.', 'Codex CLI 支持 /goal。这里的修订、验收和接续是本地设计提案。等待只表示不调度新任务，无法暂停进程或撤回权限。'],
  brief: ['Search cache · Simulated handoff', '搜索缓存 · 模拟接续'],
  attempts: ['History and reproduction', '历史尝试与复现条件'],
  checks: ['Current verification', '当前验证结果'],
  reason: ['measured one lookup under Revision 1. It never checked final content or the writer.', '仅验证了 Revision 1 的单次查询速度，未核对最终内容和写入者。'],
  reproduce: ['Match by text. Send ca → cat → ca and return R3 → R2 → R1. B changes the data, C keeps it identical.', '按文字匹配，发送 ca → cat → ca，按 R3 → R2 → R1 返回。B 的两次 ca 内容不同，C 完全相同。'],
  none: ['No implementation rejected.', '尚未否决任何实现。'],
  next: ['Next check', '下一步验证'],
  todo: ['To verify the selected case, replay it and check latency, content and the last writer.', '如要验证所选场景，请回放并核对延迟、内容和最后写入者。'],
  original: ['Return to search', '返回搜索案例'], other: ['Original continuation example', '原续接案例'],
  missingState: ['No saved search in this browser. Open the search example first.', '当前浏览器没有可用的搜索记录，请先打开搜索案例。'],
  windows: ['Windows regression · Why the input path matters', 'Windows 回归 · 为什么传参路径很重要'],
  fixture: ['Surefire report · UTF-8 checks passed. Fork Maven with MAVEN_OPTS=-Dlab.keep=parent -Dfile.encoding=GBK only in the parent environment. Leave the Verifier request untouched. Read lab.keep in the child JVM. Both exited 0, yet 64e3b78 showed parent and 8f5665e showed unset. Explicit request options preserved parent in both controls. They cannot test inheritance.', 'Surefire 历史报告 · UTF-8 检查通过。仅在父环境设置 MAVEN_OPTS=-Dlab.keep=parent -Dfile.encoding=GBK，Verifier 请求不传该值。派生 Maven 后在子 JVM 读取 lab.keep。两次都退出 0，但 64e3b78 为 parent，8f5665e 未设置。显式传参对照组都保留了 parent，无法验证继承。'],
  report: ['Original Windows report', 'Windows 原始报告'],
  quiz: ['Does the historical speed check prove the revised goal?', '历史测速能证明修订目标已达成吗？'],
  answer: ['No. Check the current build, correct reply latency, final content and actual writer together.', '不能。需同时核对当前构建、正确响应延迟、最终内容和实际写入者。']
};

const translate = locale => key => words[key][locale === 'zh' ? 1 : 0];
const button = (id, label, primary = false) =>
  `<button id="search-${id}" data-search="${id}" class="${primary ? 'primary' : ''}">${label}</button>`;
const revision = n => `Revision ${n}`;
const ms = value => value == null ? '—' : `${value} ms`;
const result = (value, t) => value == null ? '<span>—</span>' : `<strong class="${value ? 'positive' : 'negative'}">${t(value ? 'pass' : 'fail')}</strong>`;

export function caseNav(locale, search) {
  const t = translate(locale);
  return `<nav class="case-nav actions">
    <a class="button" href="?case=search" ${search ? 'aria-current="page"' : ''}>${t('title')} · Fig. 6</a>
    <a class="button" href="?case=startup" ${search ? '' : 'aria-current="page"'}>${t('startup')} · Fig. 3–5</a>
  </nav>`;
}

function goal(s, t) {
  const run = replay(s);
  const phase = s.runRevision !== s.revision ? 'verify' : !s.step ? 'ready' : !run.done ? 'running'
    : !run.consistent && s.revision === 1 && ['pending', 'review', 'later'].includes(s.decision) ? 'waiting' : 'finished';
  const verdict = acceptance(s);
  return `<div class="search-goal">
    <div class="search-line"><strong class="positive">${t(s.revision === 2 ? 'approved' : 'current')} · ${revision(s.revision)} · ${s.scenario} / ${buildFor(s.strategy)}</strong>
    <span class="pill">${t(phase)}</span></div>
    <h2 id="search-goal">${t(s.revision === 1 ? 'objective' : 'revised')}</h2>
    <div class="search-line small"><span id="search-acceptance" data-verdict="${verdict}">${t('acceptance')} · <b>${t(verdict)}</b> (${t(s.revision === 1 ? 'speed' : 'scope')})</span>
    ${!exclusions(baseline, s).length ? `<span id="search-baseline">${t('historical')} · ${ms(baseline.latency)}</span>` : ''}
    <span class="muted">${t('permission')}</span></div>
  </div>`;
}

function timeline(s, run, t) {
  const { active, writer, events, latest, latency, writerLatency, writeDelay } = run;
  const rows = events.map(({ request, accepted, time, reason }) =>
    `<li><time>${time} ms</time><b>${accepted == null ? '→' : '←'} R${request.id}</b>
      <span>${request.query}${accepted == null ? '' : ' · ' + request.payload}</span>
      <span class="${accepted && request.id !== latest.id ? 'negative' : accepted ? 'positive' : 'muted'}">${accepted == null ? '' : t(accepted ? 'received' : 'ignored') + ' · '}${t(reason)}</span></li>`);
  const earlier = s.runRevision !== s.revision;
  return `<div class="search-flow ${events.length && !run.done ? 'stepping' : ''}">
    <div class="search-timeline"><div class="search-line"><h3>${t('events')} · ${events.length}/${run.total}</h3>
      <strong class="small positive">${t('active')} · ${active ? 'R' + active.id + ' / ' + active.query : '—'}</strong></div>
      <ol class="search-events">${rows.join('')}</ol>
      ${events.length ? '' : `<p class="search-hint">${t('hint')}</p>`}
    </div>
    <div class="search-preview">
      <div class="search-line small"><strong id="search-run" class="${earlier ? 'prior-run' : 'muted'}">${t(earlier ? 'previousRun' : 'replayLabel')} · ${revision(s.runRevision)}</strong>
        <span class="muted">${t('expected')} · ${latest.payload}</span></div>
      <div class="search-line">${t('screen')}<strong class="search-value">${writer?.payload ?? t(s.step ? 'empty' : 'notStarted')}</strong></div>
      <div class="search-line">${t('latency')}<span id="search-latency"><b>${active ? 'R' + active.id + ' · ' : ''}${ms(latency)}</b> ${run.fast == null ? '' : result(run.fast, t)}</span></div>
      <div class="search-line">${t('writerLabel')}<strong id="search-writer">${writer ? 'R' + writer.id + ' · ' + ms(writerLatency) : '—'}</strong></div>
      ${writer && writer !== active ? `<div class="search-line small muted">${t('delay')}<span id="search-delay">${ms(writeDelay)}</span></div>` : ''}
      <div class="search-line">${t('correct')} ${result(run.correct, t)}</div>
      <div class="search-line">${t('identity')} ${result(run.consistent, t)}</div>
    </div>
    ${choices(s, run, t)}
  </div>`;
}

function choices(s, run, t) {
  if (!run.done) return '';
  const conflict = !run.consistent;
  const review = s.decision === 'review';
  const previous = { decline: 'declined', cancel: 'cancelled', later: 'deferred' }[s.decision];
  return `<section class="search-choices ${conflict ? 'conflict' : ''}" tabindex="-1" id="search-choices">
    ${conflict ? `<p><strong class="negative">${t(run.correct ? 'conflictC' : 'conflictB')}</strong> ${t('old')}</p>` : ''}
    ${s.revision === 2 && s.runRevision === 1 ? `<p>${t('newCheck')}</p>` : ''}
    ${conflict && s.runRevision === 2 ? `<p>${t('failedCheck')}</p>` : ''}
    ${run.consistent ? `<p>${t(s.revision === 2 && acceptance(s) === 'pending' ? 'saveCheck' : s.scenario === 'A' ? 'hintA' : s.revision === 2 ? 'freshness' : 'hintId')}</p>` : ''}
    <div class="actions">
      ${s.retention === 'keep' ? `<strong class="positive">✓ ${t('kept')}</strong>` : button('keep', t('keep'), run.consistent)}
      ${s.retention === 'pending' ? button('skip', t('skip')) : s.retention === 'skip' ? t('skipped') : ''}
      ${conflict ? s.rejected ? t('rejected') : button('reject', t('reject')) : ''}
      ${conflict && s.revision === 1 && !review ? button('review', t('review'), true) : ''}
      ${conflict && s.revision === 2 ? button('compare', t('compare'), true) : ''}
    </div>
    ${conflict && s.revision === 1 && !review ? `<p class="small">${previous ? t(previous) + ' · ' + t('unchanged') : t('risk') + ' · ' + t('separate')}</p>` : ''}
    ${review ? `<div id="search-diff" tabindex="-1">
      <p>− Revision 1 · ${t('objective')}</p>
      <p class="positive">+ Revision 2 · ${t('proposed')} · ${t('revised')}</p>
      <div class="actions">${['approve', 'decline', 'later', 'cancel'].map(key => button(key, t(key), key === 'approve')).join('')}</div>
    </div>` : ''}
  </section>`;
}

function provenance(record, t) {
  if (record === baseline) return `${t('sample')} · ${revision(record.revision)}`;
  const ran = `${t('ran')} ${record.revision}`;
  if (record.savedRevision === undefined) return `${ran} · ${t('unknownSave')}`;
  return record.savedRevision === record.revision ? ran :
    `${ran} · <span class="prior-run">${t('saved')} ${record.savedRevision}</span>`;
}

function evidence(s, t) {
  const records = [baseline, ...s.saved.map(recordFor)];
  return `<details id="search-evidence" data-keep><summary>${t('history')} · ${records.length}</summary>
    ${records.map(record => {
      const reasons = exclusions(record, s);
      return `<div class="search-record">
        <b>${provenance(record, t)} · ${record.build} · ${t('environment')} · ${t(record.environment)} ${record.scenario ?? ''} · ${record.strategy ? 'R' + record.latest + ' · ' : ''}${ms(record.latency)}</b>
        ${record.strategy ? `<p>${t(record.strategy)} · ${t('writerLabel')} R${record.writer} · ${ms(record.writerLatency)} · ${t('correct')} ${result(record.correct, t)} · ${t('identity')} ${result(record.consistent, t)}</p>` : ''}
        <p class="${reasons.length ? 'negative' : 'positive'}">${reasons.length ? t('excluded') + ' · ' + reasons.map(t).join(' / ') : t('counts') + (s.revision === 1 ? ' · ' + t('speed') : '')}</p>
      </div>`;
    }).join('')}
    <p class="muted">${t('evidenceNote')} ${t('recorded')}</p>
  </details>`;
}

const fixture = t => `<details id="windows-case" data-keep><summary>${t('windows')}</summary><p>${t('fixture')}</p>
  <a href="https://github.com/apache/maven-surefire/pull/3673#issuecomment-7669707951">${t('report')}</a></details>`;

export function searchView(s, locale, warning) {
  const t = translate(locale);
  const run = replay(s);
  const selector = (key, options, label) => `<label>${t(key)}
    <select id="search-${key}" data-search="${key}">${options.map(id =>
      `<option value="${id}" ${s[key] === id ? 'selected' : ''}>${label(id)}</option>`).join('')}</select></label>`;
  return `<article class="panel search">
    ${goal(s, t)}
    <div class="search-controls">
      ${selector('scenario', scenarios, id => id + ' · ca → cat' + (id === 'A' ? '' : ' → ca') + ' · ' + t(id))}
      ${selector('strategy', strategies, t)}
      <div class="actions">${button('finish', t(run.done ? 'replay' : 'finish'), !run.done)}
        ${button('step', t('step'))}${button('rewind', t('rewind'))}</div>
    </div>
    ${timeline(s, run, t)}
    <div class="search-line small"><span class="muted">${t('simulation')}</span>
    ${warning ? `<span role="alert">${warning}</span>` : s.step || s.saved.length || s.decision !== 'pending' || s.rejected ? `<a href="../conversation-continuation/?case=search">${t('transfer')}</a>` : ''}</div>
    ${evidence(s, t)}
    ${fixture(t)}
    <details id="search-limits" data-keep><summary>${t('limits')}</summary>
      <p>${t('native')}</p><p>${t('freshness')}</p>
      <div class="actions"><a href="https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex">Codex CLI · /goal</a>
        <a href="https://github.com/openai/codex/discussions/64264#discussioncomment-20872096">gimjungwook · ${t('history')}</a>
        <a href="https://github.com/openai/codex/discussions/64264#discussioncomment-20874371">giancolif2030-ui · ${t('cases')}</a>
        <a href="https://github.com/openai/codex/discussions/64264#discussioncomment-20555046">#64264 · ${t('title')}</a>
        <a href="https://github.com/gaurshalendra2412/axi-runtime/blob/48e0ce80b06733a769a1f82ca35e80c91804891b/docs/EVIDENCE_REVISION_TEST.md">AXI · Test 58</a></div>
    </details>
    <div>${button('reset', t('reset'))}</div>
  </article>`;
}

export function searchReset(locale) {
  const t = translate(locale);
  return `<form class="intent-stack" id="search-reset-form">
    <h2 id="dialog-title">${t('resetConfirm')}</h2>
    <div class="actions"><button type="button" data-action="close">${t('cancel')}</button>
    <button class="primary" type="submit">${t('reset')}</button></div></form>`;
}

function caseOverview(s, rows, t, sample) {
  return `<div id="case-coverage">
    <strong>${t('cases')} · ${revision(s.revision)} / ${buildFor(s.strategy)}</strong>
    <p class="small muted">${t('environment')} · ${t('rapid')} · ${t(s.revision === 1 ? 'speedOnly' : 'criteria')}</p>
    <ul>${rows.map(({ scenario, status, saved }) =>
      `<li data-case="${scenario}" data-status="${status}"><b>${scenario}</b>
        <span>${t(scenario)}</span><strong>${t(status)}${status === 'fail' && !saved ? ' · ' + t('unsaved') : ''}</strong></li>`
    ).join('')}</ul>
    <p class="small muted">${t(sample ? 'practice' : 'checksOnly')}</p>
  </div>`;
}

export function searchBrief(s, locale, sample = false) {
  const t = translate(locale);
  const run = s && replay(s);
  const decision = { decline: 'declined', later: 'deferred', cancel: 'cancelled' }[s?.decision];
  const records = s ? s.saved.map(recordFor) : [];
  const rows = s ? coverage(s) : [];
  const nextCase = sample && rows.find(row => ['B', 'C'].includes(row.scenario) && row.status !== 'pass');
  const current = rows.find(row => row.scenario === s.scenario);
  const kept = s && savedReplay(s);
  const shown = run?.done ? recordFor(kept ?? s) : null;
  const sameRun = record => shown && record.revision === shown.revision &&
    record.scenario === shown.scenario && record.strategy === shown.strategy;
  const history = records.filter(record => !record.consistent && !sameRun(record));
  const earlier = shown && shown.revision !== s.revision;
  const attempt = (record, kept) => `<div class="brief-run">
    <b>${kept ? provenance(record, t) : revision(record.revision)} · ${record.scenario} / ${record.build} · ${t(record.strategy)} · ${t(kept ? 'kept' : 'skipped')}</b>
    <p>${t('latency')} R${record.latest} · ${ms(record.latency)} / ${t('writerLabel')} R${record.writer} · ${ms(record.writerLatency)}</p>
    <p>${t('correct')} ${result(record.correct, t)} · ${t('identity')} ${result(record.consistent, t)}</p>
  </div>`;
  return `<article class="search">
    <h2 id="flow-title">${t('brief')}</h2>
    ${!s ? `<p>${t('missingState')}</p>` : `
    ${goal(s, t)}
    <section id="brief-checks"><h3>${t('checks')}</h3>
      ${caseOverview(s, rows, t, sample)}
      ${earlier ? `<p>${t('newCheck')}</p>` : shown ? attempt(shown, Boolean(kept)) :
        `<p>${t('events')} · ${s.step}/${run.total} · ${t('writerLabel')} ${run.writer ? 'R' + run.writer.id + ' · ' + ms(run.writerLatency) : '—'}</p>`}
      ${current.record && !shown ? attempt(current.record, true) : ''}
    </section>
    <section id="brief-history"><h3>${t('attempts')}</h3><p>${ms(baseline.latency)} ${t('reason')}</p>
      ${earlier ? attempt(shown, Boolean(kept)) : ''}
      ${history.map(record => attempt(record, true)).join('')}
      <p>${s.rejected ? t('rejected') + ' · ' + s.rejected.scenario : t('none')}</p>
      ${s.rejected || history.length || run.consistent === false ? `<p>${t('reproduce')} ${t('old')}</p>` : ''}
      ${fixture(t)}
    </section>
    <section><h3>${t('next')}</h3><p>${t('freshness')}</p>
      <p>${nextCase ? t('verifyCase') + ' · ' + nextCase.scenario + ' — ' + t(nextCase.scenario) :
        t(s.revision === 1 ? 'unchanged' : current.status === 'pass' ? 'wait' :
          current.status === 'unsaved' ? 'saveFirst' : 'todo')}</p>
      ${s.revision === 1 ? 'Revision 2 · ' + t(decision || 'proposed') + ' · ' + t('revised') : ''}</section>
    ${evidence(s, t)}
    <details><summary>${t('quiz')}</summary>${t('answer')}</details>`}
    <div class="actions"><a class="button primary" href="../intent-management/?case=search">${sample ? t('title') : t('original')}</a>
      <a href="./">${t('other')}</a></div>
  </article>`;
}
