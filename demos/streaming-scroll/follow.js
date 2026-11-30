const ENTER_BOTTOM = 6;
const LEAVE_BOTTOM = 16;
const INTENT_MS = 460;
const preferenceKey = 'demo-gallery:streaming-scroll:follow:v1';
const upwardKeys = new Set(['ArrowUp', 'PageUp', 'Home']);
const downwardKeys = new Set(['ArrowDown', 'PageDown', 'End']);
const interactive = 'a, button, input, select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [role="button"], [role="switch"], [role="checkbox"]';

function savedPreference() {
  try {
    return localStorage.getItem(preferenceKey) !== 'off';
  } catch {
    return true;
  }
}

export function observeFollow(viewport, content, onChange) {
  let enabled = savedPreference();
  let state = enabled ? 'following' : 'disabled';
  let lastSource = '';
  let previousTop = viewport.scrollTop;
  let previousMax = viewport.scrollHeight - viewport.clientHeight;
  let pointer = null;
  let touchY = null;
  let intent = null;
  let intentTimeout;
  const history = [{ from: '', to: state, reason: 'initial', source: '' }];

  function metrics() {
    const { scrollTop, scrollHeight, clientHeight } = viewport;
    const distance = Math.max(0, scrollHeight - clientHeight - scrollTop);
    return { scrollTop, scrollHeight, clientHeight, distance, nearBottom: distance <= ENTER_BOTTOM };
  }

  function transition(to, reason, source = '') {
    if (state === to) return;
    history.unshift({ from: state, to, reason, source });
    if (history.length > 7) history.pop();
    state = to;
    onChange();
  }

  function selectedText() {
    const selection = document.getSelection();
    if (!selection || selection.isCollapsed) return null;
    return viewport.contains(selection.anchorNode) || viewport.contains(selection.focusNode) ? selection : null;
  }

  function clearIntent() {
    clearTimeout(intentTimeout);
    intent = null;
  }

  function scrollTo(top) {
    viewport.scrollTop = top;
    previousTop = viewport.scrollTop;
    previousMax = viewport.scrollHeight - viewport.clientHeight;
  }

  function layout() {
    if (state === 'following' && pointer === null && touchY === null && intent?.direction !== -1 && !selectedText()) {
      scrollTo(viewport.scrollHeight);
    } else if (viewport.scrollTop === previousTop) {
      previousMax = viewport.scrollHeight - viewport.clientHeight;
    }
  }

  function signal(source, direction) {
    lastSource = source;
    clearIntent();
    intent = { source, direction };
    intentTimeout = setTimeout(() => {
      intent = null;
      layout();
    }, INTENT_MS);
  }

  function seekLatest(reason, source) {
    clearIntent();
    selectedText()?.removeAllRanges();
    lastSource = source;
    if (enabled) transition('following', reason, source);
    scrollTo(viewport.scrollHeight);
  }

  viewport.addEventListener('scroll', () => {
    const now = metrics();
    const delta = now.scrollTop - previousTop;
    const max = now.scrollHeight - now.clientHeight;
    // Follow writes update previousTop synchronously. Reflow can also clamp a
    // position when the scroll range shrinks, without any user interaction.
    const clamped = max < previousMax && previousTop > max && now.nearBottom;
    previousTop = now.scrollTop;
    previousMax = max;
    if (Math.abs(delta) < .5 || clamped) return;

    const direction = Math.sign(delta);
    const source = intent?.direction === direction ? intent.source : 'scrollbar';
    lastSource = source;
    if (state === 'following' && delta < 0 && now.distance >= LEAVE_BOTTOM) {
      transition('paused', 'away', source);
    } else if (state === 'paused' && delta > 0 && now.nearBottom && !selectedText()) {
      seekLatest('bottom', source);
    }
  }, { passive: true });

  viewport.addEventListener('wheel', event => {
    if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (event.deltaY < 0 && viewport.scrollTop <= 0) return;
    signal('wheel', Math.sign(event.deltaY));
  }, { passive: true });

  viewport.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest(interactive)) return;
    const direction = event.key === ' ' ? (event.shiftKey ? -1 : 1)
      : upwardKeys.has(event.key) ? -1 : downwardKeys.has(event.key) ? 1 : 0;
    if (!direction || (direction < 0 && viewport.scrollTop <= 0)) return;
    if (event.key === 'End' && state === 'paused' && metrics().nearBottom && !selectedText()) {
      seekLatest('bottom', 'keyboardInput');
      return;
    }
    signal('keyboardInput', direction);
  });

  viewport.addEventListener('touchstart', event => {
    touchY = event.touches.length === 1 ? event.touches[0].clientY : null;
  }, { passive: true });
  viewport.addEventListener('touchmove', event => {
    if (touchY === null || event.touches.length !== 1) return;
    const y = event.touches[0].clientY;
    if (Math.abs(touchY - y) < 2) return;
    signal('touch', Math.sign(touchY - y));
    touchY = y;
  }, { passive: true });
  for (const event of ['touchend', 'touchcancel']) {
    viewport.addEventListener(event, () => { touchY = null; layout(); }, { passive: true });
  }

  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' && event.button === 0) pointer = event.pointerId;
  }, { passive: true });
  for (const event of ['pointerup', 'pointercancel']) {
    window.addEventListener(event, input => {
      if (input.pointerId !== pointer) return;
      pointer = null;
      layout();
    }, { passive: true });
  }
  window.addEventListener('blur', () => {
    pointer = null;
    touchY = null;
    clearIntent();
    layout();
  });
  document.addEventListener('selectionchange', () => {
    if (state === 'following' && selectedText()) {
      lastSource = 'selection';
      transition('paused', 'selected', lastSource);
    }
  });

  const resize = new ResizeObserver(layout);
  resize.observe(viewport);
  resize.observe(content);

  return {
    get enabled() { return enabled; },
    get state() { return state; },
    get lastSource() { return lastSource; },
    history,
    metrics,
    layout,
    preserveAbove(element, update) {
      const before = element.getBoundingClientRect();
      const above = state !== 'following' && before.bottom <= viewport.getBoundingClientRect().top + 1;
      const top = viewport.scrollTop;
      update();
      if (above) scrollTo(top + element.getBoundingClientRect().height - before.height);
    },
    setPreference(value) {
      enabled = value;
      try {
        localStorage.setItem(preferenceKey, enabled ? 'on' : 'off');
      } catch {
        // The control remains usable if storage is unavailable.
      }
      if (enabled) {
        seekLatest('preferenceOn', 'setting');
      } else {
        clearIntent();
        lastSource = 'setting';
        transition('disabled', 'preferenceOff', lastSource);
      }
    },
    start(turn, reason) {
      clearIntent();
      selectedText()?.removeAllRanges();
      lastSource = '';
      transition(enabled ? 'following' : 'disabled', reason);
      if (enabled) {
        layout();
      } else {
        const top = turn.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
        scrollTo(viewport.scrollTop + top - 16);
      }
    },
    jump() { seekLatest('jumpReason', 'button'); },
    reset() {
      clearIntent();
      lastSource = '';
      state = enabled ? 'following' : 'disabled';
      history.splice(0, history.length, { from: '', to: state, reason: 'resetReason', source: '' });
      scrollTo(0);
      onChange();
    }
  };
}
