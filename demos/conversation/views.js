import { scenarios } from './scenarios.js';
import { pathConnections } from './workspace.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => entities[char]);
export const localized = (value, locale) => typeof value === 'object' && value ? value[locale] : (value ?? '');
export const sections = ['timeline', 'context', 'tasks', 'branch'];

function button(action, id, label, options = {}) {
  const { pressed, disabled, primary, name, arrow, className = '' } = options;
  const content = arrow ? `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="${arrow < 0 ? 'M10 15V5M5 10l5-5 5 5' : 'M10 5v10m-5-5 5 5 5-5'}"/></svg>` : escape(label);
  return `<button type="button" data-action="${action}" data-id="${escape(id)}" class="${primary ? 'primary ' : ''}${className}"
    ${pressed === undefined ? '' : `aria-pressed="${pressed}"`} ${disabled ? 'disabled' : ''}
    ${name ? `aria-label="${escape(name)}"` : ''} ${arrow ? `title="${escape(label)}"` : ''}>${content}</button>`;
}

function moves(t, action, id, index, total, title) {
  return [-1, 1].map(delta => {
    const label = t(delta < 0 ? 'earlier' : 'later');
    return button(action, id + ':' + delta, label, {
      disabled: index + delta < 0 || index + delta >= total, name: title + ' · ' + label,
      arrow: action === 'move-focus' ? delta : undefined
    });
  }).join('');
}

function disclosure(id, label, controls, context) {
  return `<details class="disclosure" data-disclosure="${id}">
    <summary aria-label="${escape(label + ' · ' + context)}">${label}</summary>
    <div class="actions">${controls}</div>
  </details>`;
}

function messageMeta(t, message) {
  return `<time datetime="${message.time}">${message.time}</time><strong>${t(message.role)}</strong>`;
}

function messageList({ t, read, fixture, scene, mode }) {
  return `<section id="timeline" class="panel" aria-labelledby="timeline-title" tabindex="-1">
    <div class="panel-head"><div><h2 id="timeline-title">${t('timeline')}</h2><p class="muted small">${t('history')}</p></div>
    <span class="pill">${read(fixture.fixture)}</span></div>
    <ol class="messages">${fixture.messages.map(message => {
      const bookmarked = scene.bookmarks.includes(message.id);
      const note = scene.notes[message.id];
      const focused = scene.focus.includes(message.topic);
      const topic = read(fixture.topics[message.topic]);
      const controls = button('bookmark', message.id, bookmarked ? t('bookmarked') : t('bookmark'), {
        pressed: bookmarked, name: t('bookmark') + ' · ' + message.time
      }) + button('note', message.id, t(note ? 'editNote' : 'note'), { name: t(note ? 'editNote' : 'note') + ' · ' + message.time })
        + (mode === 'integrated' ? button('new-task', message.id, t('taskFrom'), { name: t('taskFrom') + ' · ' + message.time }) : '');
      return `<li id="message-${message.id}" tabindex="-1" class="message ${focused ? 'is-focused' : ''}">
        <div class="message-meta">${messageMeta(t, message)}
          <span class="topic-tag">${message.topic} · ${topic}</span>
          ${focused ? `<span class="sr-only">${t('focusedMessage')}</span>` : ''}
          ${bookmarked ? `<span class="pill bookmark-tag">${t('bookmarked')}</span>` : ''}</div>
        <p>${read(message.text)}</p>
        ${disclosure(message.id, t('messageActions'), controls, message.time)}
        ${note ? `<p class="user-note"><strong>${t('note')}</strong> · ${escape(note)}</p>` : ''}</li>`;
    }).join('')}</ol>
  </section>`;
}

const positions = { A: [15, 52], B: [39, 24], C: [62, 74], D: [85, 39] };

