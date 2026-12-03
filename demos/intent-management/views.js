import { findDemo } from '../../assets/catalog.js';
import { authorization, branchFindings, findings, history, intents, revisionReasons, separateInvestigation, tasks, topics } from './scenario.js';
import { active, getFinding, governance, modes, priorityPool, recommendation, revisionTarget } from './state.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escape = value => String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
const fields = ['goal', 'scope', 'excluded', 'constraints', 'acceptance'];
const codes = Object.fromEntries(Object.entries(topics).map(([code, id]) => [id, code]));
const initialFinding = 'counter';
const reasonLabel = {
  continue: 'whyContinue', defer: 'whyDefer', branch: 'whyBranch', reassess: 'whyReassess', review: 'whyReview'
};
const dispositionLabel = { continue: 'continueState', defer: 'deferState', branch: 'branchState' };
const title = (ctx, id) => ctx.read(getFinding(id).name);
const rawTitle = (ctx, id) => getFinding(id).name[ctx.locale];
const modeHelp = { explore: 'exploreHelp', balanced: 'balancedHelp', execute: 'executeHelp' };
const tag = (label, extra = '') => `<span class="pill ${extra}">${label}</span>`;
const impactLabel = status => status === 'review' ? 'reviewImpact' : status || 'unaffected';

function button(action, id, label, { primary, detail, pressed, disabled, name, control } = {}) {
  return `<button type="button"${control ? ` id="${control}"` : ''} data-action="${action}" data-id="${escape(id)}"
    ${detail ? `data-detail="${escape(detail)}"` : ''} ${primary ? 'class="primary"' : ''}
    ${pressed === undefined ? '' : `aria-pressed="${pressed}"`} ${disabled ? 'disabled' : ''}
    ${name ? `aria-label="${escape(name)}" title="${escape(name)}"` : ''}>${escape(label)}</button>`;
}

function disclosure(id, label, body, className = '') {
  return `<details id="${id}" class="intent-detail ${className}" data-keep><summary>${label}</summary>${body}</details>`;
}

function intentFields(ctx, intent, keys = fields) {
  return `<dl class="intent-dl">${keys.map(key =>
    `<div><dt>${ctx.t(key)}</dt><dd>${ctx.read(intents[intent][key])}</dd></div>`).join('')}</dl>`;
}

function intentPanel(ctx) {
  const { state, t, read } = ctx;
  const item = active(state);
  const locked = state.proposal?.status === 'open';
  return `<section class="panel intent-stack" aria-labelledby="active-title">
    <div class="intent-heading"><h2 id="active-title">${t('active')}</h2><span class="pill" id="active-version" data-origin="${item.origin}">v${item.number}</span></div>
    <p class="intent-goal" id="active-goal" data-intent="${item.intent}">${read(intents[item.intent].goal)}</p>
    <p class="small"><a href="#pointer-goal">${t('pointerLink')}</a></p>
    ${locked ? `<p id="approved-lock" class="small">${t('approvedLock')}</p>` : ''}
    ${disclosure('intent-details', t('intentDetails'), intentFields(ctx, item.intent, fields.slice(1)))}
    <div class="intent-permission"><h3>${t('authorization')}</h3><p class="small muted" id="execution-authorization">${read(authorization)}</p></div>
    <div class="actions">${button('prepare', '', t('prepare'), { primary: true, disabled: Boolean(state.archived) })}</div>
  </section>`;
}

