import { mountDemo } from '../../assets/site.js';
import { initialSearch, updateSearch } from './search.js';
import { caseNav, searchView, searchReset } from './search-view.js';
import { translations } from './labels.js';
import { change, initialState, prepareRevision, readStorage, storageKey, writeStorage } from './state.js';
import { context, renderApp, resetDialog, revisionDialog } from './views.js';

const app = document.getElementById('intent-app');
const search = new URLSearchParams(location.search).get('case') !== 'startup';
const dialog = document.getElementById('intent-dialog');
const status = document.getElementById('intent-notice');
let { state, warning, persisted } = readStorage();
let locale = 'en';
let draft;
let dialogReturn;

const t = key => translations[locale][key];
const view = () => context(state, translations, locale);

function focusKey(element) {
  if (element?.id) return { id: element.id };
  if (element?.dataset.action) return { action: element.dataset.action, item: element.dataset.id,
    detail: element.dataset.detail, finding: Boolean(element.closest('.intent-finding')) };
  return null;
}

function restoreFocus(key, fallback) {
  let control;
  if (key?.id) control = document.getElementById(key.id);
  if (key?.action) {
    const region = key.finding ? app.querySelector('.intent-finding') : app;
    const items = [...region.querySelectorAll('button[data-action]')].filter(element =>
      !element.disabled && element.dataset.action === key.action && element.dataset.id === key.item);
    control = items.find(element => element.dataset.detail === key.detail) ?? items[0];
  }
  const target = control ?? (fallback ? document.getElementById(fallback) : null);
  (target?.matches('details') ? target.querySelector('summary') : target)?.focus({ preventScroll: true });
}

function render() {
  const open = new Set(Array.from(app.querySelectorAll('details[data-keep][open]'), item => item.id));
  const selected = new Set(Array.from(app.querySelectorAll('#branch-form input:checked:not(:disabled)'), item => item.value));
  app.innerHTML = caseNav(locale, search) + (search
    ? searchView(state.search, locale, warning && t(warning)) : renderApp(view(), warning));
  for (const item of app.querySelectorAll('details[data-keep]')) item.open = open.has(item.id);
  const branchForm = app.querySelector('#branch-form');
  if (branchForm) {
    for (const input of branchForm.querySelectorAll('input:not(:disabled)')) input.checked = selected.has(input.value);
    updateBranchButton(branchForm);
  }
}

function updateBranchButton(form) {
  form.querySelector('[type="submit"]').disabled = !form.querySelector('input:checked:not(:disabled)');
}

function announce(key) {
  status.textContent = t(key);
}

function currentStorage() {
  if (warning === 'storageUnavailable') return state;
  const saved = readStorage();
  return saved.persisted || (persisted && saved.warning !== 'storageUnavailable') ? saved.state : state;
}

function dispatch(event, focus, fallback = 'finding-select') {
  const checkedState = ['accept', 'dismiss', 'propose', 'pause', 'decide', 'resume', 'dismissProposal', 'drift', 'align'].includes(event.type)
    ? currentStorage() : state;
  const result = change(checkedState, event);
  if (result.state !== checkedState && (event.type !== 'handle' || !result.draft)) {
    state = result.state;
    warning = writeStorage(state);
    persisted = !warning;
    render();
    if (result.notice === 'assessedNotice') app.querySelector('#task-impact').open = true;
    restoreFocus(focus, fallback);
  } else if (checkedState !== state) {
    ({ state, warning, persisted } = readStorage());
    render();
    restoreFocus(focus, fallback);
  }
  if (result.draft) showDialog(result.draft, focus);
  announce(result.notice);
}

function showDialog(proposal, focus) {
  draft = proposal;
  dialogReturn = focus;
  dialog.innerHTML = search ? searchReset(locale) : draft ? revisionDialog(view(), draft) : resetDialog(view());
  dialog.showModal();
}

