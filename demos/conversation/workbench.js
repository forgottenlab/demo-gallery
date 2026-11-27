import { mountDemo } from '../../assets/site.js';
import { translations } from './labels.js';
import { scenarios } from './scenarios.js';
import { defaults, loadWorkspace, move, pairId, persist, statuses, strengths } from './workspace.js';
import { escape, localized, renderWorkspace, sections } from './views.js';

const root = document.getElementById('workbench');
const dialog = document.getElementById('dialog');
const notice = document.getElementById('notice');
const mode = document.body.dataset.demo;
let { state, storageError } = loadWorkspace();
let locale = 'en';
let evidenceTask = '';
let renderedScenario;

const t = key => translations[locale][key];
const fixture = () => scenarios[state.active];
const scene = () => state.scenes[state.active];
const read = value => localized(value, locale);
const sectionFromUrl = () => {
  const hash = location.hash.slice(1);
  return sections.includes(hash) ? hash : 'timeline';
};
let section = sectionFromUrl();

function render() {
  const open = new Set(renderedScenario === state.active
    ? Array.from(root.querySelectorAll('details[open]'), details => details.dataset.disclosure) : []);
  root.innerHTML = renderWorkspace({ t, read: value => escape(read(value)), fixture: fixture(), scene: scene(), locale, mode },
    { active: state.active, storageError, section, evidenceTask });
  root.querySelectorAll('details[data-disclosure]').forEach(details => { details.open = open.has(details.dataset.disclosure); });
  renderedScenario = state.active;
}

function switchSection(next) {
  if (mode !== 'integrated' || next === section) return false;
  section = next;
  history.pushState(null, '', '#' + next);
  return true;
}

function findControl(action, id) {
  const control = Array.from(root.querySelectorAll('button[data-action]')).find(button =>
    button.dataset.action === action && button.dataset.id === id && !button.disabled);
  const disclosure = control?.closest('details');
  if (disclosure) disclosure.open = true;
  return control;
}

function update(focus, message = 'updated', reset = false) {
  if (reset) renderedScenario = undefined;
  storageError = !persist(reset ? null : state);
  render();
  notice.textContent = t(message);
  if (focus) {
    const [action, id, fallback] = focus;
    (findControl(action, id) ?? document.getElementById(fallback))?.focus({ preventScroll: true });
  }
}

const input = (name, label, value, options = '') =>
  `<label>${t(label)}<input name="${name}" value="${escape(value)}" ${options}></label>`;
const textarea = (name, label, value, max) =>
  `<label>${t(label)}<textarea name="${name}" maxlength="${max}">${escape(value)}</textarea></label>`;
function select(name, label, selected, options) {
  return `<label>${t(label)}<select name="${name}">${options.map(([id, text]) =>
    `<option value="${id}" ${selected === id ? 'selected' : ''}>${escape(text)}</option>`).join('')}</select></label>`;
}

function openForm(title, fields, onSave, submit = 'save') {
  dialog.innerHTML = `<form>
    <h2 id="dialog-title">${t(title)}</h2>${fields}
    <p class="small" role="alert" id="form-error" hidden></p>
    <div class="actions"><button type="button" data-close>${t('cancel')}</button><button type="submit" class="primary">${t(submit)}</button></div>
  </form>`;
  const form = dialog.querySelector('form');
  form.querySelector('[data-close]').onclick = () => dialog.close();
  form.onsubmit = event => {
    event.preventDefault();
    const result = onSave(new FormData(form));
    if (typeof result === 'string') {
      const error = dialog.querySelector('#form-error');
      error.hidden = false;
      error.textContent = t(result);
      return;
    }
    dialog.close();
    update(result.focus, result.message, result.reset);
    if (result.scrollTo) {
      const target = findControl(result.focus[0], result.focus[1]);
      target?.scrollIntoView({ block: 'nearest' });
    }
  };
  dialog.showModal();
}

function noteForm(id) {
  openForm('editNote', textarea('note', 'note', scene().notes[id], 600) + `<p class="small muted">${t('noteHelp')}</p>`, data => {
    const note = data.get('note').trim();
    if (note) scene().notes[id] = note;
    else delete scene().notes[id];
    return { focus: ['note', id, 'timeline'] };
  });
}

function topicOptions() {
  return Object.entries(fixture().topics).map(([id, text]) => [id, id + ' · ' + read(text)]);
}

function relationForm(id) {
  const relations = scene().relations;
  const existing = relations.find(edge => edge.id === id);
  const topics = topicOptions();
  const available = ['AB', 'AC', 'AD', 'BC', 'BD', 'CD'].find(pair => !relations.some(edge => edge.id === pair));
  const [from, to] = existing ? [existing.from, existing.to] : available;
  const fields = select('from', 'endpoint1', from, topics) + select('to', 'endpoint2', to, topics)
    + select('strength', 'strength', existing?.strength ?? 'medium', strengths.map(value => [value, t(value)]))
    + textarea('note', 'description', read(existing?.note), 400);
  openForm(existing ? 'editEdge' : 'addEdge', fields, data => {
    const first = data.get('from');
    const second = data.get('to');
    if (first === second) return 'edgeSame';
    const pair = pairId(first, second);
    if (relations.some(edge => edge.id === pair && edge !== existing)) return 'edgeDuplicate';
    const note = data.get('note').trim();
    const edge = { id: pair, from: pair[0], to: pair[1], strength: data.get('strength'), note: note === read(existing?.note) ? existing?.note ?? '' : note };
    if (existing) relations[relations.indexOf(existing)] = edge;
    else relations.push(edge);
    return { focus: ['edit-edge', pair, 'context'] };
  });
}

