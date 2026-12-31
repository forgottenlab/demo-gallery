import { readFileSync } from 'node:fs';
import { deepStrictEqual } from 'node:assert';
import { validateCatalog } from '../assets/catalog.js';
import { acceptance, baseline, coverage, exclusions, handoffSample, initialSearch, recordFor, replay, updateSearch, validSearch } from '../demos/intent-management/search.js';
import { searchBrief, searchView } from '../demos/intent-management/search-view.js';
import { translations } from '../demos/intent-management/labels.js';
import { authorization, intents } from '../demos/intent-management/scenario.js';
import { active, change, governance, initialState, legacyStorageKey, prepareRevision, readStorage, storageKey, writeStorage } from '../demos/intent-management/state.js';
import { context, renderApp } from '../demos/intent-management/views.js';

const store = new Map();
globalThis.localStorage = {
  getItem: key => store.has(key) ? store.get(key) : null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key)
};

let failed = 0;
const assert = (condition, message) => {
  if (!condition) {
    failed += 1;
    console.error('FAIL', message);
  }
};
const at = '2026-12-02T08:00:00.000Z';
const goal = state => active(state).intent;
const apply = (state, event, time = at) => change(state, event, time);

validateCatalog();

const en = translations.en;
const zh = translations.zh;
assert(Object.keys(en).join() === Object.keys(zh).join(), 'English and Chinese label keys match');
for (const [key, value] of Object.entries(en)) assert(value && zh[key], `empty label ${key}`);
for (const key of ['govAwaiting', 'pauseFailedBanner', 'pointerLimits', 'sourcesNote', 'approvedLock']) {
  assert(/\p{Script=Han}/u.test(zh[key]), `Chinese copy missing for ${key}`);
}
for (const key of ['pauseFailedBanner', 'pauseUnknownBanner', 'pauseUnconfirmedBanner', 'pauseRequestedBanner']) {
  assert(en[key].includes('stays Active'), key);
  assert(!en[key].includes('Paused'), key);
  assert(zh[key].includes('进行中'), key);
  assert(!zh[key].includes('已暂停'), key);
}
assert(en.pauseConfirmedBanner.includes('Paused') && en.pauseConfirmedBanner.includes('not a live Codex'), 'confirmed pause copy');
assert(en.pointerObjective.includes('v{version}') && !en.pointerObjective.includes(intents.investigate.goal.en), 'pointer is not a second objective');
assert(en.sourcesNote.includes('do not mean') && zh.sourcesNote.includes('并不表示'), 'sources are not an endorsement');
assert(en.boundaries.includes('unverified') && zh.boundaries.includes('尚未验证'), 'conditional pause stays unverified');
assert(en.boundaries.includes('not observed Codex behavior') && zh.boundaries.includes('不是实测到的 Codex 行为'), 'simulation is not observed Codex behavior');
assert(en.boundaries.includes('must not display runtime as stopped') && zh.boundaries.includes('不得把运行状态显示为已停止'), 'unconfirmed pause stays active');
assert(en.pointerLimits.includes('unverified workflow convention') && en.pointerLimits.includes('not claimed to be more reliable than a direct Goal'), 'pointer is an unverified convention');
assert(en.pointerLimits.includes('not a Codex authorization mechanism') && zh.pointerLimits.includes('不是 Codex 的授权机制'), 'task file is not authorization');
assert(zh.pointerLimits.includes('不声称它比直接保存目标的 Goal 更可靠'), 'Chinese pointer limit stays accurate');
assert(!en.governanceTitle.includes('Native-first') && en.governanceIntro.length < 160, 'primer stays short');

const readme = {
  en: readFileSync(new URL('../README.md', import.meta.url), 'utf8'),
  zh: readFileSync(new URL('../README.zh-CN.md', import.meta.url), 'utf8')
};
for (const text of Object.values(readme)) {
  for (const needle of ['figure-5.svg', 'figure-5.png', 'figure-3.svg', 'figure-4.svg', storageKey, 'intent_governance.mjs', 'intent_management.py']) {
    assert(text.includes(needle), `docs missing ${needle}`);
  }
}
assert(!readme.en.includes('Show all topics') && !readme.zh.includes('显示全部主题'), 'show-all control is undocumented');
assert(readme.en.includes('Select that same node again') && readme.zh.includes('再点同一节点'), 'topic map clears by selecting again');
assert(readme.en.includes('not claimed to be more reliable than a direct Goal') && readme.zh.includes('不声称它比直接保存目标的 Goal 更可靠'), 'readme keeps the pointer limit');
assert(readme.en.includes('not a Codex authorization mechanism') && readme.zh.includes('不是 Codex 的授权机制'), 'readme keeps the task-file limit');
assert(readme.en.includes('not observed Codex behavior') && readme.zh.includes('不是实测到的 Codex 行为'), 'readme keeps the simulation limit');

