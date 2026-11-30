import { topics, topicRelationships } from './catalog.js';
import { mountHeader, setupLanguage } from './site.js';
import { mountTopicMap } from './topic-map.js';

const chrome = {
  en: {
    pageTitle: 'Demo Gallery · Technical demos',
    gallery: 'Gallery', skip: 'Skip to demos', title: 'Demo Gallery',
    intro: 'Browse interactive technical demos by topic.',
    topicMap: 'Topic Map', showAllTopics: 'Show all topics', independentTopic: 'Independent research topic.', independentTopics: 'Independent research topics.',
    references: 'Related GitHub Contributions', project: 'Project discussion', contribution: 'Project issue', comment: 'My comment on a community proposal', community: 'Community proposal',
    discussion: 'Discussion', issue: 'Issue', pullRequest: 'Pull Request'
  },
  zh: {
    pageTitle: '演示目录 · 技术演示',
    gallery: '演示目录', skip: '跳到演示目录', title: '演示目录',
    intro: '按主题浏览交互式技术演示。',
    topicMap: '研究主题关系图', showAllTopics: '显示全部主题', independentTopic: '独立研究主题。', independentTopics: '各主题独立研究。',
    references: '相关 GitHub 贡献', project: '项目讨论', contribution: '项目议题', comment: '我在社区提案中的评论', community: '社区提案',
    discussion: '讨论', issue: '议题', pullRequest: '拉取请求'
  }
};

const icons = {
  steering: 'M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-7 0v6',
  relationships: 'M12 6 5 17h14L12 6Z M12 3a2 2 0 1 0 .01 4A2 2 0 0 0 12 3ZM5 16a2 2 0 1 0 .01 4A2 2 0 0 0 5 16Zm14 0a2 2 0 1 0 .01 4A2 2 0 0 0 19 16Z',
  tasks: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 8l1 1 2-2m2 1h3m-8 5 1 1 2-2m2 1h3m-8 5h8',
  branch: 'M6 7v10m0-4h6a6 6 0 0 0 6-6M6 3a2 2 0 1 0 .01 4A2 2 0 0 0 6 3Zm0 14a2 2 0 1 0 .01 4A2 2 0 0 0 6 17ZM18 3a2 2 0 1 0 .01 4A2 2 0 0 0 18 3Z',
  integrated: 'M3 3h18v18H3zM3 9h18m-9 0v12',
  continuation: 'M8 3H3v8h7l3 3v-3h2V3H8Zm7 5h6v10h-4l-3 3v-3H8v-3',
  streaming: 'M4 5h14M4 9h10M4 13h7m6-1v8m-4-4 4 4 4-4',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  external: 'M13 4h7v7m0-7-8 8m7 2v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5'
};

const icon = name => `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor"
  stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;

function renderDemoList(demos, locale) {
  return `<ul class="demo-list">
        ${demos.map(demo => `<li><a class="demo-link" href="./${demo.path}">
          <span class="demo-icon">${icon(demo.icon)}</span>
          <span><strong>${demo.title[locale]}</strong><span class="demo-description">${demo.description[locale]}</span></span>
          <span class="demo-arrow">${icon('arrow')}</span>
        </a></li>`).join('')}
      </ul>`;
}

function renderTopic(topic, locale) {
  const labels = chrome[locale];
  const lists = topic.groups
    ? topic.groups.map(group => `<div class="demo-group"><h3>${group.title[locale]}</h3>${renderDemoList(group.demos, locale)}</div>`).join('')
    : renderDemoList(topic.demos, locale);
  return `<section class="topic" id="${topic.id}" aria-labelledby="${topic.id}-title">
    <div class="topic-main">
      <header class="topic-heading"><h2 id="${topic.id}-title">${topic.title[locale]}</h2>
        <p class="muted">${topic.description[locale]}</p></header>
      ${lists}
    </div>
    ${topic.references?.length ? `<aside class="topic-references" aria-labelledby="${topic.id}-references">
      <h3 id="${topic.id}-references">${labels.references}</h3>
      <ul>${topic.references.map(reference => `<li><a href="${reference.url}">
        <span><strong>${labels[reference.type]} #${reference.number}</strong>
        <span class="demo-description">${labels[reference.scope]}</span></span>${icon('external')}
      </a></li>`).join('')}</ul>
    </aside>` : ''}
  </section>`;
}

mountHeader('./', true);
const map = document.getElementById('topic-map');
const catalog = document.getElementById('topics');
const showAll = document.getElementById('show-all-topics');
let selectedTopic;
const topicMap = mountTopicMap(map, topics, topicRelationships, id => {
  const next = selectedTopic === id ? undefined : id;
  const anchoredTopic = currentAnchor()?.closest('.topic');
  if (next && anchoredTopic && anchoredTopic.id !== next) {
    history.replaceState(history.state, '', location.pathname + location.search);
  }
  applyTopicFilter(next);
});

function currentAnchor() {
  return document.getElementById(location.hash.slice(1));
}

function applyTopicFilter(id) {
  selectedTopic = id;
  for (const section of catalog.children) section.hidden = Boolean(id && section.id !== id);
  topicMap.setSelection(id);
  showAll.hidden = !id;
}

function revealAnchoredTopic() {
  const target = currentAnchor();
  if (target?.closest('.topic')?.hidden) {
    applyTopicFilter();
    target.scrollIntoView();
  }
}

showAll.addEventListener('click', () => {
  const control = map.open ? map.querySelector('[aria-pressed="true"]') : map.querySelector('summary');
  control?.focus({ preventScroll: true });
  applyTopicFilter();
});
window.addEventListener('hashchange', revealAnchoredTopic);
window.addEventListener('pageshow', revealAnchoredTopic);

setupLanguage(chrome, locale => {
  catalog.innerHTML = topics.map(topic => renderTopic(topic, locale)).join('');
  topicMap.setLanguage(locale, chrome[locale]);
  applyTopicFilter(selectedTopic);
});
currentAnchor()?.scrollIntoView();
