import { initialSearch, validSearch } from './search.js';
import { branchFindings, findings, intents, recommendations, revisionImpact, separateInvestigation, tasks, topics } from './scenario.js';

export const storageKey = 'demo-gallery:intent-management:v2';
export const legacyStorageKey = 'demo-gallery:intent-management:v1';
export const modes = ['explore', 'balanced', 'execute'];
export const runtimeStates = ['active', 'paused'];
export const pauseResults = ['none', 'requested', 'unconfirmed', 'failed', 'unknown', 'confirmed'];
export const decisionKinds = ['keep', 'feasibility', 'investigate', 'revise', 'archive'];
export const active = state => state.versions.at(-1);
export const getFinding = id => Object.hasOwn(findings, id) ? findings[id] : branchFindings[id];
const knownFinding = id => Object.hasOwn(findings, id) || Object.hasOwn(branchFindings, id);
const impacts = ['review', 'blocked'];
const handling = ['continue', 'defer', 'branch'];
const suggestionStates = ['pending', 'accepted', 'dismissed', 'superseded'];
const events = ['priority', 'reorder', 'continue', 'defer', 'branch', 'returned', 'accepted', 'dismissed', 'reassess', 'complete', 'propose', 'pause', 'decide', 'resume', 'drift', 'align'];
const origins = ['initial', 'approved'];
const proposalStatuses = ['open', 'stale'];
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const pauseNext = {
  none: ['requested'],
  requested: ['unconfirmed', 'failed', 'unknown', 'confirmed'],
  unconfirmed: ['requested', 'failed', 'unknown', 'confirmed'],
  failed: ['requested', 'unconfirmed', 'unknown', 'confirmed'],
  unknown: ['requested', 'unconfirmed', 'failed', 'confirmed'],
  confirmed: []
};

export function governance(state) {
  if (state.archived) return 'archived';
  const proposal = state.proposal;
  if (proposal?.status === 'open') {
    if (proposal.pause === 'confirmed') return 'awaiting';
    if (proposal.pause !== 'none') return 'pauseRequested';
    return 'reassessment';
  }
  return 'confirmed';
}

// A linked reassessment of the failed attribution proposes the measurement intent.
// The existing review button still toggles the chart deliverable.
export function revisionTarget(intent, evidence, linked) {
  if (linked && evidence === 'counter' && intent !== 'measurement') return 'measurement';
  if (intent === 'investigate') return 'chart';
  return 'investigate';
}

export function initialState() {
  return {
    search: initialSearch(),
    runId: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
    selected: 'clarify',
    mode: 'balanced',
    guardian: true,
    priorities: ['report', 'marker'],
    dispositions: {},
    suggestions: [],
    branch: null,
    returned: [],
    assessments: [],
    taskImpacts: {},
    completed: [],
    activity: [],
    versions: [{ number: 1, intent: 'investigate', evidence: 'authorization', reason: '', time: null, origin: 'initial' }],
    runtime: 'active',
    pauseLatch: false,
    proposal: null,
    decisions: [],
    investigations: [],
    archived: null,
    pointerDrift: false
  };
}

function runtimeHolds(state) {
  if (!runtimeStates.includes(state.runtime) || state.runtime !== (state.pauseLatch ? 'paused' : 'active')) return false;
  if (state.archived) return state.pauseLatch === true && state.proposal === null;
  const proposal = state.proposal;
  if (!proposal) return true;
  const current = active(state).number;
  if (proposal.status === 'open' && proposal.from !== current) return false;
  if (proposal.status === 'stale' && proposal.from >= current) return false;
  if (proposal.pause === 'confirmed') return state.pauseLatch === true;
  return state.pauseLatch === false;
}

