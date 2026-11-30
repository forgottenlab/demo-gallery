import { mountDemo } from '../../assets/site.js';
import { labels } from './labels.js';
import { responseSteps, sampleFor } from './samples.js';
import { observeFollow } from './follow.js';
import { createStream } from './stream.js';

const byId = id => document.getElementById(id);
const viewport = byId('transcript');
const turns = byId('turns');
const prompt = byId('prompt');
const follow = byId('follow');
const scenario = byId('scenario');
const slider = byId('speed');
const presets = [...byId('presets').querySelectorAll('[data-speed]')];
const diagnostics = byId('diagnostics');
const diagnosticsToggle = byId('diagnostics-toggle');
const appearance = byId('theme');
let locale = 'en';
let activeTurn;
let diagnosticsTimer;
const metricRows = new Map();
const transitionItems = byId('transitions');

const t = key => labels[locale][key];
const rateText = value => `${value} ${t('rateUnit')}`;
const text = (element, value) => {
  if (element.textContent !== value) element.textContent = value;
};
const setUnavailable = (id, unavailable) => byId(id).setAttribute('aria-disabled', String(unavailable));

const reader = observeFollow(viewport, byId('transcript-content'), renderFollow);
const stream = createStream(({ phase }) => {
  reader.layout();
  if (phase) {
    renderGeneration();
    if (phase !== 'idle') text(byId('announcement'), t(phase));
  }
});

function renderFollow() {
  const state = byId('follow-state');
  state.dataset.state = reader.state;
  text(state, t(reader.state));
}

function renderGeneration() {
  const indicator = byId('generation');
  indicator.dataset.phase = stream.phase;
  text(indicator, t(stream.phase));
  setUnavailable('send', stream.running);
  setUnavailable('stop', !stream.running);
  setUnavailable('regenerate', !activeTurn || stream.running);
}

function renderSpeed() {
  slider.value = stream.speed;
  slider.setAttribute('aria-valuetext', rateText(stream.speed));
  text(byId('speed-value'), rateText(stream.speed));
  for (const preset of presets) {
    preset.setAttribute('aria-pressed', String(Number(preset.dataset.speed) === stream.speed));
  }
}

function describeTransition({ from, to, reason, source }) {
  const steps = from ? `${from.toUpperCase()} → ${to.toUpperCase()}` : to.toUpperCase();
  const input = source ? ` (${t(source)})` : '';
  return `${steps} · ${t(reason)}${input}`;
}

function renderDiagnostics() {
  if (diagnostics.hidden) return;
  const { scrollTop, scrollHeight, clientHeight, distance, nearBottom } = reader.metrics();
  const values = {
    preference: t(reader.enabled ? 'enabled' : 'off'),
    state: reader.state.toUpperCase(),
    phase: t(stream.phase),
    configured: rateText(stream.speed),
    measured: stream.rate === null ? '—' : rateText(stream.rate),
    scrollTop: `${Math.round(scrollTop)} px`,
    scrollHeight: `${scrollHeight} px`,
    clientHeight: `${clientHeight} px`,
    distance: `${Math.round(distance)} px`,
    nearBottom: t(nearBottom ? 'yes' : 'no'),
    transition: describeTransition(reader.history[0]),
    interaction: t(reader.lastSource) || '—'
  };
  for (const [key, value] of Object.entries(values)) {
    if (!metricRows.has(key)) {
      const row = append(byId('metrics'), 'div');
      row.dataset.metric = key;
      metricRows.set(key, [append(row, 'dt'), append(row, 'dd')]);
    }
    const [term, data] = metricRows.get(key);
    text(term, t(key) || key);
    text(data, value);
  }
  reader.history.forEach((entry, index) => {
    const row = transitionItems.children[index] ?? append(transitionItems, 'li');
    text(row, describeTransition(entry));
  });
  while (transitionItems.children.length > reader.history.length) transitionItems.lastElementChild.remove();
}

function stopDiagnostics() {
  clearInterval(diagnosticsTimer);
  diagnosticsTimer = undefined;
}

