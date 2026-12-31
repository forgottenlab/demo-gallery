import { findDemo } from '../../assets/catalog.js';
import { mountDemo } from '../../assets/site.js';
import { readStorage, storageKey as intentKey } from '../intent-management/state.js';
import { searchBrief } from '../intent-management/search-view.js';
import { handoffSample } from '../intent-management/search.js';
import { conversations, fields, messages, modes, topic } from './example.js';
import { labels } from './labels.js';

const storageKey = 'demo-gallery:continuation:v1';
const search = new URLSearchParams(location.search).get('case') === 'search';
const sample = search && new URLSearchParams(location.search).get('fixture') === 'bc';
const steps = ['limit', 'handoff', 'linked', 'verify'];
const accessOptions = ['available', 'deleted', 'restricted'];
const fieldEntries = Object.entries(fields);
const indexedFields = fieldEntries.filter(([, field]) => field.source);
const originalMessages = Object.values(messages);
const references = findDemo('continuation').demo.relatedReferences;
const flow = document.getElementById('flow');
const concepts = document.getElementById('concept-content');
const conceptDetails = concepts.closest('details');
const reset = document.getElementById('reset');
const status = document.getElementById('status');

const defaults = () => ({
  stage: 'limit', mode: 'indexed', edits: {}, editing: false,
  source: 'authorization', access: 'available', node: 'I'
});

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || ![...steps, 'new'].includes(saved.stage) || !Object.hasOwn(modes, saved.mode)) return defaults();
    const validStage = saved.stage !== 'verify' || saved.mode === 'indexed';
    return {
      stage: validStage ? saved.stage : 'linked', mode: saved.mode,
      edits: Object.fromEntries(fieldEntries.flatMap(([key]) => {
        const value = saved.edits?.[key];
        return typeof value === 'string' ? [[key, value.slice(0, 320)]] : [];
      })),
      editing: saved.stage === 'handoff' && saved.mode !== 'reference' && saved.editing === true,
      source: indexedFields.some(([, field]) => field.source === saved.source) ? saved.source : 'authorization',
      access: accessOptions.includes(saved.access) ? saved.access : 'available',
      node: Object.hasOwn(conversations, saved.node) ? saved.node : 'I'
    };
  } catch {
    return defaults();
  }
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Keep the simulation usable in this tab when storage is unavailable.
  }
}

let state = restore();
let locale;
let copy;

const text = item => item[locale];
const chatName = node => `${copy.conversation} ${node}`;
const escape = value => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const button = (action, title, classes = '') => `<button type="button" data-action="${action}" class="${classes}">${title}</button>`;
const heading = (title, note) => `<header class="flow-heading"><h2 id="flow-title" tabindex="-1">${title}</h2><p class="muted">${note}</p></header>`;
const arrow = '<span class="diagram-arrow" aria-hidden="true">→</span>';

function identity(id, message) {
  return `<span class="source-id"><code>${id}</code>${message ? `<span aria-hidden="true">/</span><code>${message}</code>` : ''}</span>`;
}

function messageCard(message, showIdentity = false) {
  return `<div class="message-card ${message.role}"><div class="message-meta"><strong>${copy[message.role]}</strong>
    ${showIdentity ? identity(message.conversation, message.id) : ''}</div>
    <p>${text(message.text)}</p></div>`;
}

function limitView() {
  return `<div class="flow-grid entry-grid">
    <section class="original-chat" aria-labelledby="sample-title">
      <div class="chat-heading"><h2 id="sample-title">${chatName('I')} <span aria-hidden="true">·</span> ${text(topic)}</h2><span class="pill">${copy.scenario}</span></div>
      ${messageCard(messages.scope)}${messageCard(messages.reproduction)}
    </section>
    <div class="flow-side entry-side">
      ${heading(copy.limit, copy.limitNote)}
      <div class="actions entry-actions">${button('linked-start', copy.startLinked, 'primary')}${button('new', copy.startNew)}</div>
      <details class="limit-details small"><summary>${copy.limitTypes}</summary><p class="muted">${copy.limitDetails}</p></details>
    </div>
  </div>`;
}