function isStoredState(state) {
  if (!object(state) || typeof state.runId !== 'string' || !state.runId || !Object.hasOwn(findings, state.selected) ||
      !modes.includes(state.mode) || typeof state.guardian !== 'boolean' || typeof state.pauseLatch !== 'boolean' ||
      typeof state.pointerDrift !== 'boolean' || !Array.isArray(state.versions) || !state.versions.length ||
      !runtimeHolds(state)) return false;
  const { priorities, dispositions, suggestions, branch, returned, assessments, taskImpacts, completed, activity, versions,
    proposal, decisions, investigations, archived } = state;
  const isTime = time => typeof time === 'string' && Number.isFinite(Date.parse(time));
  const validVersion = index => Number.isInteger(index) && index >= 1 && index <= versions.length;
  const unique = list => list.length === new Set(list).size;
  const hasTask = key => Object.hasOwn(tasks, key);
  const validProposal = proposal === null || object(proposal) && proposal.id === proposal.from + ':' + proposal.evidence &&
    validVersion(proposal.from) && knownFinding(proposal.evidence) && proposalStatuses.includes(proposal.status) &&
    pauseResults.includes(proposal.pause);
  return Array.isArray(versions) && versions.length > 0 && validProposal &&
    versions.every((item, index) => item?.number === index + 1 && Object.hasOwn(intents, item.intent) &&
      knownFinding(item.evidence) && origins.includes(item.origin) &&
      (item.time === null && index === 0 || isTime(item.time)) &&
      typeof item.reason === 'string' && item.reason.length <= 300) &&
    Array.isArray(priorities) && unique(priorities) && priorities.every(knownFinding) &&
    object(dispositions) && Object.entries(dispositions).every(([id, action]) => knownFinding(id) && handling.includes(action)) &&
    (branch === null || branch === 'trend') &&
    Array.isArray(returned) && unique(returned) && returned.every(id => branch && Object.hasOwn(branchFindings, id)) &&
    Array.isArray(suggestions) && unique(suggestions.map(item => item?.id)) &&
    suggestions.every(item => item && Object.hasOwn(recommendations, item.finding) && validVersion(item.version) &&
      item.id === item.finding + ':' + item.version && suggestionStates.includes(item.status) &&
      (item.status !== 'pending' || item.version === active(state).number)) &&
    Array.isArray(assessments) && assessments.every(item => item && Object.hasOwn(findings, item.finding) && validVersion(item.version)) &&
    object(taskImpacts) && Object.entries(taskImpacts).every(([id, item]) => hasTask(id) && item &&
      impacts.includes(item.status) && knownFinding(item.evidence) && validVersion(item.version)) &&
    Array.isArray(completed) && unique(completed) && completed.every(hasTask) &&
    Array.isArray(activity) && activity.every(item => item && events.includes(item.kind) &&
      (item.kind === 'complete' ? hasTask(item.subject) : knownFinding(item.subject)) &&
      validVersion(item.version) && isTime(item.time)) &&
    Array.isArray(decisions) && unique(decisions.map(item => item?.id)) &&
    decisions.every(item => item && typeof item.id === 'string' && decisionKinds.includes(item.decision) &&
      knownFinding(item.evidence) && validVersion(item.from) && validVersion(item.resultVersion) &&
      pauseResults.includes(item.pause) && isTime(item.time)) &&
    Array.isArray(investigations) && unique(investigations.map(item => item?.id)) &&
    investigations.every(item => item?.id === separateInvestigation.id && knownFinding(item.evidence) &&
      validVersion(item.from) && isTime(item.time)) &&
    (archived === null || object(archived) && validVersion(archived.version) && knownFinding(archived.evidence) && isTime(archived.time));
}

export function readStorage() {
  let raw;
  try {
    raw = localStorage.getItem(storageKey);
  } catch {
    return { state: initialState(), warning: 'storageUnavailable' };
  }
  if (raw === null) return { state: initialState(), warning: '' };
  try {
    const state = JSON.parse(raw);
    if (isStoredState(state)) {
      if (state.search === undefined) state.search = initialSearch();
      if (!validSearch(state.search)) {
        state.search = initialSearch();
        return { state, warning: 'storageInvalid', persisted: true };
      }
      return { state, warning: '', persisted: true };
    }
  } catch {
    // Recover malformed or outdated data with the sample defaults.
  }
  return { state: initialState(), warning: 'storageInvalid' };
}