function syncDiagnostics() {
  diagnostics.hidden = !diagnosticsToggle.checked;
  stopDiagnostics();
  if (!diagnostics.hidden && !document.hidden) {
    renderDiagnostics();
    diagnosticsTimer = setInterval(renderDiagnostics, 250);
  }
}

function append(parent, name, className, value) {
  const element = document.createElement(name);
  if (className) element.className = className;
  if (value) element.textContent = value;
  parent.append(element);
  return element;
}

function begin(turn, reason) {
  turn.reply?.remove();
  const reply = append(turn.item, 'article', 'stream-assistant');
  turn.reply = reply;
  reply.lang = locale === 'zh' ? 'zh-CN' : 'en';
  append(reply, 'span', 'stream-speaker', t('assistant'));
  const { summary, blocks } = sampleFor(scenario.value, locale);
  const preparationTitle = t('preparation');
  const body = append(reply, 'div', 'stream-response');
  const steps = [];
  if (summary) {
    steps.push({
      characters: Array.from(summary),
      createTarget() {
        const prepare = document.createElement('section');
        prepare.className = 'stream-preparation';
        body.before(prepare);
        append(prepare, 'h3', '', preparationTitle);
        return append(prepare, 'p');
      }
    });
  }
  steps.push({ phase: 'streaming' }, ...responseSteps(body, blocks, reader.preserveAbove));
  reader.start(turn.item, reason);
  stream.start(steps);
}

byId('composer').addEventListener('submit', event => {
  event.preventDefault();
  if (stream.running) return;
  const message = prompt.value.trim();
  if (!message) {
    prompt.focus({ preventScroll: true });
    return;
  }
  byId('empty-transcript').hidden = true;
  const item = append(turns, 'li', 'stream-turn');
  const user = append(item, 'header', 'stream-user');
  append(user, 'span', 'stream-speaker', t('user'));
  const messageText = append(user, 'p', '', message);
  messageText.dir = 'auto';
  prompt.value = '';
  activeTurn = { item };
  begin(activeTurn, 'newTurn');
});

byId('sample').addEventListener('click', () => {
  prompt.value = t('samplePrompt');
  prompt.focus();
});
byId('stop').addEventListener('click', () => stream.stop());
byId('regenerate').addEventListener('click', () => {
  if (activeTurn && !stream.running) begin(activeTurn, 'retry');
});
byId('jump').addEventListener('click', () => reader.jump());
follow.checked = reader.enabled;
follow.addEventListener('change', () => reader.setPreference(follow.checked));

function updateSpeed(speed) {
  stream.setSpeed(speed);
  renderSpeed();
}

byId('presets').addEventListener('click', event => {
  const preset = event.target.closest('button[data-speed]');
  if (preset) updateSpeed(Number(preset.dataset.speed));
});
slider.addEventListener('input', () => updateSpeed(slider.valueAsNumber));
diagnosticsToggle.addEventListener('change', syncDiagnostics);
document.addEventListener('visibilitychange', syncDiagnostics);
window.addEventListener('pagehide', stopDiagnostics);
window.addEventListener('pageshow', syncDiagnostics);

function renderAppearance() {
  document.body.dataset.appearance = appearance.checked ? 'light' : 'dark';
}

appearance.addEventListener('change', renderAppearance);
byId('reset').addEventListener('click', () => {
  activeTurn = undefined;
  stream.reset();
  turns.replaceChildren();
  byId('empty-transcript').hidden = false;
  prompt.value = '';
  scenario.value = 'plain';
  diagnosticsToggle.checked = false;
  appearance.checked = false;
  syncDiagnostics();
  renderAppearance();
  updateSpeed(75);
  reader.reset();
  text(byId('announcement'), t('resetDone'));
});

mountDemo(labels, nextLocale => {
  locale = nextLocale;
  prompt.placeholder = t('placeholder');
  transitionItems.setAttribute('aria-label', t('transitionLog'));
  renderAppearance();
  renderFollow();
  renderGeneration();
  renderSpeed();
  renderDiagnostics();
});