function prioritiesPanel(ctx) {
  const { state, t, read } = ctx;
  const other = priorityPool(state).filter(id => !state.priorities.includes(id));
  const priorityName = id => (codes[id] ? `<span class="intent-code">${codes[id]}</span>` : '') + title(ctx, id);
  return `<section class="panel intent-stack" aria-labelledby="priority-title">
    <h2 id="priority-title">${t('priorities')}</h2><p class="small muted">${t('priorityHelp')}</p>
    <h3>${t('sequence')}</h3>
    ${state.priorities.length ? `<ol class="intent-list" id="priority-order">${state.priorities.map((id, index) => {
      const name = rawTitle(ctx, id);
      return `<li class="intent-priority-line" data-priority="${id}">
        <span class="intent-priority-name">${priorityName(id)}</span>
        <span class="actions">
          ${button('move', id, '↑', { detail: 'up', disabled: index === 0, name: t('earlier') + ' · ' + name })}
          ${button('move', id, '↓', { detail: 'down', disabled: index === state.priorities.length - 1, name: t('later') + ' · ' + name })}
          ${button('priority', id, t('remove'), { name: t('remove') + ' · ' + name })}
        </span></li>`;
    }).join('')}</ol>` : `<p class="small muted">${t('noPriorities')}</p>`}
    <h3>${t('secondary')}</h3>
    ${other.length ? `<ul class="intent-list">${other.map(id => `<li class="intent-priority-line">
      <span class="intent-priority-name">${priorityName(id)}</span>
      ${button('priority', id, t('pin'), { name: t('pin') + ' · ' + rawTitle(ctx, id) })}
    </li>`).join('')}</ul>` : `<p class="small muted">${t('none')}</p>`}
    ${disclosure('transcript', t('history'), `<ol class="intent-list">${history.map(([time, role, message]) =>
      `<li class="intent-history-item"><time>${time}</time><strong>${t(role)}</strong><p>${read(message)}</p></li>`).join('')}</ol>`)}
  </section>`;
}

function guardianPanel(ctx) {
  const { state, t, read } = ctx;
  const { selected, guardian, mode, suggestions } = state;
  const current = suggestions.find(item => item.finding === selected && item.version === active(state).number);
  const earlier = suggestions.some(item => item.finding === selected && item.version < active(state).number);
  const advice = recommendation(state, selected);
  const finding = getFinding(selected);
  const impact = Object.keys(finding.impact);
  let content = `<p class="small muted">${t('noSuggestion')}</p>`;
  if (!guardian) content = `<p class="small muted">${t('guardianDisabled')}</p>`;
  else if (current?.status === 'pending') {
    content = `<div class="intent-callout" data-suggestion="${current.id}">
      <div class="intent-meta"><strong>${t('suggestion')}</strong>${tag(t('pending'))}${tag('v' + current.version)}</div>
      <p>${title(ctx, selected)}</p><p class="small muted">${t(reasonLabel[advice])}</p>
      <p class="small muted">${t('source')} · ${read(finding.source)}</p>
      ${impact.length ? `<p class="small muted">${t('previewImpact')} · ${impact.map(id => read(tasks[id].label)).join(', ')}</p>` : ''}
      <div class="actions">
        ${button('accept', current.id, t('accept') + ' · ' + t(advice), { detail: advice })}
        ${button('dismiss', current.id, t('dismiss'))}
      </div></div>`;
  } else if (current) {
    content = `<p class="small muted" data-suggestion-status="${current.status}">${t(current.status)} · ${t('resolved')}</p>`;
  } else if (earlier && advice) {
    content = `<p class="small muted">${t('priorSuggestion')}</p><div class="actions">${button('observe', selected, t('inspectAgain'))}</div>`;
  }
  const history = suggestions.length ? disclosure('suggestion-history', t('suggestionLog'),
    `<ul class="intent-list">${suggestions.slice().reverse().map(item => `<li data-suggestion-history="${item.id}" data-status="${item.status}">
      <div class="intent-meta">${tag(t(item.status))}${tag('v' + item.version)}<span>${title(ctx, item.finding)}</span></div>
      <p class="small muted">${t('source')} · ${read(getFinding(item.finding).source)}</p></li>`).join('')}</ul>`) : '';
  return `<section class="panel intent-stack" aria-labelledby="guardian-title">
    <div class="intent-heading"><h2 id="guardian-title" tabindex="-1">${t('guardian')}</h2>
    ${button('guardian', '', t(guardian ? 'guardianOn' : 'guardianOff'), { pressed: guardian })}</div>
    <p class="small muted">${t('guardianHelp')}</p>
    <div class="actions" role="group" aria-label="${t('workMode')}">${modes.map(id =>
      button('mode', id, t(id), { pressed: mode === id })).join('')}</div>
    <p class="small muted">${t(modeHelp[mode])} ${t('modeHelp')}</p>
    ${content}${history}
  </section>`;
}