function graph({ t, read, fixture, scene }, connected) {
  return `<div class="graph" role="group" aria-label="${t('graphLabel')}">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      ${scene.relations.map(({ id, from, to }) => {
        const [x1, y1] = positions[from];
        const [x2, y2] = positions[to];
        return `<line data-edge="${id}" class="${connected.includes(id) ? 'in-path' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
      }).join('')}
    </svg>
    ${Object.entries(positions).map(([id, [left, top]]) =>
      `<div style="position:absolute;left:${left}%;top:${top}%">${button('focus', id, id, {
        pressed: scene.focus.includes(id), name: id + ' · ' + read(fixture.topics[id]), className: 'node'
      })}</div>`).join('')}
  </div>`;
}

function returnedFindings({ t, read, fixture, scene }) {
  const returned = scene.branch.returned;
  if (!returned.length) return '';
  return `<section class="subsection"><h3>${t('returned')}</h3>
    <ul class="returned">${returned.map(id => `<li>${read(fixture.shift.findings[id])}</li>`).join('')}</ul></section>`;
}

function contextPanel(ctx) {
  const { t, read, fixture, scene, mode } = ctx;
  const { connected, missing } = pathConnections(scene.focus, scene.relations);
  const status = scene.focus.length < 2 ? 'short' : missing.length ? 'gap' : 'linked';
  const pathLabel = status === 'gap' ? t('gap') + ' · ' + missing.map(pair => pair.split('').join('–')).join(', ') : t(status === 'short' ? 'single' : 'linked');
  const side = Object.keys(fixture.topics).filter(id => !scene.focus.includes(id));
  return `<section id="context" class="panel" aria-labelledby="context-title" tabindex="-1">
    <div class="panel-head"><h2 id="context-title">${t('topics')}</h2></div>
    ${graph(ctx, connected)}
    <p class="small muted">${t('graphHint')}</p>
    <div class="graph-legend">${Object.entries(fixture.topics).map(([id, label]) => `<span class="topic-tag">${id} · ${read(label)}</span>`).join('')}</div>
    <div class="subsection">
      <h3>${t('focus')}</h3><p class="sequence" id="sequence">${scene.focus.join(' → ') || t('none')}</p>
      <p class="path-check" data-path="${status}">${pathLabel}</p>
      <ol class="priority">${scene.focus.map((id, index) => {
        const label = id + ' · ' + read(fixture.topics[id]);
        return `<li><span>${index + 1}. ${label}</span><div class="actions">
          ${moves(t, 'move-focus', id, index, scene.focus.length, label)}
          ${button('focus', id, t('remove'), { name: label + ' · ' + t('remove') })}</div></li>`;
      }).join('')}</ol>
      ${scene.focus.length ? '' : `<p class="small muted">${t('focusEmpty')}</p>`}
      <p class="small muted side-topics"><strong>${t('sideTopics')}</strong> ·
        ${side.map(id => id + ' ' + read(fixture.topics[id])).join(' / ') || t('none')}</p>
    </div>
    <div class="subsection">
      <div class="subhead"><h3>${t('edgeList')}</h3>${button('new-edge', '', t('addEdge'), { disabled: scene.relations.length >= 6 })}</div>
      <p class="small muted">${t('graphNote')}</p>
      ${scene.relations.length ? '' : `<p class="small muted">${t('edgeEmpty')}</p>`}
      <ul class="edges">${scene.relations.map(({ id, from, to, strength, note }) =>
        `<li class="edge" data-edge-row="${id}"><div><strong>${id}</strong>
          <span class="small muted">${from} ↔ ${to}</span><span class="pill">${t(strength)}</span>
          ${note ? `<p class="muted">${read(note)}</p>` : ''}</div><div class="actions">
          ${button('edit-edge', id, t('editEdge'), { name: t('editEdge') + ' · ' + id })}
          ${button('delete-edge', id, t('deleteEdge'), { name: t('deleteEdge') + ' · ' + id })}</div></li>`
      ).join('')}</ul>
    </div>
    ${mode === 'integrated' ? returnedFindings(ctx) : ''}
  </section>`;
}

function taskPanel({ t, read, scene, fixture, locale }) {
  const sourceLink = id => {
    const message = fixture.messages.find(item => item.id === id);
    return message ? button('message', id, t('openEvidence') + ' · ' + message.time) : '';
  };
  return `<section id="tasks" class="panel" aria-labelledby="tasks-title" tabindex="-1">
    <div class="panel-head"><div><h2 id="tasks-title">${t('tasks')}</h2><p class="muted small">${t('taskGuidance')}</p></div>
      ${button('new-task', '', t('addTask'), { primary: true })}</div>
    ${scene.tasks.length ? '' : `<p class="small muted">${t('emptyTasks')}</p>`}
    <ol class="tasks">${scene.tasks.map(({ id, title, status, evidence, detail }, index) => {
      const heading = localized(title, locale);
      const terminal = status === 'completed' || status === 'cancelled';
      const proposal = scene.proposal?.id === id ? scene.proposal : null;
      const controls = button('edit-task', id, t('editTask'))
        + moves(t, 'move-task', id, index, scene.tasks.length, heading) + sourceLink(evidence)
        + (terminal || proposal ? '' : button('propose', id, t('propose'), { disabled: Boolean(scene.proposal) }));
      return `<li class="task" data-task="${id}" data-status="${status}">
        <div class="task-top">
          <div class="task-title"><strong>${read(title)}</strong><span class="pill task-state">${t(status)}</span></div>
          ${button('status', id, t(terminal ? 'reopen' : 'complete'), { name: t(terminal ? 'reopen' : 'complete') + ' · ' + heading })}</div>
        ${detail ? `<p class="details muted">${read(detail)}</p>` : ''}
        ${disclosure(id, t('taskActions'), controls, heading)}
        ${proposal ? `<div class="callout"><strong>${t('proposal')}</strong><p>${t(status)} → ${t(proposal.status)}</p>
          <div class="actions">${button('confirm', id, t('confirm'), { primary: true })}${button('reject', id, t('reject'))}</div></div>` : ''}
      </li>`;
    }).join('')}</ol>
  </section>`;
}

function messageExcerpt({ t, read, fixture }, id, label, domId, caption = '') {
  const message = fixture.messages.find(item => item.id === id);
  return `<section id="${domId}" class="excerpt" tabindex="-1" aria-labelledby="${domId}-title">
    <h3 id="${domId}-title">${t(label)}</h3>
    ${message ? `${caption ? `<p class="excerpt-caption muted small">${caption}</p>` : ''}
      <div class="message-meta">${messageMeta(t, message)}<span class="topic-tag">${read(fixture.topics[message.topic])}</span></div>
      <p>${read(message.text)}</p>` : `<p class="muted">${t('noEvidence')}</p>`}
  </section>`;
}

function branchPanel(ctx) {
  const { t, read, fixture, scene, mode } = ctx;
  const shift = fixture.shift;
  const branch = scene.branch;
  return `<section id="branch" class="panel" aria-labelledby="branch-title" tabindex="-1">
    <div class="panel-head"><h2 id="branch-title">${t('branch')}</h2></div>
    ${mode === 'branch' ? `<p class="branch-goal"><strong>${t('goal')}</strong> · ${read(fixture.goal)}</p>
      ${messageExcerpt(ctx, shift.source, 'latestMessage', 'branch-source')}` : ''}
    <div class="callout">
      <p class="suggestion-label">${t(branch.decision === 'created' ? 'activeBranch' : 'suggested')}</p>
      <h3>${read(shift.title)}</h3><p class="muted">${read(shift.reason)}</p>
      ${mode === 'integrated' ? `<div class="actions">${button('message', shift.source, t('openEvidence'))}</div>` : ''}
      ${branch.decision === 'suggested' ? `<div class="actions">
        ${button('branch', 'created', t('createBranch'), { primary: true })}
        ${button('branch', 'continued', t('continue'))}
        ${button('branch', 'ignored', t('ignore'))}</div>` : ''}
      ${['continued', 'ignored'].includes(branch.decision) ? `<p class="decision">${t(branch.decision)}</p>` : ''}
      ${branch.decision === 'created' ? `<form id="findings-form" class="subsection"><p>${t('findings')}</p>
        <ul class="findings">${shift.findings.map((finding, index) => `<li>
          <label><input type="checkbox" name="finding" value="${index}" ${branch.returned.includes(index) ? 'checked disabled' : ''}>
          <span>${read(finding)} ${branch.returned.includes(index) ? `<span class="pill">${t('added')}</span>` : ''}</span></label></li>`
        ).join('')}</ul><div class="actions"><button type="submit" class="primary" disabled>${t('bringBack')}</button></div></form>` : ''}
    </div>
    ${mode === 'branch' ? returnedFindings(ctx) : ''}
  </section>`;
}

function overview({ t, read, fixture, scene }) {
  const done = scene.tasks.filter(task => task.status === 'completed').length;
  const blocked = scene.tasks.filter(task => task.status === 'blocked').length;
  const open = scene.tasks.filter(task => !['completed', 'cancelled'].includes(task.status)).length;
  return `<section class="overview" aria-label="${t('goal')}">
    <div class="goal"><span class="small muted">${t('goal')}</span><strong>${read(fixture.goal)}</strong></div>
    <div class="metric metric-done"><strong data-count="done">${done} / ${scene.tasks.length}</strong><span class="small muted">${t('doneCount')}</span></div>
    <div class="metric"><strong data-count="open">${open}</strong><span class="small muted">${t('openCount')}</span></div>
    <div class="metric metric-blocked"><strong data-count="blocked">${blocked}</strong><span class="small muted">${t('blockedCount')}</span></div>
  </section>`;
}

const panels = { timeline: messageList, context: contextPanel, tasks: taskPanel, branch: branchPanel };

export function renderWorkspace(ctx, { active, storageError, section, evidenceTask }) {
  const { t, read, mode, locale, scene } = ctx;
  const integrated = mode === 'integrated';
  let content;
  if (integrated) {
    content = `<nav class="section-nav" aria-label="${t('jump')}">
      ${sections.map(id => `<a href="#${id}" ${id === section ? 'aria-current="location"' : ''}>${t(id)}</a>`).join('')}
    </nav>${panels[section](ctx)}`;
  } else if (mode === 'relationships') {
    content = `<nav class="relationship-nav" aria-label="${t('jump')}">
      <a href="#context">${t('topics')}</a><a href="#timeline">${t('timeline')}</a>
    </nav><div class="columns relationship-layout">${contextPanel(ctx)}${messageList(ctx)}</div>`;
  } else if (mode === 'tasks') {
    const task = scene.tasks.find(item => item.id === evidenceTask && item.evidence) ?? scene.tasks.find(item => item.evidence);
    content = `<div class="columns task-layout">${taskPanel(ctx)}${messageExcerpt(ctx, task?.evidence, 'evidence', 'task-source', read(task?.title))}</div>`;
  } else {
    content = branchPanel(ctx);
  }
  return `<div class="scenario-bar"><div class="actions" role="group" aria-label="${t('scenario')}">
      ${Object.entries(scenarios).map(([id, value]) => button('scenario', id, localized(value.name, locale), { pressed: id === active })).join('')}
    </div></div>
  ${integrated || mode === 'tasks' ? overview(ctx) : ''}
  ${content}
  <footer class="workbench-footer"><p class="small muted" ${storageError ? 'role="alert"' : ''}>${t(storageError ? 'storageError' : 'local')}</p>${button('reset', '', t('reset'))}</footer>`;
}