export function writeStorage(state) {
  try {
    if (state) localStorage.setItem(storageKey, JSON.stringify(state));
    else localStorage.removeItem(storageKey);
    return '';
  } catch {
    return 'storageUnavailable';
  }
}

export function recommendation(state, finding) {
  if (finding === 'scope' && active(state).intent === 'chart') return undefined;
  return Object.hasOwn(recommendations, finding) ? recommendations[finding][state.mode] : undefined;
}

export function prepareRevision(state, evidence, suggestion, proposalId) {
  const from = active(state);
  const resolved = knownFinding(evidence) ? evidence : from.intent === 'investigate' ? 'scope' : 'report';
  return {
    runId: state.runId,
    from: from.number,
    target: revisionTarget(from.intent, resolved, Boolean(proposalId)),
    evidence: resolved,
    suggestion,
    proposalId
  };
}

const unchanged = (state, notice = 'noChange') => ({ state, notice });

function isArchiveBlocked(state, event) {
  if (!state.archived) return false;
  const { type } = event;
  if (['propose', 'pause', 'decide', 'resume', 'confirm', 'drift', 'align'].includes(type)) return true;
  if (type === 'handle' && event.action === 'review') return true;
  if (type === 'accept') {
    const suggestion = state.suggestions.find(item => item.id === event.id);
    return Boolean(suggestion) && recommendation(state, suggestion.finding) === 'review';
  }
  return false;
}