function newView() {
  return `${heading(copy.newTitle, copy.newNote)}
    <div class="message-card assistant"><div class="message-meta"><strong>${copy.assistant}</strong></div><p>${copy.newBody}</p></div>
    <div class="actions flow-actions">${button('limit', copy.back)}</div>`;
}

function fieldValue(key, field) {
  if (!Object.hasOwn(state.edits, key)) return text(field.text);
  return state.edits[key].trim() ? escape(state.edits[key]) : `<span class="muted">${copy.empty}</span>`;
}

function summaryFields() {
  if (state.editing) return `<div class="fields summary-edit">${fieldEntries.map(([key, field]) => `
    <label>${text(field.label)}<textarea rows="2" maxlength="320" data-field="${key}">${escape(state.edits[key] ?? text(field.text))}</textarea></label>`).join('')}</div>`;
  return `<dl class="fields">${fieldEntries.map(([key, field]) => `<div><dt>${text(field.label)}
    ${Object.hasOwn(state.edits, key) ? `<span class="pill edited">${copy.edited}</span>` : ''}</dt>
    <dd class="field-value">${fieldValue(key, field)}</dd></div>`).join('')}</dl>`;
}

function indexList(interactive = false) {
  return `<ul class="source-list">${indexedFields.map(([, field]) => {
    const source = messages[field.source];
    const item = `<strong>${text(source.title)}</strong>${identity(source.conversation, source.id)}`;
    return interactive
      ? `<li><button type="button" class="source-button" data-source="${field.source}" aria-label="${copy.openSource} · ${text(source.title)}">${item}${arrow}</button></li>`
      : `<li>${item}</li>`;
  }).join('')}</ul>`;
}

function handoffView() {
  const options = Object.entries(modes).map(([id, mode]) => `<label class="mode">
    <input type="radio" name="handoff-mode" value="${id}" ${state.mode === id ? 'checked' : ''}>
    <span><strong>${text(mode.title)}</strong><span class="muted small">${text(mode.description)}</span></span></label>`).join('');
  return `${heading(copy.review, copy.reviewNote)}
    <div class="flow-grid content-grid handoff-grid">
      <div class="flow-side">
        <fieldset class="mode-picker"><legend>${copy.method}</legend>${options}</fieldset>
      </div>
      <section class="summary-sheet" aria-labelledby="review-summary">
        ${state.mode === 'reference' ? `<h3 id="review-summary">${copy.predecessor}</h3><p>${chatName('I')} ${identity(conversations.I.id)}</p><p class="muted">${copy.referenceOnly}</p>` : `
          <div class="sheet-heading"><h3 id="review-summary">${copy.workingSummary}</h3>${button('edit', state.editing ? copy.doneEditing : copy.edit, 'quiet')}</div>
          <p class="muted small">${copy.editNote}</p>${summaryFields()}
          ${state.mode === 'indexed' ? `<details class="index-preview small"><summary>${copy.sourceReferences}</summary><p class="muted">${copy.sourceReview}</p>${indexList()}</details>` : ''}`}
      </section>
      <div class="actions handoff-actions">${button('confirm', copy.confirm, 'primary')}${button('limit', copy.back)}</div>
    </div>`;
}

function linkedView() {
  return `${heading(copy.linked, copy.linkedNote)}
    <div class="flow-grid content-grid">
      <div class="flow-side successor">
        <div class="linked-name"><h3>${chatName('II')}</h3>${identity(conversations.II.id)}</div>
        <dl class="fields">
          <div><dt>${copy.predecessor}</dt><dd>${chatName('I')} ${identity(conversations.I.id)}</dd></div>
          <div><dt>${copy.currentTopic}</dt><dd>${text(topic)}</dd></div>
          <div><dt>${copy.method}</dt><dd>${text(modes[state.mode].title)}</dd></div>
        </dl>
        ${state.mode === 'indexed' ? `<div class="linked-index"><h3>${copy.sourceIndex}</h3><p class="small muted">${copy.sourceIndexNote}</p>${indexList(true)}</div>` : ''}
      </div>
      <section class="summary-sheet" aria-labelledby="inherited-title">
        <h3 id="inherited-title">${copy.inherited}</h3>
        ${state.mode === 'reference' ? `<p class="muted">${copy.referenceOnly}</p>` : summaryFields()}
        ${state.mode === 'summary' ? `<p class="muted small source-omitted">${copy.sourceOmitted}</p>` : ''}
      </section>
    </div>`;
}