function findingSummary(ctx, id) {
  const { t, read } = ctx;
  const finding = getFinding(id);
  return `<div class="intent-meta">${tag(t(finding.type))}${tag(t(finding.credibility), finding.credibility === 'contradictory' ? 'intent-alert' : '')}</div>
    <h3>${title(ctx, id)}</h3><p>${read(finding.body)}</p>
    <p class="small muted">${t('source')} · ${read(finding.source)}</p>`;
}

function impactPanel(ctx) {
  const { t, read, state } = ctx;
  return disclosure('task-impact', t('affected'), `<p class="small muted">${t('assessHelp')}</p><ul class="intent-list">${Object.entries(tasks).map(([id, task]) => {
    const impact = state.taskImpacts[id];
    const progress = state.completed.includes(id) ? 'completed' : task.progress;
    return `<li class="intent-task" data-task="${id}" data-impact="${impact?.status ?? 'unaffected'}">
      <div><strong>${read(task.label)}</strong>
        <div class="intent-meta"><span class="pill" data-progress="${progress}">${t('priorProgress')} · ${t(progress)}</span>
        ${tag(t(impactLabel(impact?.status)), 'impact-pill')}</div>
        <p class="small muted">${t('evidence')} · ${title(ctx, task.evidence)}${impact ?
          ` · ${t('previewImpact')}: ${title(ctx, impact.evidence)} (v${impact.version})` : ''}</p></div>
      ${progress !== 'completed' && !impact ? button('complete', id, t('complete'), { name: t('complete') + ' · ' + task.label[ctx.locale] }) : ''}
    </li>`;
  }).join('')}</ul>`);
}

function findingsPanel(ctx) {
  const { t, read, state } = ctx;
  const id = state.selected;
  const finding = getFinding(id);
  const assessed = state.assessments.some(item => item.finding === id && item.version === active(state).number);
  const options = Object.keys(findings).map(key => `<option value="${key}" ${key === id ? 'selected' : ''}>${title(ctx, key)}</option>`).join('');
  const effects = Object.entries(finding.impact);
  const disposition = state.dispositions[id];
  const pending = state.guardian && state.suggestions.some(item => item.finding === id &&
    item.version === active(state).number && item.status === 'pending');
  const extra = id === 'trend' ? 'branch'
    : id === 'scope' ? (active(state).intent === 'investigate' ? 'review' : undefined)
    : effects.length ? 'reassess' : undefined;
  return `<section class="panel intent-stack" aria-labelledby="findings-title">
    <div class="intent-heading"><h2 id="findings-title">${t('findings')}</h2>${tag(t('fixture'))}</div>
    <div class="intent-callout" id="counterevidence">
      <strong>${t('counter')}</strong><p>${title(ctx, initialFinding)}</p>
      <div class="actions">${button('observe', initialFinding, t('openCounter'))}</div>
    </div>
    <label for="finding-select">${t('inspect')}<select id="finding-select">${options}</select></label>
    <div class="intent-finding" data-finding="${id}" data-credibility="${finding.credibility}">
      ${findingSummary(ctx, id)}
      ${disposition ? `<p class="small" data-disposition="${disposition}">${t(dispositionLabel[disposition])}</p>` : ''}
      ${effects.length ? `<p class="small muted"><strong>${t('previewImpact')}</strong> · ${effects.map(([task, status]) =>
        read(tasks[task].label) + ' (' + t(impactLabel(status)) + ')').join(', ')}</p>` : ''}
      ${pending ? `<p class="small"><a href="#guardian-title">${t('seeSuggestion')}</a></p>` : ''}
      <div class="actions">
        ${button('handle', id, t('continue'), { detail: 'continue', disabled: disposition === 'continue' })}
        ${button('handle', id, t('defer'), { detail: 'defer', disabled: disposition === 'defer' })}
        ${extra ? button('handle', id, t(extra), { detail: extra, disabled: extra === 'branch' ? Boolean(state.branch) : extra === 'reassess' && assessed }) : ''}
        ${button('priority', id, t(state.priorities.includes(id) ? 'remove' : 'pin'))}
      </div>
    </div>
    ${impactPanel(ctx)}
  </section>`;
}

