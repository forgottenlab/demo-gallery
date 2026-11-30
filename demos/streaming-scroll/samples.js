const notes = [
  ['Start at the river while the paths are still quiet. Take the longer path along the water, even if the neighborhood is small. It gives you time to watch the light change on the opposite bank and to notice which streets are already waking up. If the path is busy, stay on the side streets for a few blocks and rejoin near the footbridge.',
    '趁河边步道还安静，从水边出发。即使街区不大，也可以走沿河较长的一段路，看看对岸的光线如何变化，哪些街道开始热闹。遇到人多的路段，就绕进旁边的街巷走几个街口，再从步行桥附近回到河边。'],
  ['The first stop can be a small bakery just off the main road. Look for a place where you can sit without feeling rushed. Order something simple and give yourself a few minutes to look at the map. Choose the next stop according to how you feel after the walk. Ten quiet minutes over coffee are part of the morning, even when there is plenty more to see.',
    '第一站可以选主路旁的一家小面包店，找个能安心坐一会儿的位置。点一点简单的早餐，留几分钟看看地图。走过这一段后，再按当时的体力和心情选择下一站。即使还有很多地方可去，一杯咖啡和十分钟的安静也是行程的一部分。'],
  ['After breakfast, make a loose loop through the older residential streets. Pick two landmarks that you can recognize when you look up from your phone: perhaps a red brick library and a row of trees at the edge of a public square. Use those landmarks to stay oriented while allowing yourself to turn down a street that looks interesting.',
    '早餐后，沿着老住宅区散步，走一条大致成环的路线。挑两个抬头就能辨认的地标，例如一座红砖图书馆和广场边的一排树。有了这些参照，就可以放心拐进看起来有趣的小巷。'],
  ['The square makes a good midpoint. Find a public bench, check what time you want to finish, and leave the rest of the morning open. If a market has started setting up, wander through one aisle and see what is in season. If the square is empty, notice which fronts catch the light and which corners stay sheltered from the breeze.',
    '可以把广场作为中途停留点。找一张公共长椅坐下，看看自己想几点结束，其余时间保持灵活。遇上集市开张，就逛一条过道，看看当季有什么。广场空着时，可以留意哪些建筑正好晒到太阳，哪些角落能避风。'],
  ['For an optional detour, follow the quieter side of the square toward the community garden. The route is worthwhile even if the gate is closed. There are often small details along the way, like painted numbers, window boxes, and signs of which buildings used to be workshops. Keep to public paths and give people going about their morning room to pass.',
    '如果还想走走，可以从广场较安静的一侧绕到社区花园。即使园门关着，这一程也值得走。沿路可能看到手绘门牌、窗台花箱，或某栋楼曾经是工坊的痕迹。走公共通道，也给正在忙碌的居民留出通行空间。'],
  ['Plan for the weather with one simple change. On a warm day, make the shaded streets your return route and carry water. If rain starts, shorten the loop and take a covered break near the library. The same landmarks still work. The only thing that changes is how long you spend at each stop and where you cross back toward the water.',
    '可以根据天气做一个简单调整。天气暖和时，带上水，回程选有树荫的街道。开始下雨时，缩短路线，到图书馆附近找个带遮挡的地方休息。仍然可以用同样的地标辨方向，只需要调整每站停留时间，以及从哪条路折回河边。'],
  ['Leave the last stop close to your way home. A bookshop, a second look at the river, or a few minutes by the bridge all work. If you have an onward appointment, check the nearest return stop before committing to a detour. A little margin at the end gives you time to pause without turning the walk into a schedule.',
    '把最后一站安排在回家路上。可以进一家书店，再看看河面，或者在桥边停几分钟。如果接下来有约，绕路前先看看最近的返程站点。给结束时间留一点余量，就可以随时停下，而不必处处赶时间。'],
  ['If you repeat this route on another day, change just one thing. Cross the bridge earlier, choose a different bench, or start from the library. A familiar loop makes a small change easy to notice. The useful part of this plan is the rhythm: one opening walk, one comfortable pause, and an easy route home.',
    '改天再走这条路线时，可以只改一件事：早一点过桥，换一张长椅，或从图书馆起步。熟悉的路线能让细微的变化更容易被察觉。这个计划留给你的是一种节奏：先走一段，舒服地停一停，再轻松回家。']
];

const checklist = [
  ['Water and a layer for the wind.', '带好水和一件防风外套。'],
  ['One place to sit and one sheltered alternative.', '选一个可以坐下的地方，再留一个能避雨的备选点。'],
  ['Enough time to walk back without rushing.', '留够时间，慢慢走回去。']
];

