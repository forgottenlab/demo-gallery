import { topics } from './catalog.js';
import { mountHeader, setupLanguage } from './site.js';

const chrome = {
  en: {
    pageTitle: 'Demo Gallery · Technical demos',
    gallery: 'Gallery', skip: 'Skip to demos', title: 'Demo Gallery',
    intro: 'Browse interactive technical demos by topic.',
    references: 'Related GitHub Contributions', project: 'Project reference', contribution: 'Project contribution', community: 'Community proposal',
    discussion: 'Discussion', issue: 'Issue', pullRequest: 'Pull Request'
  },
  zh: {
    pageTitle: '演示目录 · 技术演示',
    gallery: '演示目录', skip: '跳到演示目录', title: '演示目录',
    intro: '按主题浏览交互式技术演示。',
    references: '相关 GitHub 贡献', project: '项目关联', contribution: '项目贡献', community: '社区提案',
    discussion: '讨论', issue: '议题', pullRequest: '拉取请求'
  }
};

const icons = {
  steering: 'M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-7 0v6',
  relationships: 'M12 6 5 17h14L12 6Z M12 3a2 2 0 1 0 .01 4A2 2 0 0 0 12 3ZM5 16a2 2 0 1 0 .01 4A2 2 0 0 0 5 16Zm14 0a2 2 0 1 0 .01 4A2 2 0 0 0 19 16Z',
  tasks: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 8l1 1 2-2m2 1h3m-8 5 1 1 2-2m2 1h3m-8 5h8',
  branch: 'M6 7v10m0-4h6a6 6 0 0 0 6-6M6 3a2 2 0 1 0 .01 4A2 2 0 0 0 6 3Zm0 14a2 2 0 1 0 .01 4A2 2 0 0 0 6 17ZM18 3a2 2 0 1 0 .01 4A2 2 0 0 0 18 3Z',
  integrated: 'M3 3h18v18H3zM3 9h18m-9 0v12',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  external: 'M13 4h7v7m0-7-8 8m7 2v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5'
};

const icon = name => `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor"
  stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;

function renderTopic(topic, locale) {
  const labels = chrome[locale];
  return `<section class="topic" id="${topic.id}" tabindex="-1" aria-labelledby="${topic.id}-title">
    <div class="topic-main">
      <header class="topic-heading"><h2 id="${topic.id}-title">${topic.title[locale]}</h2>
        <p class="muted">${topic.description[locale]}</p></header>
      <ul class="demo-list">
        ${topic.demos.map(demo => `<li><a class="demo-link" href="./${demo.path}">
          <span class="demo-icon">${icon(demo.icon)}</span>
          <span><strong>${demo.title[locale]}</strong><span class="demo-description">${demo.description[locale]}</span></span>
          <span class="demo-arrow">${icon('arrow')}</span>
        </a></li>`).join('')}
      </ul>
    </div>
    ${topic.references.length ? `<aside class="topic-references" aria-labelledby="${topic.id}-references">
      <h3 id="${topic.id}-references">${labels.references}</h3>
      <ul>${topic.references.map(reference => `<li><a href="${reference.url}">
        <span><strong>${labels[reference.type]} #${reference.number}</strong>
        <span class="demo-description">${labels[reference.scope]}</span></span>${icon('external')}
      </a></li>`).join('')}</ul>
    </aside>` : ''}
  </section>`;
}

mountHeader('./', true);
setupLanguage(chrome, locale => {
  document.getElementById('topics').innerHTML = topics.map(topic => renderTopic(topic, locale)).join('');
});
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