function branchPanel(ctx) {
  const { t, read, state } = ctx;
  if (!state.branch) return '';
  return `<section class="panel intent-stack intent-branch" aria-labelledby="branch-title">
    <h2 id="branch-title" tabindex="-1">${t('branchTitle')}</h2><p class="small muted">${t('branchHelp')}</p>
    <form id="branch-form">
      <ul class="intent-list">${Object.entries(branchFindings).map(([id, item]) => {
        const returned = state.returned.includes(id);
        return `<li data-result="${id}"><label class="intent-option">
          <input type="checkbox" name="finding" value="${id}" ${returned ? 'checked disabled' : ''}>
          <span><strong>${read(item.name)}</strong> ${tag(t(item.credibility))}
            <small class="muted">${read(item.body)} · ${t('source')} · ${read(item.source)}</small>
            ${returned ? `<small>${t('alreadyBack')}</small>` : ''}
          </span></label></li>`;
      }).join('')}</ul>
      <div class="actions"><button type="submit" class="primary" disabled>${t('addBack')}</button></div>
    </form>
  </section>`;
}

function logPanel(ctx) {
  const { t, state, locale, read } = ctx;
  const changeText = kind => t('log' + kind[0].toUpperCase() + kind.slice(1));
  const clock = new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const log = state.activity.length ? `<ol class="intent-list" id="activity-items">${state.activity.slice().reverse().map(event =>
    `<li data-event="${event.kind}"><time datetime="${event.time}">${clock.format(new Date(event.time))}</time>
    <strong>${changeText(event.kind)}</strong> · ${event.kind === 'complete' ? read(tasks[event.subject].label) : title(ctx, event.subject)} · v${event.version}</li>`).join('')}</ol>`
    : `<p class="muted small">${t('noActivity')}</p>`;
  const versions = state.versions.slice().reverse().map(version => {
    const previous = state.versions[version.number - 2];
    const label = version.number === active(state).number ? t('current') : t('superseded');
    const reason = version.reason ? escape(version.reason) : version.number === 1 ? t('initial') : read(revisionReasons[version.intent]);
    return disclosure('revision-' + version.number, `v${version.number} · ${label} · ${read(intents[version.intent].goal)}`,
      `${version.origin === 'approved' ? `<p class="small" data-revision-record="${version.number}">${t('govRevision')}</p>` : ''}
      <p class="small muted">${t('confirmed')} · ${t('reason')}: ${reason}</p>
      <p class="small muted">${t('linkedEvidence')} · ${title(ctx, version.evidence)}</p>
      ${previous ? comparison(ctx, previous, version.intent) : intentFields(ctx, version.intent, fields.slice(1))}`, 'intent-revision');
  }).join('');
  const decisionLabel = { keep: 'chooseKeep', feasibility: 'chooseFeasibility', investigate: 'chooseInvestigate', revise: 'chooseRevise', archive: 'chooseArchive' };
  const decisions = state.decisions.length ? `<ol class="intent-list" id="governance-decisions">${state.decisions.slice().reverse().map(item =>
    `<li data-decision="${item.decision}" data-from="${item.from}" data-result="${item.resultVersion}"><time datetime="${item.time}">${clock.format(new Date(item.time))}</time>
    <strong>${t(decisionLabel[item.decision])}</strong> · ${title(ctx, item.evidence)} · v${item.from} → v${item.resultVersion}</li>`).join('')}</ol>`
    : `<p class="muted small">${t('noDecisions')}</p>`;
  return `<section class="panel intent-stack intent-records">
    ${disclosure('activity-log', t('activity'), log)}
    ${disclosure('governance-log', t('decisionLog'), decisions)}
    ${disclosure('revision-history', t('revisions'), versions)}
  </section>`;
}

function comparison(ctx, before, after, mark = false) {
  return `<div class="intent-compare"><section ${mark ? 'id="revision-current"' : ''}><h3>${ctx.t('prior')} · v${before.number}</h3>${intentFields(ctx, before.intent)}</section>
    <section ${mark ? 'id="revision-proposed"' : ''}><h3>${ctx.t('proposed')} · v${before.number + 1}</h3>${intentFields(ctx, after)}</section></div>`;
}

