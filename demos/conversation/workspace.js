import { scenarios } from './scenarios.js';

export const statuses = ['pending', 'inProgress', 'awaiting', 'blocked', 'monitoring', 'completed', 'cancelled'];
export const strengths = ['low', 'medium', 'high'];
export const pairId = (first, second) => [first, second].sort().join('');

const key = 'demo-gallery:conversation:v1';

function initialScenario(fixture) {
  return {
    focus: [...fixture.focus],
    relations: structuredClone(fixture.relations),
    tasks: structuredClone(fixture.tasks),
    nextTask: fixture.tasks.length + 1,
    bookmarks: [],
    notes: {},
    proposal: null,
    branch: { decision: 'suggested', returned: [] }
  };
}

export function defaults() {
  return {
    active: 'weather',
    scenes: Object.fromEntries(Object.entries(scenarios).map(([id, fixture]) => [id, initialScenario(fixture)]))
  };
}

export function loadWorkspace() {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      const valid = Object.hasOwn(scenarios, saved?.active) && Object.keys(scenarios).every(id => {
        const scene = saved.scenes?.[id];
        return scene && ['focus', 'relations', 'tasks', 'bookmarks'].every(field => Array.isArray(scene[field]))
          && Number.isInteger(scene.nextTask) && scene.notes && Array.isArray(scene.branch?.returned);
      });
      if (valid) return { state: saved, storageError: false };
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) return { state: defaults(), storageError: true };
  }
  return { state: defaults(), storageError: false };
}

export function persist(state) {
  try {
    if (state) localStorage.setItem(key, JSON.stringify(state));
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function move(items, index, delta) {
  const next = index + delta;
  if (index < 0 || next < 0 || next >= items.length) return;
  [items[index], items[next]] = [items[next], items[index]];
}

export function pathConnections(focus, relations) {
  const consecutive = focus.slice(1).map((topic, index) => pairId(focus[index], topic));
  const defined = new Set(relations.map(relation => relation.id));
  return {
    connected: consecutive.filter(pair => defined.has(pair)),
    missing: consecutive.filter(pair => !defined.has(pair))
  };
}
