import { mountDemo } from '../../assets/site.js';

const topics = ['AB', 'AC', 'BC', 'CD'];
const defaultFocus = ['AB', 'BC'];
let selected = [...defaultFocus];
let locale = 'en';

const translations = {
  en: {
    history: 'Original conversation history', historyNote: 'The original order is fixed. AB, AC, BC and CD are concept labels.',
    select: 'Select research priorities', selectNote: 'Select a topic to add it to your order. Remove it to keep it as an exploration.',
    order: 'Adjust priority order', reset: 'Reset priorities',
    path: 'Current research path', pathNote: 'This sequence represents your research priorities. It does not establish technical dependencies.',
    explorations: 'Preserved explorations', initial: 'Initial topic', focus: 'Selected focus',
    none: 'No research priorities selected.', noExplorations: 'No secondary topics selected.',
    earlier: 'Move earlier', later: 'Move later', updated: 'Research priorities updated.', resetMsg: 'Default priorities restored.'
  },
  zh: {
    history: '原始对话历史', historyNote: '原始顺序保持不变。AB、AC、BC 和 CD 在这里是概念标签。',
    select: '选择研究重点', selectNote: '选中主题可将其加入推进顺序，取消选择后会保留为探索内容。',
    order: '调整重点顺序', reset: '恢复默认重点',
    path: '当前研究推进顺序', pathNote: '该顺序表示你选定的研究重点，不能用于判定技术依赖。',
    explorations: '保留的探索内容', initial: '初始主题', focus: '选定重点',
    none: '尚未选定研究重点。', noExplorations: '没有次要探索内容。',
    earlier: '前移', later: '后移', updated: '研究重点已更新。', resetMsg: '已恢复默认重点。'
  }
};

const byId = id => document.getElementById(id);
const t = key => translations[locale][key];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function focusNode(label, selected = false, detail) {
  const node = element('span', selected ? 'node selected' : 'node', label);
  if (detail) node.append(element('small', '', detail));
  return node;
}

function arrow() {
  const item = element('span', 'arrow', '→');
  item.setAttribute('aria-hidden', 'true');
  return item;
}

function makeButton(id, label, action) {
  const button = element('button', '', label);
  button.type = 'button';
  button.id = id;
  button.onclick = action;
  return button;
}

function render(message = '', focusId = '', alternateId = '') {
  byId('choices').replaceChildren(...topics.map(topic => {
    const id = 'choose-' + topic;
    const isSelected = selected.includes(topic);
    const choice = makeButton(id, topic, () => {
      selected = isSelected ? selected.filter(value => value !== topic) : [...selected, topic];
      render('updated', id);
    });
    choice.setAttribute('aria-pressed', String(isSelected));
    return choice;
  }));

  const rows = selected.map((topic, index) => {
    const row = element('div', 'listrow');
    row.append(element('strong', '', (index + 1) + '. ' + topic));
    for (const step of [-1, 1]) {
      const id = 'move-' + topic + '-' + step;
      const label = t(step === -1 ? 'earlier' : 'later');
      const next = index + step;
      const button = makeButton(id, label, () => {
        [selected[index], selected[next]] = [selected[next], selected[index]];
        render('updated', id, 'move-' + topic + '-' + -step);
      });
      button.disabled = next < 0 || next >= selected.length;
      button.setAttribute('aria-label', topic + ' · ' + label);
      row.append(button);
    }
    return row;
  });
  byId('order').replaceChildren(...(rows.length ? rows : [element('p', 'empty', t('none'))]));
  byId('path').replaceChildren(focusNode('A', false, t('initial')),
    ...selected.flatMap(topic => [arrow(), focusNode(topic, true, t('focus'))]));
  const preserved = topics.filter(topic => !selected.includes(topic));
  byId('explorations').replaceChildren(...(preserved.length ? preserved.map(topic => focusNode(topic)) :
    [element('p', 'empty', t('noExplorations'))]));
  byId('status').textContent = message ? t(message) : '';
  if (focusId) {
    const current = byId(focusId);
    (current && !current.disabled ? current : byId(alternateId) ?? byId('reset')).focus();
  }
}

byId('reset').onclick = () => {
  selected = [...defaultFocus];
  render('resetMsg');
};
mountDemo(translations, language => {
  locale = language;
  render();
});