const started = initialState();
assert(governance(started) === 'confirmed' && started.runtime === 'active' && goal(started) === 'investigate', 'initial layers');
assert(prepareRevision(started).target === 'chart', 'existing revision still proposes the chart');
assert(prepareRevision(started, 'counter', undefined, '1:counter').target === 'measurement', 'linked reassessment proposes measurement');

let state = apply(started, { type: 'propose', id: 'counter' }).state;
assert(governance(state) === 'reassessment' && state.runtime === 'active' && state.versions.length === 1, 'proposal does not stop or retarget');
assert(apply(state, { type: 'pause', action: 'confirmed' }).state === state, 'pause cannot be confirmed before it is requested');
state = apply(state, { type: 'pause', action: 'requested' }).state;
assert(governance(state) === 'pauseRequested' && state.runtime === 'active', 'request leaves runtime active');
for (const result of ['failed', 'unknown', 'unconfirmed']) {
  state = apply(state, { type: 'pause', action: result }).state;
  assert(state.runtime === 'active' && state.pauseLatch === false && governance(state) === 'pauseRequested', result);
}
const priorities = [...state.priorities];
state = apply(state, { type: 'priority', id: 'hypothesis' }).state;
assert(goal(state) === 'investigate' && state.priorities.includes('hypothesis'), 'findings can be appended while a decision is pending');
state = apply(state, { type: 'pause', action: 'confirmed' }).state;
assert(state.runtime === 'paused' && governance(state) === 'awaiting', 'only a confirmed pause latches runtime');
assert(JSON.stringify(state.versions[0]) === JSON.stringify(started.versions[0]), 'approved version is untouched');
const kept = apply(state, { type: 'decide', action: 'keep' });
assert(kept.notice === 'keptNotice' && goal(kept.state) === 'investigate' && kept.state.runtime === 'active' && kept.state.proposal === null, 'keep resumes the same objective');

state = apply(apply(started, { type: 'propose', id: 'counter' }).state, { type: 'pause', action: 'requested' }).state;
state = apply(state, { type: 'pause', action: 'confirmed' }).state;
const feasibility = apply(state, { type: 'decide', action: 'feasibility' }).state;
assert(goal(feasibility) === 'investigate' && feasibility.runtime === 'active', 'feasibility keeps the intent and resumes');
assert(feasibility.taskImpacts.attribution.status === 'review' && feasibility.taskImpacts.timing.status === 'review', 'linked tasks are reassessed');
assert(authorization.en.startsWith('Inspect fictional fixtures'), 'authorization text stays the standing limit');

state = apply(apply(started, { type: 'propose', id: 'counter' }).state, { type: 'pause', action: 'requested' }).state;
state = apply(state, { type: 'pause', action: 'confirmed' }).state;
const investigation = apply(state, { type: 'decide', action: 'investigate' }).state;
assert(investigation.runtime === 'paused' && goal(investigation) === 'investigate', 'a side investigation leaves the pause and the intent');
assert(investigation.investigations.length === 1 && investigation.investigations[0].id === 'premeasure', 'one separate investigation');
const again = apply(investigation, { type: 'decide', action: 'investigate' });
assert(again.notice === 'staleProposal' && again.state === investigation, 'a resolved proposal cannot be chosen again');
const resumed = apply(investigation, { type: 'resume' }).state;
assert(resumed.runtime === 'active' && goal(resumed) === 'investigate', 'resume is separate from the investigation');

