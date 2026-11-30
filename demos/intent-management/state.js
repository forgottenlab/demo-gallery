import { branchFindings, findings, intents, recommendations, revisionImpact, tasks, topics } from './scenario.js';

export const storageKey = 'demo-gallery:intent-management:v1';
export const modes = ['explore', 'balanced', 'execute'];
export const active = state => state.versions.at(-1);
export const getFinding = id => Object.hasOwn(findings, id) ? findings[id] : branchFindings[id];
const knownFinding = id => Object.hasOwn(findings, id) || Object.hasOwn(branchFindings, id);
const impacts = ['review', 'blocked'];
const handling = ['continue', 'defer', 'branch'];
const suggestionStates = ['pending', 'accepted', 'dismissed', 'superseded'];
const events = ['priority', 'reorder', 'continue', 'defer', 'branch', 'returned', 'accepted', 'dismissed', 'reassess', 'complete'];
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function initialState() {
  return {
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
    versions: [{ number: 1, intent: 'investigate', evidence: 'authorization', reason: '', time: null }]
  };
}

function isStoredState(state) {
  if (!object(state) || typeof state.runId !== 'string' || !state.runId || !Object.hasOwn(findings, state.selected) ||
      !modes.includes(state.mode) || typeof state.guardian !== 'boolean') return false;
  const { priorities, dispositions, suggestions, branch, returned, assessments, taskImpacts, completed, activity, versions } = state;
  const isTime = time => typeof time === 'string' && Number.isFinite(Date.parse(time));
  const validVersion = index => Number.isInteger(index) && index >= 1 && index <= versions.length;
  const unique = list => list.length === new Set(list).size;
  const hasTask = key => Object.hasOwn(tasks, key);
  return Array.isArray(versions) && versions.length > 0 &&
    versions.every((item, index) => item?.number === index + 1 && Object.hasOwn(intents, item.intent) &&
      knownFinding(item.evidence) && (item.time === null && index === 0 || isTime(item.time)) &&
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
      validVersion(item.version) && isTime(item.time));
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
    if (isStoredState(state)) return { state, warning: '', persisted: true };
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

export function prepareRevision(state, evidence, suggestion) {
  const from = active(state);
  return {
    runId: state.runId,
    from: from.number,
    target: from.intent === 'investigate' ? 'chart' : 'investigate',
    evidence: knownFinding(evidence) ? evidence : from.intent === 'investigate' ? 'scope' : 'report',
    suggestion
  };
}

const unchanged = (state, notice = 'noChange') => ({ state, notice });

export function change(state, event, time = new Date().toISOString()) {
  const { type, id } = event;
  const next = structuredClone(state);
  const version = active(state).number;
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

  function handle(action, finding) {
    if (action === 'review') return { state: next, notice: 'draftOpened', draft: prepareRevision(next, finding, type === 'accept' ? id : undefined) };
    if (action === 'reassess') {
      const impact = getFinding(finding).impact;
      if (!Object.keys(impact).length || next.assessments.some(item => item.finding === finding && item.version === version)) {
        return { state: next, notice: 'noChange' };
      }
      next.assessments.push({ finding, version });
      applyImpacts(impact, finding, version);
    } else {
      if (!handling.includes(action) || next.dispositions[finding] === action || (action === 'branch' && (finding !== 'trend' || next.branch))) {
        return { state: next, notice: 'noChange' };
      }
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
    case 'confirm': {
      const draft = event.draft;
      if (!draft || draft.runId !== state.runId || draft.from !== version || !Object.hasOwn(intents, draft.target) ||
          draft.target === active(state).intent || !knownFinding(draft.evidence)) return unchanged(state, 'staleRevision');
      if (draft.suggestion && !state.suggestions.some(item => item.id === draft.suggestion && item.version === version &&
          item.finding === draft.evidence && item.status === 'accepted')) return unchanged(state, 'staleRevision');
      next.versions.push({ number: version + 1, intent: draft.target, evidence: draft.evidence,
        reason: String(event.reason ?? '').trim().slice(0, 300), time });
      for (const item of next.suggestions) {
        if (item.status === 'pending') item.status = 'superseded';
      }
      applyImpacts(revisionImpact, draft.evidence, version + 1);
      return { state: next, notice: 'confirmedNotice' };
    }
    default: return unchanged(state);
  }
  return { state: next, notice: 'savedNotice' };
}

export const priorityPool = state => [...new Set([...Object.values(topics), ...state.priorities, ...state.returned])];