export function sampleFor(scenario, locale) {
  const index = locale === 'zh' ? 1 : 0;
  const text = pair => pair[index];
  const paragraphs = notes.map(pair => ['paragraph', text(pair)]);
  const choices = checklist.map(text);
  const heading = pair => ['heading', text(pair)];
  const summary = scenario === 'thinking' ? text([
    'The example is gathering three parts of a morning walk: a quiet start, a flexible midpoint, and an easy way home. It will begin with the route and then describe alternatives for weather and time.',
    '这个示例按三个部分组织一趟晨间散步：安静的起点、可灵活调整的中途停留，以及轻松的回程。正文会先给出路线，再介绍适合不同天气和时间的备选安排。'
  ]) : '';
  if (scenario === 'markdown') {
    return { summary, blocks: [
      heading(['A morning by the river', '河畔的一个早晨']),
      ...paragraphs.slice(0, 2),
      heading(['Before leaving', '出发之前']),
      ['list', choices],
      paragraphs[2],
      ['table', [
        [['Stop', '停留点'], ['Time', '时间'], ['Plan', '安排']],
        [['Footbridge', '步行桥'], ['20 min', '20 分钟'], ['Walk by the river', '沿河步行']],
        [['Bakery', '面包店'], ['25 min', '25 分钟'], ['Breakfast and a pause', '早餐和休息']],
        [['Public square', '公共广场'], ['15 min', '15 分钟'], ['Pass through or find a bench', '穿过广场或找座位休息']],
        [['Library', '图书馆'], ['Flexible', '灵活安排'], ['Covered rest stop', '带遮挡的休息点']]
      ].map(row => row.map(text))],
      ...paragraphs.slice(3, 5),
      heading(['A route to save', '可保存的路线']),
      ['code', 'river → bakery → public square → library\nif rain: square → covered walkway → return\nif time is short: bakery → footbridge → return'],
      ...paragraphs.slice(5)
    ] };
  }
  if (scenario === 'dynamic') {
    return { summary, blocks: [
      ...paragraphs.slice(0, 2),
      ['component', {
        title: text(['Estimated time at each stop (minutes)', '各站预估用时（分钟）']),
        rows: [
          [['River path', '沿河步道'], 20], [['Bakery', '面包店'], 25],
          [['Public square', '公共广场'], 15], [['Library detour', '图书馆绕行'], 12]
        ].map(([label, value]) => [text(label), value, text(['min', '分钟'])])
      }],
      ...paragraphs.slice(2, 4),
      ['expand'],
      ...paragraphs.slice(4)
    ] };
  }
  return { summary, blocks: paragraphs };
}

function append(parent, name, className) {
  const element = document.createElement(name);
  if (className) element.className = className;
  parent.append(element);
  return element;
}

function textStep(value, createTarget) {
  return { characters: Array.from(value), createTarget };
}

export function responseSteps(container, blocks, preserveAbove) {
  let component;
  return blocks.flatMap(([type, value]) => {
    switch (type) {
      case 'paragraph':
        return textStep(value, () => append(container, 'p'));
      case 'heading':
        return textStep(value, () => append(container, 'h3'));
      case 'code':
        return textStep(value, () => append(append(container, 'pre'), 'code'));
      case 'list': {
        let list;
        return value.map(item => textStep(item, () => {
          list ??= append(container, 'ul');
          return append(list, 'li');
        }));
      }
      case 'table': {
        let table;
        let head;
        let body;
        return value.flatMap((row, rowIndex) => {
          let tr;
          return row.map(cell => textStep(cell, () => {
            if (!table) {
              const wrapper = append(container, 'div', 'stream-table');
              table = append(wrapper, 'table');
              head = append(table, 'thead');
              body = append(table, 'tbody');
            }
            tr ??= append(rowIndex === 0 ? head : body, 'tr');
            const element = append(tr, rowIndex === 0 ? 'th' : 'td');
            if (rowIndex === 0) element.scope = 'col';
            return element;
          }));
        });
      }
      case 'component':
        return { show() {
          const panel = append(container, 'section', 'stream-component');
          append(panel, 'h3').textContent = value.title;
          component = { panel, list: append(panel, 'ul', 'stream-bars'), rows: value.rows };
          showBars(component, 0, 2);
        } };
      case 'expand':
        return { show() {
          preserveAbove(component.panel, () => {
            showBars(component, 2, component.rows.length);
            component.panel.dataset.expanded = 'true';
          });
        } };
      default:
        throw new Error(`Unknown response block: ${type}`);
    }
  });
}

function showBars({ list, rows }, start, end) {
  for (const [label, value, unit] of rows.slice(start, end)) {
    const row = append(list, 'li');
    const text = append(row, 'span');
    text.textContent = label;
    const meter = append(row, 'meter');
    meter.max = 30;
    meter.value = value;
    meter.setAttribute('aria-label', `${label} (${unit})`);
    append(row, 'span').textContent = value;
  }
}