export function change(state, event, time = new Date().toISOString()) {
  if (isArchiveBlocked(state, event)) return unchanged(state, 'archivedLocked');
  const { type, id } = event;
  const version = active(state).number;
  if (type === 'decide' && event.action === 'revise') {
    const proposal = state.proposal;
    if (!proposal || proposal.status !== 'open' || proposal.from !== version) return unchanged(state, 'staleProposal');
    return { state, notice: 'draftOpened', draft: prepareRevision(state, proposal.evidence, undefined, proposal.id) };
  }

  const next = structuredClone(state);
  const record = (kind, subject, atVersion = version) => next.activity.push({ kind, subject, version: atVersion, time });
  const queueSuggestion = finding => {
    const key = finding + ':' + version;
    if (next.guardian && recommendation(next, finding) && !next.suggestions.some(item => item.id === key)) {
      next.suggestions.push({ id: key, finding, version, status: 'pending' });
    }
  };
  const applyImpacts = (map, evidence, atVersion) => {
    for (const [task, status] of Object.entries(map)) {
      // A new goal cannot restore a missing fixture or erase the earlier blocker.
      if (next.taskImpacts[task]?.status !== 'blocked') next.taskImpacts[task] = { status, evidence, version: atVersion };
    }
  };
  const reassessFinding = finding => {
    const impact = getFinding(finding).impact;
    if (!Object.keys(impact).length || next.assessments.some(item => item.finding === finding && item.version === version)) return false;
    next.assessments.push({ finding, version });
    applyImpacts(impact, finding, version);
    return true;
  };
  const remember = (decision, evidence, pause, fromVersion, resultVersion) => {
    next.decisions.push({
      id: (next.decisions.length + 1) + ':' + decision + ':' + fromVersion,
      from: fromVersion, evidence, decision, pause, time, resultVersion
    });
  };

  function handle(action, finding) {
    if (action === 'review') return { state: next, notice: 'draftOpened', draft: prepareRevision(next, finding, type === 'accept' ? id : undefined) };
    if (action === 'reassess') {
      if (!reassessFinding(finding)) return { state: next, notice: 'noChange' };
    } else if (!handling.includes(action) || next.dispositions[finding] === action || (action === 'branch' && (finding !== 'trend' || next.branch))) {
      return { state: next, notice: 'noChange' };
    } else {
      next.dispositions[finding] = action;
      if (action === 'branch') next.branch = finding;
    }
    record(action, finding);
    return { state: next, notice: action === 'reassess' ? 'assessedNotice' : 'savedNotice' };
  }

  switch (type) {
    case 'observe': {
      if (!Object.hasOwn(findings, id)) return unchanged(state);
      next.selected = id;
      queueSuggestion(id);
      return { state: next, notice: 'findingOpen' };
    }
    case 'mode':
      if (!modes.includes(id) || id === state.mode) return unchanged(state);
      next.mode = id;
      break;
    case 'guardian':
      next.guardian = !state.guardian;
      queueSuggestion(next.selected);
      break;
    case 'priority':
      if (!knownFinding(id) || (Object.hasOwn(branchFindings, id) && !state.returned.includes(id))) return unchanged(state);
      next.priorities = next.priorities.includes(id) ? next.priorities.filter(item => item !== id) : [...next.priorities, id];
      record('priority', id);
      break;
    case 'move': {
      const from = next.priorities.indexOf(id);
      const to = from + event.step;
      if (from < 0 || ![-1, 1].includes(event.step) || to < 0 || to >= next.priorities.length) return unchanged(state);
      [next.priorities[from], next.priorities[to]] = [next.priorities[to], next.priorities[from]];
      record('reorder', id);
      break;
    }
    case 'handle':
      if (!Object.hasOwn(findings, id)) return unchanged(state);
      return handle(event.action, id);
    case 'accept':
    case 'dismiss': {
      const suggestion = next.suggestions.find(item => item.id === id);
      if (!suggestion || suggestion.status !== 'pending' || suggestion.version !== version) return unchanged(state, 'staleSuggestion');
      if (!next.guardian) return unchanged(state);
      const action = recommendation(next, suggestion.finding);
      if (type === 'accept' && action !== event.action) return unchanged(state, 'staleSuggestion');
      suggestion.status = type === 'accept' ? 'accepted' : 'dismissed';
      record(suggestion.status, suggestion.finding);
      return type === 'accept' ? handle(action, suggestion.finding) : { state: next, notice: 'dismissedNotice' };
    }
    case 'return': {
      if (!state.branch || !Array.isArray(event.ids)) return unchanged(state);
      const returned = [...new Set(event.ids)].filter(item => Object.hasOwn(branchFindings, item) && !state.returned.includes(item));
      if (!returned.length) return unchanged(state);
      for (const item of returned) {
        next.returned.push(item);
        next.priorities.push(item);
        record('returned', item);
      }
      break;
    }
    case 'complete':
      if (!Object.hasOwn(tasks, id) || tasks[id].progress === 'completed' || state.completed.includes(id) || state.taskImpacts[id]) return unchanged(state);
      next.completed.push(id);
      record('complete', id);
      break;
    case 'propose': {
      if (id !== 'counter' || state.proposal) return unchanged(state, state.proposal?.status === 'stale' ? 'staleProposal' : 'noChange');
      next.proposal = { id: version + ':' + id, from: version, evidence: id, status: 'open', pause: 'none' };
      record('propose', id);
      return { state: next, notice: 'reassessmentProposed' };
    }
    case 'pause': {
      const proposal = next.proposal;
      if (!proposal || proposal.status !== 'open' || proposal.from !== version) return unchanged(state, 'staleProposal');
      const result = event.action;
      if (!pauseNext[proposal.pause]?.includes(result)) return unchanged(state);
      proposal.pause = result;
      // Failed, unknown, unconfirmed, and requested pauses never latch the runtime marker.
      next.pauseLatch = result === 'confirmed';
      next.runtime = next.pauseLatch ? 'paused' : 'active';
      record('pause', proposal.evidence);
      return { state: next, notice: 'pause' + result[0].toUpperCase() + result.slice(1) + 'Notice' };
    }
    case 'decide': {
      const proposal = next.proposal;
      if (!proposal || proposal.status !== 'open' || proposal.from !== version) return unchanged(state, 'staleProposal');
      const choice = event.action;
      if (!['keep', 'feasibility', 'investigate', 'archive'].includes(choice)) return unchanged(state);
      const evidence = proposal.evidence;
      const pause = proposal.pause;
      if (choice === 'feasibility') {
        if (reassessFinding(evidence)) record('reassess', evidence);
      }
      if (choice === 'keep' || choice === 'feasibility') {
        if (next.pauseLatch) {
          next.pauseLatch = false;
          next.runtime = 'active';
          record('resume', evidence);
        }
      } else if (choice === 'investigate') {
        if (!next.investigations.some(item => item.id === separateInvestigation.id)) {
          next.investigations.push({ id: separateInvestigation.id, evidence, from: version, time });
        }
      } else {
        next.archived = { version, evidence, time };
        next.pauseLatch = true;
        next.runtime = 'paused';
      }
      remember(choice, evidence, pause, proposal.from, version);
      next.proposal = null;
      record('decide', evidence);
      const notice = { keep: 'keptNotice', feasibility: 'feasibilityNotice', investigate: 'investigationNotice', archive: 'archiveNotice' }[choice];
      return { state: next, notice };
    }
    case 'resume':
      if (!state.pauseLatch || state.proposal?.status === 'open') return unchanged(state);
      next.pauseLatch = false;
      next.runtime = 'active';
      record('resume', active(state).evidence);
      return { state: next, notice: 'resumedNotice' };
    case 'dismissProposal':
      if (state.proposal?.status !== 'stale') return unchanged(state);
      next.proposal = null;
      return { state: next, notice: 'dismissedProposal' };
    case 'drift':
      if (state.pointerDrift) return unchanged(state);
      next.pointerDrift = true;
      record('drift', active(state).evidence);
      return { state: next, notice: 'driftNotice' };
    case 'align':
      if (!state.pointerDrift) return unchanged(state);
      next.pointerDrift = false;
      record('align', active(state).evidence);
      return { state: next, notice: 'alignNotice' };
    case 'confirm': {
      const draft = event.draft;
      if (!draft || draft.runId !== state.runId || draft.from !== version || !Object.hasOwn(intents, draft.target) ||
          draft.target === active(state).intent || !knownFinding(draft.evidence)) return unchanged(state, 'staleRevision');
      if (draft.suggestion && !state.suggestions.some(item => item.id === draft.suggestion && item.version === version &&
          item.finding === draft.evidence && item.status === 'accepted')) return unchanged(state, 'staleRevision');
      if (draft.proposalId && (state.proposal?.id !== draft.proposalId || state.proposal.status !== 'open' ||
          state.proposal.from !== version)) return unchanged(state, 'staleRevision');
      const pause = next.proposal?.pause ?? 'none';
      const consumed = Boolean(draft.proposalId) && next.proposal?.id === draft.proposalId;
      if (next.proposal?.status === 'open' && next.proposal.from === version) {
        if (consumed) next.proposal = null;
        else next.proposal.status = 'stale';
      }
      next.versions.push({
        number: version + 1, intent: draft.target, evidence: draft.evidence,
        reason: String(event.reason ?? '').trim().slice(0, 300), time, origin: 'approved'
      });
      remember('revise', draft.evidence, pause, version, version + 1);
      for (const item of next.suggestions) {
        if (item.status === 'pending') item.status = 'superseded';
      }
      applyImpacts(revisionImpact, draft.evidence, version + 1);
      record('decide', draft.evidence);
      return { state: next, notice: 'confirmedNotice' };
    }
    default: return unchanged(state);
  }
  return { state: next, notice: 'savedNotice' };
}

export const priorityPool = state => [...new Set([...Object.values(topics), ...state.priorities, ...state.returned])];