function taskForm(existing, source = '') {
  const fields = input('title', 'taskTitle', read(existing?.title), 'required maxlength="120"')
    + textarea('detail', 'taskDetail', read(existing?.detail), 400)
    + select('status', 'taskStatus', existing?.status ?? 'pending', statuses.map(id => [id, t(id)]))
    + select('evidence', 'evidence', existing?.evidence ?? source, [
      ['', t('noEvidence')], ...fixture().messages.map(message => [message.id, message.time + ' · ' + read(message.text)])
    ]);
  openForm(existing ? 'editTask' : 'addTask', fields, data => {
    const title = data.get('title').trim();
    if (!title) return 'requiredText';
    const detail = data.get('detail').trim();
    const id = existing?.id ?? ('t' + scene().nextTask++);
    const task = {
      id,
      title: title === read(existing?.title) ? existing.title : title,
      detail: detail === read(existing?.detail) ? existing?.detail ?? '' : detail,
      status: data.get('status'),
      evidence: data.get('evidence')
    };
    if (existing) {
      setStatus(existing, task.status);
      Object.assign(existing, task);
    } else {
      scene().tasks.push(task);
    }
    if (source) switchSection('tasks');
    return { focus: [existing ? 'edit-task' : 'status', id, 'tasks'], scrollTo: Boolean(source) };
  });
}

function setStatus(task, status) {
  if (scene().proposal?.id === task.id && task.status !== status) scene().proposal = null;
  task.status = status;
}

function toggle(items, value) {
  const index = items.indexOf(value);
  if (index === -1) items.push(value);
  else items.splice(index, 1);
}

function reorder(eventAction, value, items, getId, fallback) {
  const [id, step] = value.split(':');
  move(items, items.findIndex(item => getId(item) === id), Number(step));
  const index = items.findIndex(item => getId(item) === id);
  const delta = index + Number(step);
  const direction = delta < 0 || delta >= items.length ? -Number(step) : Number(step);
  update([eventAction, id + ':' + direction, fallback]);
}

const proposed = { pending: 'inProgress', inProgress: 'awaiting', awaiting: 'completed', blocked: 'monitoring', monitoring: 'awaiting' };

root.addEventListener('click', event => {
  const link = event.target.closest('.section-nav a');
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    if (switchSection(link.hash.slice(1))) {
      render();
      root.querySelector('.section-nav [aria-current]')?.focus({ preventScroll: true });
    }
    return;
  }
  const control = event.target.closest('button[data-action]');
  if (!control) return;
  const { action, id } = control.dataset;
  const current = scene();
  const task = current.tasks.find(item => item.id === id);
  switch (action) {
    case 'scenario':
      if (state.active !== id) evidenceTask = '';
      state.active = id;
      break;
    case 'bookmark': toggle(current.bookmarks, id); break;
    case 'note': return noteForm(id);
    case 'focus': toggle(current.focus, id); return update([action, id, 'context']);
    case 'move-focus': return reorder(action, id, current.focus, item => item, 'context');
    case 'new-edge': return relationForm();
    case 'edit-edge': return relationForm(id);
    case 'delete-edge':
      current.relations = current.relations.filter(edge => edge.id !== id);
      return update(['new-edge', '', 'context']);
    case 'new-task': return taskForm(null, id);
    case 'edit-task': return taskForm(task);
    case 'move-task': return reorder(action, id, current.tasks, item => item.id, 'tasks');
    case 'status':
      setStatus(task, ['completed', 'cancelled'].includes(task.status) ? 'pending' : 'completed');
      break;
    case 'message': {
      if (mode === 'tasks') {
        evidenceTask = control.closest('[data-task]').dataset.task;
        render();
      } else if (switchSection('timeline')) {
        render();
      }
      const message = document.getElementById(mode === 'tasks' ? 'task-source' : 'message-' + id);
      message.focus();
      message.scrollIntoView({ block: 'nearest' });
      return;
    }
    case 'propose':
      if (current.proposal) return;
      current.proposal = { id, status: proposed[task.status] };
      return update(['confirm', id, 'tasks']);
    case 'confirm':
      setStatus(task, current.proposal.status);
      return update(['propose', id, 'tasks']);
    case 'reject':
      current.proposal = null;
      return update(['propose', id, 'tasks']);
    case 'branch':
      current.branch.decision = id;
      return update(['', '', 'branch']);
    case 'reset':
      return openForm('reset', `<p>${t('resetHelp')}</p>`, () => {
        state = defaults();
        evidenceTask = '';
        return { focus: ['scenario', state.active, 'main'], message: 'resetDone', reset: true };
      }, 'reset');
    default: return;
  }
  update([action, id, 'main']);
});

root.addEventListener('change', event => {
  const form = event.target.closest('#findings-form');
  if (form) form.querySelector('[type=submit]').disabled = !form.querySelector('input:checked:not(:disabled)');
});

root.addEventListener('submit', event => {
  if (event.target.id !== 'findings-form') return;
  event.preventDefault();
  const selected = new FormData(event.target).getAll('finding').map(Number);
  scene().branch.returned.push(...selected);
  update(['', '', 'branch']);
});

window.addEventListener('hashchange', () => {
  if (mode !== 'integrated' || location.hash === '#main') return;
  const next = sectionFromUrl();
  if (next !== section) {
    section = next;
    render();
  }
});

window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  const previous = state.active;
  ({ state, storageError } = loadWorkspace());
  if (previous !== state.active) evidenceTask = '';
  render();
});

mountDemo(translations, language => {
  locale = language;
  render();
});