function readSource({ conversation, id }) {
  if (state.access !== 'available') return null;
  return originalMessages.find(message => message.conversation === conversation && message.id === id) ?? null;
}

function sourceContent(message) {
  if (message) return messageCard(message, true);
  const note = { available: copy.missingNote, deleted: copy.deletedNote, restricted: copy.restrictedNote }[state.access];
  return `<div class="source-unavailable"><strong>${copy.unavailable}</strong><p>${note} ${copy.noEvidence}</p></div>`;
}

function verifyView() {
  const [key, field] = indexedFields.find(([, field]) => field.source === state.source);
  const source = messages[state.source];
  const original = readSource(source);
  const authorization = state.source === 'authorization';
  return `${heading(copy.verify, text(source.title))}
    <div class="flow-grid content-grid">
      <div class="flow-side summary-sheet">
        <h3>${copy.inheritedSummary}</h3>
        <div class="verify-summary"><strong>${text(field.label)}</strong><p class="field-value">${fieldValue(key, field)}</p>
          ${Object.hasOwn(state.edits, key) ? `<span class="pill edited">${copy.edited}</span>` : ''}</div>
        <div class="verify-index"><h3>${copy.relatedSource}</h3>${identity(source.conversation, source.id)}</div>
        <label for="source-access">${copy.sourceAccess}</label>
        <select id="source-access">${accessOptions.map(option => `<option value="${option}" ${state.access === option ? 'selected' : ''}>${copy[option]}</option>`).join('')}</select>
      </div>
      <section class="evidence-sheet" aria-labelledby="evidence-title">
        <h3 id="evidence-title">${copy.original}</h3>${sourceContent(original)}
        ${authorization && original ? `<div class="authorization"><h3>${copy.boundary}</h3><ul><li>${copy.commitAllowed}</li><li>${copy.pushNotAllowed}</li></ul></div>` : ''}
        ${authorization ? `<p class="small muted">${copy.authorizationNote}</p>` : ''}
      </section>
    </div>
    <div class="actions flow-actions">${button('back-linked', copy.backLinked)}</div>`;
}

function renderConcepts() {
  const current = conversations[state.node];
  const nodes = Object.entries(conversations).map(([node, chat]) => `<li><button type="button" data-node="${node}" aria-pressed="${node === state.node}">
    <strong>${chatName(node)}</strong>${identity(chat.id)}</button></li>`).join('');
  const layerNames = [copy.workingSummary, copy.sourceIndex, copy.evidence];
  const layers = layerNames.map((layer, i) => `<li><strong>${layer}</strong><p class="small muted">${copy.layerNotes[i]}</p></li>`).join('');
  concepts.innerHTML = `<div class="concept-grid">
    <section class="concept-part" aria-labelledby="chain-title">
      <h2 id="chain-title">${copy.chain}</h2><p class="small muted">${copy.chainNote}</p>
      <p class="topic-index"><span>${copy.topicIndex}</span><strong>${text(topic)}</strong></p>
      <ol class="chain-diagram">${nodes}</ol>
      <div class="chain-history"><h3>${chatName(state.node)} <span aria-hidden="true">·</span> ${copy.chainExample}</h3><p class="muted small">${text(current.detail)}</p>
        ${sourceContent(readSource(messages[current.source]))}</div>
      <p class="small muted">${copy.comparison}</p>
    </section>
    <section class="concept-part" aria-labelledby="layers-title">
      <h2 id="layers-title">${copy.layers}</h2>
      <ol class="layer-diagram">${layers}</ol><p class="small muted">${copy.layersNote}</p>
    </section>
  </div>`;
}

const views = { limit: limitView, new: newView, handoff: handoffView, linked: linkedView, verify: verifyView };

