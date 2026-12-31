// Fixed fixtures. Times are milliseconds on the replay clock, never wall time.
export const scenarios = ['A', 'B', 'C'];
export const strategies = ['text', 'id'];
export const baseline = { revision: 1, build: 'cache-01', environment: 'single', latency: 80 };

export function initialSearch() {
  return { scenario: 'B', strategy: 'text', step: 0, revision: 1, decision: 'pending',
    runRevision: 1, retention: 'pending', saved: [], rejected: null };
}

function requests(scenario) {
  const two = scenario === 'A';
  return [
    { id: 1, query: 'ca', payload: scenario === 'C' ? 'Camera' : 'Canoe', sent: 0, returned: 240 },
    { id: 2, query: 'cat', payload: 'Cat', sent: 20, returned: two ? 140 : 190 },
    ...(two ? [] : [{ id: 3, query: 'ca', payload: 'Camera', sent: 40, returned: 160 }])
  ];
}

export function replay({ scenario, strategy, step }) {
  const list = requests(scenario);
  const events = [];
  const latest = list.at(-1);
  let active, writer, latency;
  for (const request of list.slice(0, step)) {
    active = request;
    events.push({ request, time: request.sent, reason: 'send' });
  }
  for (const request of list.slice().reverse().slice(0, Math.max(0, step - list.length))) {
    const accepted = strategy === 'id' ? request.id === active.id : request.query === active.query;
    if (accepted) writer = request;
    if (accepted && request.id === latest.id && request.payload === latest.payload) {
      latency = request.returned - request.sent;
    }
    events.push({ request, time: request.returned, accepted, reason: strategy + (accepted ? 'Match' : 'Miss') });
  }
  const total = list.length * 2;
  const done = step === total;
  return { events, active, writer, latest, latency, total, done,
    // The writer may have started before the active query. Only latency tests the speed target.
    writerLatency: writer && writer.returned - writer.sent,
    writeDelay: writer && writer.returned - active.sent,
    fast: latency === undefined ? null : latency <= 200,
    correct: done ? writer?.payload === latest.payload : null,
    consistent: done ? writer?.id === latest.id : null };
}

// Save provenance is descriptive. Only the run revision determines ownership.
export const buildFor = strategy => strategy === 'text' ? 'cache-01' : 'cache-02';
export function recordFor({ scenario, strategy, runRevision, savedRevision }) {
  const { total } = replay({ scenario, strategy, step: 0 });
  const { latest, writer, latency, writerLatency, writeDelay, correct, consistent } = replay({ scenario, strategy, step: total });
  return { revision: runRevision, savedRevision, scenario, strategy, build: buildFor(strategy),
    environment: 'rapid', latest: latest.id, writer: writer.id, latency, writerLatency, writeDelay, correct, consistent };
}

export function exclusions(record, current) {
  const reasons = [];
  if (record.revision !== current.revision) reasons.push('revision');
  if (record.build !== buildFor(current.strategy)) reasons.push('build');
  if (current.revision === 2) {
    if (record.environment !== 'rapid' || record.scenario !== current.scenario) reasons.push('conditions');
    if (record.correct == null || record.consistent == null) reasons.push('missing');
    else {
      if (!record.correct) reasons.push('wrong');
      if (!record.consistent) reasons.push('writer');
    }
  }
  if (record.latency > 200) reasons.push('slow');
  return reasons;
}

export function acceptance(s) {
  const records = [baseline, ...s.saved.map(recordFor)];
  if (records.some(record => !exclusions(record, s).length)) return 'pass';
  const run = replay(s);
  if (s.runRevision === s.revision && run.done && (!run.fast || (s.revision === 2 && (!run.correct || !run.consistent)))) return 'fail';
  return 'pending';
}

const coordinate = ({ scenario, strategy, runRevision }) => ({ scenario, strategy, runRevision });
const key = item => [item.scenario, item.strategy, item.runRevision].join('/');
export const savedReplay = s => s.saved.find(item => key(item) === key(s));