state = apply(started, { type: 'propose', id: 'counter' }).state;
const draft = apply(state, { type: 'decide', action: 'revise' });
assert(draft.notice === 'draftOpened' && draft.state === state && draft.draft.target === 'measurement', 'revision opens a comparison without writing it');
const approved = apply(state, { type: 'pause', action: 'requested' }).state;
const paused = apply(approved, { type: 'pause', action: 'confirmed' }).state;
const revised = apply(paused, { type: 'confirm', draft: draft.draft, reason: 'Matched sample' }, '2026-12-02T09:00:00.000Z');
assert(revised.notice === 'confirmedNotice', revised.notice);
assert(goal(revised.state) === 'measurement' && revised.state.versions.length === 2, 'approval writes the next version');
assert(revised.state.versions[0].intent === 'investigate' && revised.state.versions[1].origin === 'approved', 'old intent and the decision remain');
assert(revised.state.versions[1].reason === 'Matched sample' && revised.state.runtime === 'paused', 'revision does not resume a paused marker');
assert(revised.state.proposal === null && governance(revised.state) === 'confirmed', 'live governance returns to the new confirmed intent');
assert(revised.state.decisions.at(-1).decision === 'revise', 'revision decision is recorded');
const pausedHtml = renderApp(context(revised.state, translations, 'en'), '');
const pausedBanner = pausedHtml.match(/id="pause-result"[^>]*>([^<]+)/)[1];
assert(pausedBanner.includes('remains Paused') && !pausedBanner.includes('Active'), pausedBanner);
assert(apply(revised.state, { type: 'resume' }).state.runtime === 'active', 'resume after revision');

const proposed = apply(started, { type: 'propose', id: 'counter' }).state;
const chartDraft = prepareRevision(proposed);
const charted = apply(proposed, { type: 'confirm', draft: chartDraft, reason: 'Handoff' }).state;
assert(goal(charted) === 'chart' && charted.proposal.status === 'stale' && charted.proposal.from === 1, 'an older reassessment becomes stale');
const staleIntent = goal(charted);
const staleVersion = charted.versions.length;
for (const choice of ['keep', 'feasibility', 'investigate', 'revise', 'archive']) {
  const result = apply(charted, { type: 'decide', action: choice });
  assert(result.notice === 'staleProposal' && result.state === charted, `stale ${choice}`);
}
assert(goal(charted) === staleIntent && charted.versions.length === staleVersion, 'stale proposal does not overwrite the newer intent');
const forged = { ...chartDraft, target: 'measurement' };
assert(apply(charted, { type: 'confirm', draft: forged }).notice === 'staleRevision', 'an old comparison cannot be confirmed');
assert(apply(charted, { type: 'pause', action: 'confirmed' }).notice === 'staleProposal' && charted.runtime === 'active', 'stale pause cannot stop runtime');
const dismissed = apply(charted, { type: 'dismissProposal' }).state;
assert(dismissed.proposal === null && goal(dismissed) === 'chart', 'dismissing a stale proposal keeps the newer intent');

state = apply(apply(started, { type: 'propose', id: 'counter' }).state, { type: 'decide', action: 'archive' }).state;
assert(state.archived && state.runtime === 'paused' && governance(state) === 'archived' && goal(state) === 'investigate', 'archive pauses without completing the objective');
assert(state.runtime !== 'complete', 'archive is not Complete');
assert(apply(state, { type: 'confirm', draft: prepareRevision(state) }).notice === 'archivedLocked', 'archived intent cannot be revised');
assert(apply(state, { type: 'propose', id: 'counter' }).notice === 'archivedLocked', 'archived task does not take a new proposal');

const blocked = apply(started, { type: 'handle', id: 'marker', action: 'reassess' }).state;
assert(blocked.taskImpacts.repeat.status === 'blocked' && goal(blocked) === 'investigate', 'existing reassessment still blocks only the linked task');
const moved = apply(apply(blocked, { type: 'propose', id: 'counter' }).state, { type: 'confirm', draft: prepareRevision(apply(blocked, { type: 'propose', id: 'counter' }).state, 'counter', undefined, '1:counter'), reason: '' }).state;
assert(moved.taskImpacts.repeat.status === 'blocked', 'a new intent does not clear an earlier blocker');

const observed = apply(started, { type: 'observe', id: 'marker' }).state;
const suggestion = observed.suggestions[0];
const accepted = apply(observed, { type: 'accept', id: suggestion.id, action: 'reassess' }).state;
assert(goal(accepted) === 'investigate' && accepted.taskImpacts.timing.status === 'review', 'guardian acceptance still does not change intent');
const ordered = apply(started, { type: 'move', id: 'marker', step: -1 }).state;
assert(ordered.priorities[0] === 'marker' && goal(ordered) === 'investigate', 'priority order remains independent');