function render(keepDisclosure = false) {
  if (search) {
    document.querySelector('.flow-bar').hidden = true;
    conceptDetails.hidden = true;
    document.querySelector('.community').hidden = true;
    if (sample) {
      flow.innerHTML = searchBrief(handoffSample(), locale, true);
      return;
    }
    const saved = readStorage();
    flow.innerHTML = searchBrief(saved.persisted && !saved.warning ? saved.state.search : null, locale);
    return;
  }
  const activeStep = state.stage === 'new' ? 'limit' : state.stage;
  const progress = steps.indexOf(activeStep);
  const openDisclosure = keepDisclosure && flow.querySelector('details')?.open;
  document.querySelector('.flow-bar').setAttribute('aria-label', copy.steps);
  document.getElementById('flow-steps').innerHTML = steps.map((step, i) => `<li ${i === progress ? 'aria-current="step"' : ''}
    ${i < progress ? 'class="completed-step"' : ''}>${copy[step + 'Step']}</li>`).join('');
  reset.hidden = state.stage === 'limit' && state.mode === 'indexed' && !Object.keys(state.edits).length && state.node === 'I';
  flow.innerHTML = views[state.stage]();
  if (openDisclosure) flow.querySelector('details').open = true;
  if (conceptDetails.open) renderConcepts();
}

function moveTo(stage, focus = '#flow-title') {
  state.stage = stage;
  state.editing = false;
  save();
  render();
  flow.querySelector(focus)?.focus();
}

flow.addEventListener('click', ({ target }) => {
  const source = target.closest('[data-source]')?.dataset.source;
  if (source) {
    state.source = source;
    moveTo('verify');
    return;
  }
  switch (target.closest('[data-action]')?.dataset.action) {
    case 'new': moveTo('new'); break;
    case 'limit': moveTo('limit'); break;
    case 'linked-start': moveTo('handoff'); break;
    case 'confirm': moveTo('linked'); break;
    case 'back-linked': moveTo('linked', `[data-source="${state.source}"]`); break;
    case 'edit':
      state.editing = !state.editing;
      save();
      render();
      flow.querySelector(state.editing ? 'textarea' : '[data-action="edit"]').focus();
      break;
  }
});

flow.addEventListener('change', ({ target }) => {
  if (target.name === 'handoff-mode') {
    state.mode = target.value;
    if (state.mode === 'reference') state.editing = false;
    save();
    render();
    flow.querySelector('input:checked').focus({ preventScroll: true });
  }
  if (target.id === 'source-access') {
    state.access = target.value;
    save();
    render();
    flow.querySelector('#source-access').focus({ preventScroll: true });
    status.textContent = state.access === 'available' ? copy.available : `${copy.unavailable}. ${copy.noEvidence}`;
  }
});

flow.addEventListener('input', ({ target }) => {
  const key = target.dataset.field;
  if (!key) return;
  state.edits[key] = target.value;
  save();
});

conceptDetails.addEventListener('toggle', () => {
  if (conceptDetails.open) renderConcepts();
  else concepts.replaceChildren();
});

concepts.addEventListener('click', ({ target }) => {
  const node = target.closest('[data-node]')?.dataset.node;
  if (!node) return;
  state.node = node;
  reset.hidden = false;
  save();
  renderConcepts();
  concepts.querySelector(`[data-node="${node}"]`).focus({ preventScroll: true });
  status.textContent = `${chatName(node)}. ${text(conversations[node].detail)}`;
});

reset.addEventListener('click', () => {
  state = defaults();
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // The current tab can still reset.
  }
  conceptDetails.open = false;
  render();
  flow.querySelector('#flow-title').focus();
  status.textContent = copy.resetDone;
});

if (search && !sample) window.addEventListener('storage', event => {
  if (event.key === intentKey || event.key === null) render();
});

mountDemo(labels, language => {
  locale = language;
  copy = labels[locale];
  if (search) {
    document.getElementById('demo-intro').textContent = sample
      ? (locale === 'zh' ? '只读合成练习，独立于个人记录。未进行跨模型实验。' : 'Read-only exercise, independent of saved work. No cross-model test was run.')
      : locale === 'zh'
      ? '只读本浏览器保存的案例。没有调用模型或传输会话。'
      : 'Read-only snapshot from this browser. No model call or session transfer.';
  }
  const communityLinks = document.getElementById('community-links');
  const primaryReference = document.querySelector('main > .demo-reference');
  if (primaryReference) communityLinks.before(primaryReference);
  communityLinks.innerHTML = references.map(reference => `<li><a href="${reference.url}">${text(reference.label)}</a></li>`).join('');
  render(true);
});