// Unlike speed-only goal acceptance, coverage requires a run of the named case.
export function coverage(s) {
  const run = replay(s);
  return scenarios.map(scenario => {
    const target = { ...s, scenario, runRevision: s.revision };
    const saved = savedReplay(target);
    const live = scenario === s.scenario && s.runRevision === s.revision;
    if (!saved && !(live && run.done)) {
      return { scenario, status: live && s.step ? 'running' : 'noRecord' };
    }
    const record = recordFor(saved ?? target);
    const failed = exclusions(record, target).length > 0;
    return { scenario, record, status: failed ? 'fail' : saved ? 'pass' : 'unsaved', saved: Boolean(saved) };
  });
}
const validCoordinate = item => scenarios.includes(item?.scenario) && strategies.includes(item.strategy)
  && [1, 2].includes(item.runRevision);

export function validSearch(s) {
  if (!validCoordinate(s) || ![1, 2].includes(s.revision) || s.runRevision > s.revision ||
      !Number.isInteger(s.step) || s.step < 0 || s.step > replay(s).total ||
      !['pending', 'review', 'decline', 'later', 'cancel', 'approve'].includes(s.decision) ||
      (s.decision === 'approve') !== (s.revision === 2) ||
      !['pending', 'keep', 'skip'].includes(s.retention) ||
      !Array.isArray(s.saved) || s.saved.length > 12 ||
      !s.saved.every(item => validCoordinate(item) && item.runRevision <= s.revision &&
        (item.savedRevision === undefined || Number.isInteger(item.savedRevision) &&
         item.savedRevision >= item.runRevision && item.savedRevision <= s.revision)) ||
      new Set(s.saved.map(key)).size !== s.saved.length) return false;
  const run = replay(s);
  if (!run.done && (s.retention !== 'pending' || s.runRevision !== s.revision)) return false;
  if (s.decision === 'review' && run.consistent !== false) return false;
  if (s.retention === 'keep' && !s.saved.some(item => key(item) === key(s))) return false;
  return s.rejected === null || validCoordinate(s.rejected) && s.rejected.runRevision <= s.revision
    && !recordFor(s.rejected).consistent;
}

export function updateSearch(s, action, value) {
  const run = replay(s);
  const restart = { ...s, step: 0, runRevision: s.revision, retention: 'pending',
    decision: s.decision === 'review' ? 'cancel' : s.decision };
  if (action === 'scenario' && scenarios.includes(value)) return { ...restart, scenario: value };
  if (action === 'strategy' && strategies.includes(value)) return { ...restart, strategy: value };
  if (action === 'rewind') return restart;
  if (action === 'compare' && s.revision === 2 && run.consistent === false) {
    return { ...restart, strategy: 'id', step: run.total };
  }
  if (action === 'step' || action === 'finish') {
    const next = run.done ? restart : s;
    return { ...next, step: action === 'step' ? next.step + 1 : run.total };
  }
  if (!run.done) return s;
  if (action === 'keep' && s.retention !== 'keep') {
    const saved = savedReplay(s) ? s.saved : [...s.saved, { ...coordinate(s), savedRevision: s.revision }];
    return { ...s, saved, retention: 'keep' };
  }
  if (action === 'skip' && s.retention === 'pending') return { ...s, retention: 'skip' };
  if (run.consistent) return s;
  if (action === 'reject') return { ...s, rejected: coordinate(s) };
  if (s.revision !== 1) return s;
  if (action === 'review') return { ...s, decision: 'review' };
  if (s.decision === 'review' && ['approve', 'decline', 'later', 'cancel'].includes(action)) {
    return { ...s, decision: action, revision: action === 'approve' ? 2 : 1 };
  }
  return s;
}

// Read-only exercise. Use the same transitions as a clean, manually replayed case.
export function handoffSample() {
  const start = updateSearch(initialSearch(), 'scenario', 'C');
  return ['finish', 'reject', 'review', 'approve', 'keep', 'compare', 'keep']
    .reduce((state, action) => updateSearch(state, action), start);
}