const liveGovernance = ['confirmed', 'reassessment', 'pauseRequested', 'awaiting', 'archived'];
const govKey = { confirmed: 'govConfirmed', reassessment: 'govReassessment', pauseRequested: 'govPauseRequested', awaiting: 'govAwaiting', archived: 'govArchived', revisionApproved: 'govRevision' };
const runtimeKey = { active: 'runtimeActive', paused: 'runtimePaused', blocked: 'runtimeBlocked', complete: 'runtimeComplete' };
const pauseBannerKey = {
  none: 'pauseNoneBanner', requested: 'pauseRequestedBanner', unconfirmed: 'pauseUnconfirmedBanner',
  failed: 'pauseFailedBanner', unknown: 'pauseUnknownBanner', confirmed: 'pauseConfirmedBanner'
};

function governancePanel(ctx) {
  const { state, t, read } = ctx;
  const item = active(state);
  const proposal = state.proposal;
  const open = proposal?.status === 'open';
  const stale = proposal?.status === 'stale';
  const live = governance(state);
  const drifted = state.pointerDrift;
  const pointer = drifted ? t('pointerDrifted') : t('pointerObjective').replaceAll('{version}', String(item.number));
  const pause = proposal?.pause ?? 'none';
  const canRequest = open && pause !== 'confirmed' && pause !== 'requested';
  const canResult = open && ['requested', 'unconfirmed', 'failed', 'unknown'].includes(pause);
  const canResume = state.pauseLatch && !open && !state.archived;
  const bannerKey = state.archived ? 'archiveNote'
    : proposal ? pauseBannerKey[pause]
    : state.runtime === 'paused' ? 'pauseLatched' : 'pauseIdle';
  const target = open ? revisionTarget(item.intent, proposal.evidence, true) : '';
  const evidence = open ? getFinding(proposal.evidence) : null;
  const sources = findDemo('intent-management').demo.relatedReferences ?? [];
  const runtimeOptions = ['active', 'paused', 'blocked', 'complete'];
  return `<section class="panel intent-stack intent-governance" aria-labelledby="governance-title">
    <div class="intent-heading"><h2 id="governance-title">${t('governanceTitle')}</h2>${tag(t('simulated'))}</div>
    <p class="small muted">${t('governanceIntro')}</p>
    <div class="intent-gov-grid">
      <section class="intent-subcard intent-pointer" aria-labelledby="pointer-title">
        <div class="intent-heading"><h3 id="pointer-title">${t('pointerTitle')}</h3>${tag(t('convention'))}</div>
        <p class="small muted">${t('pointerHelp')}</p>
        <p id="pointer-goal" data-drift="${drifted}">${pointer}</p>
        <p class="small"><span class="muted">${t('pointerAddresses')}</span> <a href="#active-goal">${t('active')} · v${item.number}</a></p>
        <p id="pointer-target" data-intent="${item.intent}" data-version="${item.number}">${read(intents[item.intent].goal)}</p>
        ${drifted ? `<p id="pointer-drift" class="intent-alert">${t('pointerDriftNote')}</p>` : `<p class="small muted" id="pointer-aligned">${t('pointerAligned')}</p>`}
        <p class="small muted">${t('pointerLimits')}</p>
        <div class="actions">
          ${button('drift', '', t('simulateDrift'), { control: 'simulate-drift', disabled: drifted || Boolean(state.archived) })}
          ${button('align', '', t('clearDrift'), { control: 'clear-drift', disabled: !drifted || Boolean(state.archived) })}
        </div>
      </section>
      <section class="intent-subcard" aria-labelledby="runtime-title">
        <h3 id="runtime-title">${t('runtimeTitle')}</h3>
        <p class="small muted">${t('runtimeHelp')}</p>
        <p id="runtime-state" class="intent-runtime" data-runtime="${state.runtime}">${t(runtimeKey[state.runtime])}</p>
        <ul class="intent-legend" id="runtime-legend">${runtimeOptions.map(id =>
          `<li data-runtime-option="${id}" ${id === state.runtime ? 'aria-current="true"' : ''}><strong>${t(runtimeKey[id])}</strong> · ${t(runtimeKey[id] + 'Help')}</li>`).join('')}</ul>
        <p class="small muted">${t('runtimeExtra')}</p>
        ${canResume ? `<div class="actions">${button('resume', '', t('resumeRuntime'), { control: 'resume-runtime' })}</div><p class="small muted">${t('resumeHelp')}</p>` : ''}
      </section>
      <section class="intent-subcard" aria-labelledby="gov-state-title">
        <h3 id="gov-state-title">${t('govTitle')}</h3>
        <p class="small muted">${t('govHelp')}</p>
        <p id="governance-state" data-governance="${live}">${t(govKey[live])}</p>
        <ul class="intent-legend" id="governance-legend">${liveGovernance.map(id =>
          `<li data-governance-option="${id}" ${live === id ? 'aria-current="true"' : ''}>${t(govKey[id])}</li>`).join('')}</ul>
        <p id="revision-record" data-recorded="${item.origin === 'approved'}"><strong>${t('govRevision')}</strong> · ${t(item.origin === 'approved' ? 'revisionRecorded' : 'revisionNotRecorded')}</p>
      </section>
    </div>
    <section class="intent-stack" aria-labelledby="pause-flow-title">
      <h3 id="pause-flow-title">${t('pauseFlowTitle')}</h3>
      <ol class="intent-steps" id="pause-steps">
        <li data-step="assumption">${t('stepAssumption')}</li>
        <li data-step="reassess">${t('stepReassess')}</li>
        <li data-step="request">${t('stepRequest')}</li>
        <li data-step="result">${t('stepResult')}</li>
        <li data-step="confirmed">${t('stepConfirmed')}</li>
        <li data-step="choice">${t('stepChoice')}</li>
      </ol>
      ${disclosure('governance-boundaries', t('boundariesTitle'), `<p>${t('boundaries')}</p>`)}
      <div class="actions">
        ${button('propose', 'counter', t('proposeReassess'), { control: 'propose-reassessment', disabled: Boolean(state.archived || proposal) })}
      </div>
      <h3 id="pause-result-label">${t('pauseResults')}</h3>
      <div class="actions" role="group" aria-labelledby="pause-result-label">
        ${button('pause', '', t('requestPause'), { detail: 'requested', control: 'pause-request', disabled: !canRequest })}
        ${button('pause', '', t('recordUnconfirmed'), { detail: 'unconfirmed', control: 'pause-unconfirmed', disabled: !canResult || pause === 'unconfirmed' })}
        ${button('pause', '', t('recordFailed'), { detail: 'failed', control: 'pause-failed', disabled: !canResult || pause === 'failed' })}
        ${button('pause', '', t('recordUnknown'), { detail: 'unknown', control: 'pause-unknown', disabled: !canResult || pause === 'unknown' })}
        ${button('pause', '', t('confirmPause'), { detail: 'confirmed', control: 'pause-confirmed', disabled: !canResult })}
      </div>
      <p id="pause-result" class="intent-pause-banner" data-pause="${state.archived ? 'archived' : pause}" data-runtime-paused="${state.runtime === 'paused'}">${t(bannerKey)}</p>
      ${state.archived ? `<p id="archive-note" class="small">${t('archiveNote')}</p>` : ''}
    </section>
    <section class="intent-stack" id="governance-decision" aria-labelledby="decision-title">
      <h3 id="decision-title">${t('decisionTitle')}</h3>
      <p class="small muted">${t('decisionHelp')}</p>
      ${open ? `<div id="revision-preview">
        <h3>${t('previewTitle')}</h3>
        <div class="intent-compare">
          <section><h3>${t('prior')}</h3><p id="preview-current">${read(intents[item.intent].goal)}</p></section>
          <section><h3>${t('proposed')}</h3><p id="preview-proposed" data-intent="${target}">${read(intents[target].goal)}</p>
            <p class="small muted">${t('notApproved')}</p></section>
        </div>
        <h3>${t('evidence')}</h3>
        <p id="preview-evidence">${read(evidence.body)}</p>
        <p class="small muted">${t('source')} · ${read(evidence.source)}</p>
      </div>` : ''}
      ${stale ? `<p id="stale-proposal" class="intent-alert">${t('staleProposal')}</p>
        <div class="actions">${button('dismissProposal', '', t('dismissStale'), { control: 'dismiss-proposal' })}</div>` : ''}
      <div class="actions" role="group" aria-labelledby="decision-title">
        ${button('decide', '', t('chooseKeep'), { detail: 'keep', control: 'decide-keep', disabled: !open })}
        ${button('decide', '', t('chooseFeasibility'), { detail: 'feasibility', control: 'decide-feasibility', disabled: !open })}
        ${button('decide', '', t('chooseInvestigate'), { detail: 'investigate', control: 'decide-investigate', disabled: !open })}
        ${button('decide', '', t('chooseRevise'), { detail: 'revise', control: 'decide-revise', disabled: !open })}
        ${button('decide', '', t('chooseArchive'), { detail: 'archive', control: 'decide-archive', disabled: !open })}
      </div>
    </section>
    ${state.investigations.length ? `<section class="intent-stack" id="investigation-list" aria-labelledby="investigation-title">
      <h3 id="investigation-title">${t('investigationTitle')}</h3>
      <p class="small muted">${t('investigationHelp')}</p>
      <ul class="intent-list">${state.investigations.map(entry => `<li data-investigation="${entry.id}">
        <strong>${read(separateInvestigation.name)}</strong>
        <p>${read(separateInvestigation.body)}</p>
        <p class="small muted">${t('linkedEvidence')} · ${title(ctx, entry.evidence)} · v${entry.from}</p>
      </li>`).join('')}</ul>
    </section>` : ''}
    <section class="intent-sources" aria-labelledby="sources-title">
      <h3 id="sources-title">${t('sources')}</h3>
      <p class="small muted">${t('sourcesNote')}</p>
      <ul>${sources.map(source => `<li><span class="pill">${t(source.kind === 'official' ? 'officialSource' : 'communitySource')}</span>
        <a href="${escape(source.url)}">${read(source.label)}</a></li>`).join('')}</ul>
    </section>
  </section>`;
}