const drifted = apply(started, { type: 'drift' }).state;
assert(drifted.pointerDrift && goal(drifted) === 'investigate' && drifted.runtime === 'active', 'pointer drift does not change intent or runtime');
assert(apply(drifted, { type: 'align' }).state.pointerDrift === false, 'drift can be cleared');

assert(writeStorage(charted) === '', 'storage write');
assert(readStorage().state.proposal.status === 'stale' && active(readStorage().state).intent === 'chart', 'storage round-trip');
store.set(legacyStorageKey, JSON.stringify({ selected: 'scope', priorities: ['trend'] }));
assert(active(readStorage().state).intent === 'chart', 'legacy v1 storage is not read');
store.set(storageKey, '{"versions":[{"number":1,"intent":"investigate"}]}');
const invalid = readStorage();
assert(invalid.warning === 'storageInvalid' && goal(invalid.state) === 'investigate' && invalid.state.priorities.includes('report'), 'invalid v2 storage resets to the sample');

for (const locale of ['en', 'zh']) {
  let viewState = started;
  for (const event of [
    { type: 'propose', id: 'counter' },
    { type: 'pause', action: 'requested' },
    { type: 'pause', action: 'failed' },
    { type: 'pause', action: 'unknown' },
    { type: 'drift' }
  ]) viewState = apply(viewState, event).state;
  const html = renderApp(context(viewState, translations, locale), '');
  assert(!html.includes('undefined'), `missing label in ${locale}`);
  assert(html.includes('data-runtime="active"') && html.includes('data-governance="pauseRequested"'), locale);
  assert(html.includes('data-runtime-paused="false"'), locale);
  const pointer = html.match(/id="pointer-goal"[^>]*>([^<]+)/)[1];
  const target = html.match(/id="pointer-target"[^>]*>([^<]+)/)[1];
  assert(pointer !== target && !pointer.includes(target), `pointer duplicates the intent in ${locale}`);
}

const figure = readFileSync(new URL('../docs/intent-management/figure-5.svg', import.meta.url), 'utf8');
const [, width, height] = figure.match(/viewBox="0 0 (\d+) (\d+)"/);
const png = readFileSync(new URL('../docs/intent-management/figure-5.png', import.meta.url));
assert(png.readUInt32BE(16) === Number(width) * 2 && png.readUInt32BE(20) === Number(height) * 2, 'figure 5 PNG is 2x the SVG');
assert(figure.includes('Browser simulation. This is a convention, not a runtime guarantee.'), 'figure caption stays short');
for (const beat of ['Only a pointer', 'not a second copy', 'One approved record', 'Failed assumption', 'Reassessment proposed', 'Pause requested', 'Unconfirmed, failed, or unknown', 'Never shown as stopped', 'Confirmed pause', 'Keep the objective', 'Reassess feasibility', 'Separate investigation', 'Approve a revision', 'Archive']) {
  assert(figure.includes(beat), `figure 5 missing ${beat}`);
}
for (const retired of ['budget-limited', 'Blocked', 'Complete', 'not a Codex experiment', 'not claimed to be more reliable', 'task file']) {
  assert(!figure.includes(retired), `figure 5 still reads like a glossary: ${retired}`);
}
for (const name of ['figure-3.svg', 'figure-3.png', 'figure-4.svg', 'figure-4.png']) {
  readFileSync(new URL(`../docs/intent-management/${name}`, import.meta.url));
}

