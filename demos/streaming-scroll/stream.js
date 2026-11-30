const FRAME_INTERVAL = 40;
const PREPARATION_MS = 420;

export function createStream(onChange) {
  let active;
  let frame = 0;
  let speed = 75;
  let phase = 'idle';
  let rate = null;

  const cancelFrame = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  function schedule() {
    if (!active || frame || document.hidden) return;
    const task = active;
    frame = requestAnimationFrame(now => {
      frame = 0;
      if (active !== task) return;
      const elapsed = now - task.clock;
      if (elapsed >= FRAME_INTERVAL) {
        task.clock = now;
        advance(task, elapsed);
      }
      schedule();
    });
  }

  function finish(nextPhase) {
    cancelFrame();
    active = null;
    phase = nextPhase;
    onChange({ phase, changed: true });
  }

  function advance(task, elapsed) {
    task.credit += elapsed * speed / 1000;
    task.measuredMs += elapsed;
    let budget = Math.floor(task.credit);
    let changed = false;
    let phaseChanged = false;
    while (task.step < task.steps.length) {
      const step = task.steps[task.step];
      if (!step.characters) {
        if (step.pause && task.delay < step.pause) {
          task.delay += elapsed;
          task.credit = 0;
          if (task.delay < step.pause) break;
          budget = 0;
        }
        step.show?.();
        if (step.phase) {
          phase = step.phase;
          phaseChanged = true;
        }
        changed = true;
        task.step += 1;
        continue;
      }
      if (budget < 1) break;
      if (!task.node) {
        task.node = document.createTextNode('');
        step.createTarget().append(task.node);
      }
      const count = Math.min(budget, step.characters.length - task.offset);
      task.node.appendData(step.characters.slice(task.offset, task.offset + count).join(''));
      task.offset += count;
      task.credit -= count;
      budget -= count;
      task.measuredCount += count;
      changed = true;
      if (task.offset === step.characters.length) {
        task.step += 1;
        task.offset = 0;
        task.node = null;
      }
    }

    if (task.measuredMs >= 650) {
      rate = Math.round(task.measuredCount * 1000 / task.measuredMs);
      task.measuredMs = 0;
      task.measuredCount = 0;
    }
    if (task.step === task.steps.length) {
      finish('complete');
    } else if (changed) {
      onChange({ phase: phaseChanged ? phase : null, changed });
    }
  }

  function resume() {
    if (!active || document.hidden) return;
    active.clock = performance.now();
    schedule();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelFrame();
    else resume();
  });
  window.addEventListener('pagehide', cancelFrame);
  window.addEventListener('pageshow', resume);

  return {
    get phase() { return phase; },
    get running() { return Boolean(active); },
    get speed() { return speed; },
    get rate() { return rate; },
    start(steps) {
      cancelFrame();
      rate = null;
      active = {
        steps: [{ pause: PREPARATION_MS }, ...steps],
        step: 0, offset: 0, node: null, delay: 0, credit: 0,
        measuredMs: 0, measuredCount: 0, clock: performance.now()
      };
      phase = 'preparing';
      onChange({ phase, changed: true });
      schedule();
    },
    setSpeed(value) {
      speed = value;
      rate = null;
      if (!active) return;
      active.clock = performance.now();
      active.measuredMs = 0;
      active.measuredCount = 0;
    },
    stop() {
      if (active) finish('stopped');
    },
    reset() {
      rate = null;
      finish('idle');
    }
  };
}