export function context(state, labels, locale) {
  return { state, t: key => labels[locale][key], read: value => escape(value[locale]), locale };
}

export function renderApp(ctx, warning) {
  return `${governancePanel(ctx)}
    <div class="intent-grid intent-top">${intentPanel(ctx)}${guardianPanel(ctx)}</div>
    <div class="intent-grid intent-lower">${prioritiesPanel(ctx)}${findingsPanel(ctx)}
    ${ctx.state.branch ? `<div class="intent-branch-slot">${branchPanel(ctx)}</div>` : ''}</div>
    ${logPanel(ctx)}
    <footer class="intent-split intent-footer"><p class="small muted" ${warning ? 'role="alert"' : ''}>${ctx.t(warning || 'local')}</p>
    ${button('reset', '', ctx.t('reset'))}</footer>`;
}

export function revisionDialog(ctx, draft) {
  const { t, state, read } = ctx;
  const before = state.versions.find(item => item.number === draft.from);
  return `<form class="intent-stack" id="revision-form">
    <h2 id="dialog-title" tabindex="-1" autofocus>${t('compare')}</h2>${comparison(ctx, before, draft.target, true)}
    <div><p><strong>${t('reason')}</strong> · ${read(revisionReasons[draft.target])}</p>
    <p id="revision-evidence"><strong>${t('evidence')}</strong> · ${title(ctx, draft.evidence)} · ${read(getFinding(draft.evidence).source)}</p></div>
    <label for="revision-reason">${t('reasonHelp')}<input id="revision-reason" name="reason" maxlength="300"></label>
    <p class="small muted">${t('revisionHelp')} ${t('unchangedAuthorization')}</p>
    <p class="small intent-alert" id="dialog-error" role="alert" hidden></p>
    <div class="actions">${button('close', '', t('cancel'))}<button type="submit" class="primary">${t('confirm')}</button></div>
  </form>`;
}

export function resetDialog({ t }) {
  return `<form class="intent-stack" id="reset-form">
    <h2 id="dialog-title">${t('reset')}</h2><p>${t('resetConfirm')}</p>
    <div class="actions">${button('close', '', t('cancel'))}<button type="submit" class="primary">${t('reset')}</button></div>
  </form>`;
}
