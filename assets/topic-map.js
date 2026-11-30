import { demosForTopic } from './catalog.js';

const svgNamespace = 'http://www.w3.org/2000/svg';

export function mountTopicMap(map, topics, relationships, onSelect) {
  const content = map.querySelector('.topic-map-content');
  content.innerHTML = `<div class="topic-map-graph">
    <svg aria-hidden="true"></svg>
    <div class="topic-map-nodes"></div>
  </div>
  <div class="topic-map-description muted" aria-live="polite"></div>`;
  const graph = content.querySelector('.topic-map-graph');
  const svg = graph.querySelector('svg');
  const nodes = graph.querySelector('.topic-map-nodes');
  const description = content.querySelector('.topic-map-description');
  const buttons = new Map();
  const titles = new Map(topics.map(topic => [topic.id, topic.title]));
  let locale;
  let labels;

  for (const topic of topics) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.topic = topic.id;
    button.setAttribute('aria-controls', 'topics');
    button.innerHTML = '<span></span><small></small>';
    button.addEventListener('click', () => onSelect(topic.id));
    buttons.set(topic.id, button);
    nodes.append(button);
  }

  const edges = relationships.map(relationship => {
    const line = document.createElementNS(svgNamespace, 'line');
    svg.append(line);
    return { ...relationship, line };
  });

  function drawEdges() {
    if (!map.open || map.hidden) return;
    const origin = svg.getBoundingClientRect();
    for (const { source, target, line } of edges) {
      for (const [id, end] of [[source, 1], [target, 2]]) {
        const { left, top, width, height } = buttons.get(id).getBoundingClientRect();
        line.setAttribute('x' + end, left - origin.left + width / 2);
        line.setAttribute('y' + end, top - origin.top + height / 2);
      }
    }
  }

  function setSelection(selected) {
    const active = selected ? edges.filter(edge => edge.source === selected || edge.target === selected) : edges;
    const neighbors = new Set(active.flatMap(edge => [edge.source, edge.target]));
    for (const [id, button] of buttons) {
      button.setAttribute('aria-pressed', id === selected);
      button.classList.toggle('is-related', Boolean(selected && id !== selected && neighbors.has(id)));
    }
    for (const edge of edges) {
      edge.line.classList.toggle('is-active', Boolean(selected && active.includes(edge)));
      edge.line.classList.toggle('is-muted', Boolean(selected && !active.includes(edge)));
    }
    const notes = active.map(edge => {
      const note = document.createElement('p');
      const endpoints = [edge.source, edge.target];
      const names = endpoints.filter(id => id !== selected).map(id => titles.get(id)[locale]).join(' — ');
      note.textContent = (edges.length > 1 ? names + ' · ' : '') + edge.description[locale];
      return note;
    });
    description.replaceChildren(...(notes.length ? notes : [selected ? labels.independentTopic : labels.independentTopics]));
  }

  const resize = new ResizeObserver(drawEdges);
  resize.observe(graph);
  map.addEventListener('toggle', drawEdges);

  function setLanguage(language, translations) {
    locale = language;
    labels = translations;
    for (const topic of topics) {
      const count = demosForTopic(topic).length;
      const [title, countLabel] = buttons.get(topic.id).children;
      title.textContent = topic.title[locale];
      countLabel.textContent = locale === 'zh' ? `${count} 个演示` : `${count} ${count === 1 ? 'demo' : 'demos'}`;
    }
    map.hidden = false;
    drawEdges();
  }

  return { setLanguage, setSelection };
}