for (const [scenario, strategy, writer, correct, consistent] of [
  ['A', 'text', 2, true, true], ['A', 'id', 2, true, true],
  ['B', 'text', 1, false, false], ['B', 'id', 3, true, true],
  ['C', 'text', 1, true, false], ['C', 'id', 3, true, true]
]) {
  let s = { ...initialSearch(), scenario, strategy };
  const full = replay(updateSearch(s, 'finish'));
  assert(full.writerLatency === full.writer.returned - full.writer.sent, 'writer duration');
  assert(full.writeDelay === full.writer.returned - full.active.sent, 'delay from active input');
  assert(full.latency === full.latest.returned - full.latest.sent, 'speed uses latest response');
  if (!consistent) assert(full.writerLatency > 200 && full.fast && full.writeDelay === 200, 'three distinct clocks');
  const ids = scenario === 'A' ? '1221' : '123321';
  for (const id of ids) {
    s = updateSearch(s, 'step');
    assert(validSearch(s) && String(replay(s).events.at(-1).request.id) === id, 'send and receive order');
    const partial = replay(s);
    if (!partial.writer) assert(partial.writerLatency == null && partial.writeDelay == null && partial.latency == null, 'no future measurements');
    else assert(partial.writerLatency === partial.writer.returned - partial.writer.sent, 'step writer timing');
  }
  const r = replay(s);
  deepStrictEqual(r, full, 'stepping and full replay must agree');
  assert(r.done && r.fast && r.latency === 120 && r.writer.id === writer, scenario + strategy);
  assert(r.correct === correct && r.consistent === consistent, 'content vs writer ' + scenario + strategy);
  assert(r.events.at(-1).accepted === !consistent && r.active === r.latest, 'last reply decision');
  assert(updateSearch(s, 'approve').revision === 1, 'approval requires review');
}