function searchAction(control) {
  const action = control.dataset.search;
  if (action === 'reset') return showDialog(null, focusKey(control));
  const current = currentStorage();
  const stale = current.runId !== state.runId || JSON.stringify(current.search) !== JSON.stringify(state.search);
  state = current;
  if (!stale) {
    state.search = updateSearch(state.search, action, control.value);
    warning = writeStorage(state);
    persisted = !warning;
  }
  render();
  const focus = action === 'review' ? 'search-diff' : control.id;
  restoreFocus({ id: focus }, 'search-choices');
  if (action === 'review' || action === 'approve' || action === 'compare') {
    document.activeElement.scrollIntoView({ block: 'nearest' });
  }
  if (['step', 'finish'].includes(action) && matchMedia('(max-width: 820px)').matches) {
    const controls = app.querySelector('.search-controls .actions');
    if (controls.getBoundingClientRect().top > innerHeight / 3) controls.scrollIntoView({ block: 'start' });
  }
  if (stale) return announce('staleRevision');
  status.textContent = [
    app.querySelector('.search-events li:last-child')?.textContent,
    app.querySelector('.search-preview')?.innerText,
    app.querySelector('#search-acceptance').textContent,
    app.querySelector('#search-choices')?.textContent
  ].join(' ');
}

app.addEventListener('click', event => {
  const searchButton = event.target.closest('button[data-search]');
  if (searchButton) return searchAction(searchButton);
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, id, detail } = button.dataset;
  const focus = focusKey(button);
  if (action === 'reset') {
    showDialog(null, focus);
  } else if (action === 'prepare') {
    showDialog(prepareRevision(state), focus);
  } else {
    dispatch({ type: action, id, action: detail, step: detail === 'up' ? -1 : 1 }, focus,
      action === 'complete' ? 'task-impact' : 'finding-select');
  }
});

app.addEventListener('change', event => {
  if (event.target.matches('select[data-search]')) return searchAction(event.target);
  if (event.target.id === 'finding-select') {
    dispatch({ type: 'observe', id: event.target.value }, focusKey(event.target));
  } else if (event.target.form?.id === 'branch-form') {
    updateBranchButton(event.target.form);
  }
});

app.addEventListener('submit', event => {
  if (event.target.id !== 'branch-form') return;
  event.preventDefault();
  dispatch({ type: 'return', ids: new FormData(event.target).getAll('finding') }, null, 'branch-title');
});

dialog.addEventListener('click', event => {
  if (event.target.closest('[data-action="close"]')) dialog.close();
});

dialog.addEventListener('submit', event => {
  event.preventDefault();
  if (['reset-form', 'search-reset-form'].includes(event.target.id)) {
    const current = currentStorage();
    state = search ? { ...current, search: initialSearch() } : { ...initialState(), search: current.search };
    warning = writeStorage(state);
    persisted = !warning;
    dialog.close();
    for (const item of app.querySelectorAll('details[open]')) item.open = false;
    render();
    announce('resetNotice');
    return;
  }
  if (event.target.id !== 'revision-form') return;
  const result = change(currentStorage(), { type: 'confirm', draft, reason: new FormData(event.target).get('reason') });
  if (result.notice === 'staleRevision') {
    const error = dialog.querySelector('#dialog-error');
    error.hidden = false;
    error.textContent = t(result.notice);
    return;
  }
  state = result.state;
  warning = writeStorage(state);
  persisted = !warning;
  dialog.close();
  render();
  announce(result.notice);
});

dialog.addEventListener('close', () => restoreFocus(dialogReturn, 'finding-select'));

window.addEventListener('storage', event => {
  if (event.key !== storageKey && event.key !== null) return;
  const focus = focusKey(document.activeElement);
  ({ state, warning, persisted } = readStorage());
  render();
  if (!dialog.open) restoreFocus(focus);
});

mountDemo(translations, language => {
  locale = language;
  if (!search) document.getElementById('demo-intro').textContent = locale === 'zh'
    ? '对照指针式 Goal 与已批准意图，区分运行状态与治理状态，并确认任何修订。'
    : 'Compare a pointer Goal with the approved intent, distinguish runtime from governance, and confirm any revision.';
  status.textContent = '';
  render();
});
