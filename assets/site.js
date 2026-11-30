import { findDemo } from './catalog.js';

const languageKey = 'demo-gallery:language';

function getLanguage() {
  try {
    return localStorage.getItem(languageKey) === 'zh' ? 'zh' : 'en';
  } catch {
    return 'en';
  }
}

export function mountHeader(root, isGallery = false) {
  document.getElementById('site-header').innerHTML = `<div class="wrap header-inner">
    <a class="brand" href="${root}" ${isGallery ? 'aria-current="page"' : ''}>
      <img src="${root}assets/mark.svg" width="27" height="27" alt="">Demo Gallery
    </a>
    <div class="header-actions">
      ${isGallery ? '' : `<a href="${root}" data-i="gallery">Gallery</a>`}
      <button id="lang" type="button">中文</button>
    </div>
  </div>`;
}

export function setupLanguage(translations, onChange = () => {}) {
  let language = getLanguage();
  const button = document.getElementById('lang');
  const render = () => {
    const labels = translations[language];
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
    document.title = labels.pageTitle;
    document.querySelectorAll('[data-i]').forEach(element => {
      element.textContent = labels[element.dataset.i];
    });
    button.textContent = language === 'en' ? '中文' : 'English';
    button.lang = language === 'en' ? 'zh-CN' : 'en';
    button.setAttribute('aria-label', language === 'en' ? '切换到简体中文' : 'Switch to English');
    onChange(language);
  };
  button.addEventListener('click', () => {
    language = language === 'en' ? 'zh' : 'en';
    try {
      localStorage.setItem(languageKey, language);
    } catch {
      // The current page can still switch languages.
    }
    render();
  });
  render();
}

export function mountDemo(translations, onChange) {
  const root = '../../';
  const { topic, demo } = findDemo(document.body.dataset.demo);
  mountHeader(root);
  const topicLink = document.getElementById('demo-topic');
  topicLink.href = root + '#' + topic.id;
  topicLink.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
    stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6"/></svg><span></span>`;
  const topicLabel = topicLink.querySelector('span');
  let referenceLink;
  if (demo.reference) {
    const reference = document.createElement('p');
    reference.className = 'demo-reference small';
    referenceLink = document.createElement('a');
    referenceLink.href = demo.reference.url;
    reference.append(referenceLink);
    document.getElementById('main').append(reference);
  }
  const labels = {
    en: { ...translations.en, pageTitle: demo.title.en + ' · Demo Gallery', gallery: 'Gallery', skip: 'Skip to content' },
    zh: { ...translations.zh, pageTitle: demo.title.zh + ' · 演示目录', gallery: '演示目录', skip: '跳到主要内容' }
  };
  setupLanguage(labels, locale => {
    topicLabel.textContent = topic.title[locale];
    document.getElementById('demo-title').textContent = demo.title[locale];
    document.getElementById('demo-intro').textContent = demo.description[locale];
    if (referenceLink) referenceLink.textContent = demo.reference.label[locale];
    onChange(locale);
  });
}