const race = updateSearch(initialSearch(), 'finish');
for (const action of ['keep', 'skip', 'reject']) {
  const choice = updateSearch(race, action);
  assert(choice.revision === 1 && choice.saved.length === Number(action === 'keep'), action);
}
const review = updateSearch(updateSearch(updateSearch(race, 'keep'), 'reject'), 'review');
for (const action of ['later', 'cancel', 'decline']) {
  const choice = updateSearch(review, action);
  assert(choice.revision === 1 && choice.saved.length === 1 && validSearch(choice), action);
}
const approvedSearch = updateSearch(review, 'approve');
assert(approvedSearch.revision === 2 && approvedSearch.rejected && acceptance(approvedSearch) === 'pending', 'revision invalidates history');
const lateSave = updateSearch(updateSearch(updateSearch(race, 'review'), 'approve'), 'keep');
assert(lateSave.saved[0].runRevision === 1 && acceptance(lateSave) === 'pending', 'late save cannot relabel a run');
const recheck = updateSearch(approvedSearch, 'finish');
assert(acceptance(recheck) === 'fail' && replay(recheck).fast, 'fast wrong reply fails revised check');
const candidate = updateSearch(approvedSearch, 'compare');
assert(acceptance(candidate) === 'pending', 'unsaved replay');
const checked = updateSearch(candidate, 'keep');
assert(acceptance(checked) === 'pass' && checked.saved.length === 2, 'current evidence counts');
assert(exclusions(baseline, checked).join() === 'revision,build,conditions,missing', 'baseline exclusions');
assert(exclusions(recordFor(checked.saved[0]), checked).includes('writer'), 'wrong writer excluded');
assert(acceptance(updateSearch(checked, 'scenario', 'C')) === 'pending', 'other scenario cannot count');
const control = updateSearch(updateSearch(approvedSearch, 'scenario', 'C'), 'finish');
assert(acceptance(control) === 'fail' && replay(control).correct, 'identical content cannot satisfy identity');
const failedRun = updateSearch(control, 'keep');
assert(acceptance(failedRun) === 'fail' && failedRun.saved.length === 2, 'failed writer retained without passing');
deepStrictEqual(exclusions(recordFor(failedRun.saved.at(-1)), failedRun), ['writer']);
const statuses = s => coverage(s).map(row => row.status);
const series = (s, ...actions) => actions.reduce((state, action) => updateSearch(state, action), s);
const repeated = updateSearch(initialSearch(), 'scenario', 'C');
const early = series(repeated, 'finish', 'reject', 'keep', 'review', 'approve');
const late = series(repeated, 'finish', 'reject', 'review', 'approve', 'keep');
deepStrictEqual(early.saved.map(r => [r.runRevision, r.savedRevision]), [[1, 1]]);
deepStrictEqual(late.saved.map(r => [r.runRevision, r.savedRevision]), [[1, 2]]);
deepStrictEqual(exclusions(recordFor(early.saved[0]), early), exclusions(recordFor(late.saved[0]), late));
assert([early, late].every(s => acceptance(s) === 'pending' && validSearch(s)), 'same acceptance after either order');
assert(!searchBrief(early, 'en').includes('Saved during Rev'), 'same revision shown once');
for (const view of [searchBrief, searchView]) {
  assert(view(late, 'en').includes('Saved during Rev 2') && view(late, 'zh').includes('保存于 Rev 2'), 'late provenance');
}
const sampleState = handoffSample();
deepStrictEqual(sampleState, series(late, 'compare', 'keep'));
deepStrictEqual(statuses(sampleState), ['noRecord', 'noRecord', 'pass']);
deepStrictEqual(statuses(series(late, 'compare')), ['noRecord', 'noRecord', 'unsaved']);
deepStrictEqual(statuses(failedRun), ['noRecord', 'noRecord', 'fail']);
deepStrictEqual(statuses(initialSearch()), ['noRecord', 'noRecord', 'noRecord']);
deepStrictEqual(statuses(updateSearch(sampleState, 'strategy', 'text')), ['noRecord', 'noRecord', 'noRecord']);
const switched = updateSearch(sampleState, 'scenario', 'B');
const back = updateSearch(switched, 'scenario', 'C');
deepStrictEqual([sampleState, switched, back].map(acceptance), ['pass', 'pending', 'pass']);
deepStrictEqual(statuses(switched), statuses(sampleState));
deepStrictEqual(series(back, 'finish', 'keep').saved, sampleState.saved);
assert(!searchBrief(switched, 'en').includes('Next case to verify'), 'no implicit tasks');
assert(searchBrief(sampleState, 'en', true).includes('Next case to verify · B'), 'exercise scope');
const oldSample = structuredClone(sampleState);
for (const item of oldSample.saved) delete item.savedRevision;
writeStorage({ ...started, search: oldSample });
const oldSearch = readStorage().state.search;
deepStrictEqual(oldSearch, oldSample);
deepStrictEqual(series(oldSearch, 'finish', 'keep').saved, oldSample.saved);
assert(searchBrief(oldSearch, 'en').includes('Save revision unknown') && acceptance(oldSearch) === 'pass', 'legacy provenance');
assert(!validSearch({ ...late, saved: [{ ...late.saved[0], savedRevision: 3 }] }), 'invalid future save');
const sixth = readFileSync(new URL('../docs/intent-management/figure-6.svg', import.meta.url), 'utf8');
const image = readFileSync(new URL('../docs/intent-management/figure-6.png', import.meta.url));
const dimensions = sixth.match(/viewBox="0 0 (\d+) (\d+)"/);
assert(image.readUInt32BE(16) === dimensions[1] * 2 && image.readUInt32BE(20) === dimensions[2] * 2, 'figure 6 at 2x');
const sample = replay(control);
for (const time of [baseline.latency, sample.latency, sample.writeDelay, sample.writerLatency]) {
  assert(sixth.includes(`${time} ms`), 'figure 6 matches replay timings');
}
for (const doc of Object.values(readme)) {
  assert(['figure-6.svg', 'figure-6.png', 'demos/intent-management/?case=search', '20555046', '20546497', '20516892', '20519158'].every(term => doc.includes(term)), 'figure 6 links and credits');
}
writeStorage({ ...started, search: checked });
const restored = readStorage().state;
assert(acceptance(restored.search) === 'pass' && restored.search.revision === 2 && goal(restored) === 'investigate', 'restore isolated cases');
for (const lang of ['en', 'zh']) {
  const brief = searchBrief(restored.search, lang);
  assert(['80 ms', 'R1', 'R3', 'Verifier', 'lab.keep', '8f5665e', 'Revision 2'].every(word => brief.includes(word)), 'handoff ' + lang);
  assert(!brief.includes('undefined') && !searchView(review, lang, '').includes('undefined'), 'localized search ' + lang);
}
const legacy = { ...started };
delete legacy.search;
writeStorage(legacy);
assert(readStorage().state.runId === started.runId && readStorage().state.search.revision === 1, 'pre-search v2');
writeStorage({ ...started, search: { ...checked, decision: 'cancel' } });
assert(readStorage().warning === 'storageInvalid' && readStorage().state.search.revision === 1, 'inconsistent approval');

if (failed) {
  console.error(`${failed} assertion(s) failed`);
  process.exit(1);
}
console.log('intent governance checks passed');
