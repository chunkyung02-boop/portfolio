(() => {
 const {el, api, img} = MONO;
 function photo(item, cls = '') {
  const figure = el('figure', cls);
  const link = el('a');
  const url = new URL(item.url);
  if (url.protocol !== 'https:') throw new Error('잘못된 원문 링크');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const picture = el('img');
  picture.src = item.asset || img(item.image.replace(/^데이터\//, ''));
  picture.alt = item.caption;
  picture.addEventListener('error', () => picture.replaceWith(el('span', 'mg-missing', '이미지를 불러올 수 없습니다')));
  link.append(picture);
  figure.append(link, el('figcaption', '', item.caption));
  return figure;
 }
 function tags(values) {
  const row = el('div', 'mg-tags');
  row.append(...values.map(value => el('span', '', value)));
  return row;
 }
 function sourceLinks(sources) {
  const row = el('div', 'mg-sources');
  const seen = {};
  for (const source of sources) {
   seen[source.label] = (seen[source.label] || 0) + 1;  // 같은 플랫폼이 여러 번이면 번호로 구분
   const link = el('a', '', seen[source.label] > 1 ? source.label + ' ' + seen[source.label] : source.label);
   let url;
   try { url = new URL(source.url); } catch { continue; }  // 외부 출처 주소가 깨져 있어도 매거진 전체가 멈추지 않게
   if (url.protocol !== 'https:') continue;
   link.href = url.href;
   link.target = '_blank';
   link.rel = 'noopener noreferrer';
   row.append(link);
  }
  return row;
 }
 // 예전 저장본에는 문장 속에 [이름](주소) 링크가 남아 있다. 출처는 아래 링크 줄에 따로 보인다.
 const unlink = text => String(text || '').replace(/\[[^\]]*\]\(\s*https?:\/\/(?:[^\s()]|\([^\s()]*\))*\)/g, '')
  .replace(/https?:\/\/[^\s)\]]+/g, '').replace(/\s*\([\s,;·]*\)/g, '').replace(/\s+([.,])/g, '$1').replace(/\s{2,}/g, ' ').trim();
 const withoutGuessMarks = value => typeof value === 'string' ? value.replace(/\(추정\)\s*/g, '')
  : Array.isArray(value) ? value.map(withoutGuessMarks)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withoutGuessMarks(v)])) : value;
 // 맥락 워커가 웹에서 찾은 문장 {text, sources:[{title,url}]}. 저장본에는 출처 없는 문장 앞에 (추정)이 붙어 있다.
 function claim(value, cls = '') {
  const box = el('div', 'mg-claim' + (cls ? ' ' + cls : ''));
  if (!value?.text) { box.append(el('p', 'mg-note', '확인된 자료 없음')); return box; }
  box.append(el('p', '', unlink(value.text)));
  if (value.sources?.length) box.append(sourceLinks(value.sources.map(s => ({label: s.title || '출처', url: s.url}))));
  return box;
 }
 // 예전 저장본은 사례 설명을 120자에서 잘랐다. 그런 문장은 마지막으로 끝난 문장까지만 보인다.
 const wholeSentences = (text, raw) => String(raw).length === 120 && !/[.!?]$/.test(text)
  ? text.match(/^.*[.!?](?=\s)/)?.[0] || text + '…' : text;
 function cases(rows) {
  const list = el('ol', 'mg-cases');
  for (const row of rows) {
   const item = el('li');
   item.append(el('b', '', row.brand), el('p', '', wholeSentences(unlink(row.what), row.what)), sourceLinks([{label: '원문', url: row.url}]));
   list.append(item);
  }
  return list;
 }
 function hashline(values) {
  return el('p', 'mg-hash', values.join('   '));
 }
 // 검색 추이 선그래프. 선만 SVG로 늘려 그리고 글자는 HTML이라 어느 폭에서도 같은 크기로 읽힌다
 function trendChart(points, terms) {
  const times = points.map(([day]) => Date.parse(day)), span = times.at(-1) - times[0] || 1;
  const x = i => 100 * (times[i] - times[0]) / span, y = value => 100 - value;
  const week = day => day.slice(2).replaceAll('-', '.');
  const peak = points.reduce((best, point, i) => point[1] > points[best][1] ? i : best, 0), last = points.length - 1;
  const box = el('div', 'mg-chart');
  const summary = '가장 높은 주 ' + week(points[peak][0]) + ' (' + points[peak][1] + ') · 마지막 주 ' + week(points[last][0]) + ' (' + points[last][1] + ')';
  const plot = el('div', 'mg-plot');
  plot.tabIndex = 0;
  plot.setAttribute('role', 'img');
  plot.setAttribute('aria-label', terms[0] + ' 검색 추이. ' + summary);
  for (const value of [0, 50, 100]) {
   const line = el('span', 'mg-grid-line');
   line.style.top = y(value) + '%';
   line.append(el('i', '', String(value)));
   plot.append(line);
  }
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', 'M' + points.map((point, i) => x(i).toFixed(2) + ' ' + y(point[1]).toFixed(2)).join('L'));
  svg.append(path);
  plot.append(svg);
  const mark = i => {
   const dot = el('span', 'mg-dot');
   dot.style.left = x(i) + '%';
   dot.style.top = y(points[i][1]) + '%';
   return dot;
  };
  plot.append(mark(peak), mark(last));
  const cross = el('span', 'mg-cross'), tip = el('span', 'mg-tip');
  cross.hidden = tip.hidden = true;
  plot.append(cross, tip);
  let current = last;
  const show = i => {
   current = i;
   cross.hidden = tip.hidden = false;
   cross.style.left = tip.style.left = x(i) + '%';
   tip.style.transform = 'translate(' + (x(i) < 15 ? '0' : x(i) > 85 ? '-100%' : '-50%') + ',-100%)';
   tip.textContent = week(points[i][0]) + ' 주 · ' + points[i][1];
  };
  const hide = () => { cross.hidden = tip.hidden = true; };
  plot.addEventListener('pointermove', event => {
   const area = plot.getBoundingClientRect(), at = 100 * (event.clientX - area.left) / area.width;
   show(points.reduce((best, _, i) => Math.abs(x(i) - at) < Math.abs(x(best) - at) ? i : best, 0));
  });
  plot.addEventListener('pointerleave', hide);
  plot.addEventListener('focus', () => show(current));
  plot.addEventListener('blur', hide);
  plot.addEventListener('keydown', event => {
   const step = {ArrowLeft: -1, ArrowRight: 1}[event.key];
   if (step) { event.preventDefault(); show(Math.min(last, Math.max(0, current + step))); }
  });
  const axis = el('div', 'mg-axis');
  for (let i = 0; i < 5; i++) {
   const index = Math.round(last * i / 4), label = el('span', '', points[index][0].slice(2, 7).replace('-', '.'));
   label.style.left = x(index) + '%';
   axis.append(label);
  }
  const details = el('details', 'mg-chart-table');
  const table = el('table');
  for (const [day, value] of points) {
   const row = el('tr');
   row.append(el('th', '', week(day) + ' 주'), el('td', '', String(value)));
   table.append(row);
  }
  details.append(el('summary', '', '표로 보기'), table);
  box.append(plot, axis, el('p', 'mg-note', summary), details);
  return box;
 }
 // 트렌드마다 받은 추이를 자리에 채운다. 네이버 결과는 저장하지 않으므로 화면을 열 때마다 받는다
 async function fillSearchTrends(slots, edition) {
  let data = null;
  try { data = await api('/api/magazine/search-trend?edition=' + encodeURIComponent(edition)); } catch { }
  for (const {index, node, terms} of slots) {
   const found = data?.trends?.[index];
   node.querySelector('.sk-lines')?.remove();
   if (!found || found.error) node.append(el('p', 'mg-note', '검색 추이를 불러오지 못했어요. 새로고침하면 다시 받아요.'));
   else if (found.points.filter(point => point[1] > 0).length < 8) node.append(el('p', 'mg-note', '「' + terms.join(' · ') + '」은 검색량이 적어 추이를 그리지 않았어요.'));
   else node.append(trendChart(found.points, terms), el('p', 'mg-note', 'NAVER 데이터랩 검색어트렌드 · ' + terms.join(' · ') + ' · ' + data.start + ' ~ ' + data.end
    + ' 주간 · 이 기간 가장 높은 주를 100으로 둔 상대값이며 판매량이 아닙니다.'));
  }
 }
 // 에이전트가 고른 펼침면. 값이 없거나 사진 수와 안 맞으면 이웃과 겹치지 않게 돌려 쓴다
 const SPREADS = {0: ['quote'], 1: ['cover', 'quote'], 2: ['cover', 'quote', 'split'], 3: ['cover', 'quote', 'split', 'grid']};
 function spreadOf(trend, index, previous) {
  const allowed = SPREADS[Math.min(trend.images.length, 3)];
  if (allowed.includes(trend.spread)) return trend.spread;
  const pick = allowed[index % allowed.length];
  return pick === previous && allowed.length > 1 ? allowed[(index + 1) % allowed.length] : pick;
 }
 // 인스타그램 썸네일은 영상 재생 표시가 박혀 있을 수 있어 리드 사진에서 뒤로 보낸다
 function leadFirst(images) {
  const index = images.findIndex(item => item.platform !== 'instagram');
  return index > 0 ? [images[index], ...images.filter((_, i) => i !== index)] : images;
 }
 // 리드 사진의 평균색(흰 배경 제외)을 어둡게 눌러 그 펼침면의 강조색으로 쓴다
 function tintFrom(node, picture) {
  if (!picture) return;
  const apply = () => {
   try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 24;
    const context = canvas.getContext('2d', {willReadFrequently: true});
    context.drawImage(picture, 0, 0, 24, 24);
    const data = context.getImageData(0, 0, 24, 24).data;
    // 채도가 높은 픽셀일수록 크게 쳐서 회색 배경에 묻히지 않는 옷 색을 고른다
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < data.length; i += 4) {
     const top = Math.max(data[i], data[i + 1], data[i + 2]), low = Math.min(data[i], data[i + 1], data[i + 2]);
     if (low > 232) continue;
     const weight = ((top - low) / 255) ** 2 + 0.002;
     r += data[i] * weight; g += data[i + 1] * weight; b += data[i + 2] * weight; n += weight;
    }
    if (!n) return;
    r /= n * 255; g /= n * 255; b /= n * 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let hue = 0;
    if (max !== min) {
     const d = max - min;
     hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
     hue *= 60;
    }
    const light = (max + min) / 2;
    const chroma = max === min ? 0 : (max - min) / (1 - Math.abs(2 * light - 1));
    const saturation = Math.min(Math.round(chroma * 100), 42);
    node.style.setProperty('--mg-accent', `hsl(${Math.round(hue)} ${saturation}% 30%)`);
   } catch { /* 다른 주소의 사진이면 기본 먹색을 쓴다 */ }
  };
  if (picture.complete && picture.naturalWidth) apply();
  else picture.addEventListener('load', apply, {once: true});
 }
 // 문단 첫머리에 굵은 말머리를 붙인 본문(제목 블록을 쌓지 않는다)
 function runIn(label, lines) {
  const node = el('section', 'mg-copy mg-runin');
  lines.forEach((line, index) => {
   const paragraph = el('p');
   if (!index) paragraph.append(el('b', '', label + '  '));
   paragraph.append(line);
   node.append(paragraph);
  });
  return node;
 }
 function section(title, lines) {
  const node = el('section', 'mg-copy');
  node.append(el('h3', '', title), ...lines.map(line => el('p', '', line)));
  return node;
 }
 window.addEventListener('beforeprint', () => {
  const magazine = document.querySelector('#main .mg');
  if (!magazine || document.querySelector('.mg-print')) return;
  const copy = magazine.cloneNode(true);
  copy.classList.add('mg-print');
  document.body.append(copy);
 });
 window.addEventListener('afterprint', () => document.querySelector('.mg-print')?.remove());
 const styleFields = {name: '스타일명', category: '카테고리', headline: '헤드라인', formula: '착장 공식',
  sns: 'SNS', commerce: '커머스', signal: '포착된 장면', insight: '에디터 인사이트', pull_quote: '인용문',
  hashtags: '해시태그', sourcing: '소싱 포인트'};

 function editor(report, onSave, onCancel) {
  const form = el('form', 'mg-editor');
  const controls = [];
  const patch = {};
  function group(target, original, title, fields, open = false) {
   const details = el('details');
   details.open = open;
   details.append(el('summary', '', title));
   for (const [key, label] of Object.entries(fields)) {
    if (!(key in original)) continue;
    const array = Array.isArray(original[key]);
    const inputs = (array ? original[key] : [original[key]]).map((value, index) => {
     const wrapper = el('label', 'mg-field');
     wrapper.append(el('span', '', array ? label + ' ' + (index + 1) : label));
     const input = el('textarea');
     input.required = true;
     input.rows = value.length > 48 ? 3 : 1;
     input.value = value;
     wrapper.append(input);
     details.append(wrapper);
     return input;
    });
    controls.push(() => { target[key] = array ? inputs.map(input => input.value) : inputs[0].value; });
   }
   form.append(details);
  }
  group(patch, report, '시즌 핵심 요약', {title: '제목', subtitle: '부제', summary: '총평', keywords: '키워드', market_read: '시즌 수요 해석'}, true);
  patch.trends = report.trends.map(trend => {
   const target = {};
   group(target, trend, trend.name, styleFields);
   return target;
  });
  if (report.market) patch.market = report.market.map(entry => {
   const target = {};
   group(target, entry, entry.title, {title: '제목', lines: '본문'});
   return target;
  });
  const actions = el('div', 'mg-controls');
  const save = el('button', '', '편집 저장');
  save.type = 'submit';
  const cancel = el('button', '', '취소');
  cancel.type = 'button';
  cancel.addEventListener('click', onCancel);
  const status = el('p', 'mg-status');
  status.setAttribute('role', 'status');
  actions.append(save, cancel);
  form.append(actions, status);
  form.addEventListener('submit', async event => {
   event.preventDefault();
   controls.forEach(read => read());
   save.disabled = cancel.disabled = true;
   status.textContent = '저장 중…';
   try { await onSave(patch); }
   catch (error) { status.textContent = error.message; }
   finally { save.disabled = cancel.disabled = false; }
  });
  return form;
 }

 MONO.register('magazine', {
  label: '트렌드 매거진 리포트', icon: 'reports',
  async render(box, ctx) {
   const edition = ctx.params.edition || '';
   let current, offline = false;
   try {
    current = await api('/api/magazine' + (edition ? '?edition=' + encodeURIComponent(edition) : ''));
   } catch (error) {
    if (error.message !== 'not_found') throw error;
    offline = true;
    const paths = {season: '/magazine-fw-2026.json', sample: '/magazine.json', agent: '/magazine-agent-draft.json'};
    const selected = Object.hasOwn(paths, edition) ? edition : 'season';
    current = {edition: selected, report: await api(paths[selected])};
   }
   // 문장 앞의 (추정) 표시는 보여 주지 않는다. 출처 없는 문장이 해석이라는 안내는 맥락 장 아래에 한 번만 둔다
  const report = withoutGuessMarks(current.report);
   const root = el('article', 'mg');
   const toolbar = el('div', 'mg-toolbar');
   const print = el('button', '', 'PDF로 저장 / 인쇄');
   print.type = 'button';
   print.disabled = true;
   print.addEventListener('click', () => window.print());
   const navigation = el('nav', 'mg-controls');
   for (const [value, label] of [['agent', '최신 편집본'], ['season', 'FW 시즌호'], ['sample', '11월 샘플']]) {
    if (value === 'agent' && !current.has_draft) continue;
    const link = el('a', '', label);
    link.href = '#/magazine?edition=' + value;
    if (value === current.edition) link.setAttribute('aria-current', 'page');
    navigation.append(link);
   }
   const controls = el('div', 'mg-controls');
   const generate = el('button', '', '매거진 생성');
   generate.type = 'button';
   const edit = el('button', '', '편집');
   edit.type = 'button';
   const approve = el('button', '', current.approved_at ? '상품·조건 추가 승인' : '기획전용 승인');
   approve.type = 'button';
   approve.disabled = offline || !current.report.trends.some(trend => trend.sourcing);
   const studio = el('a', '', '기획전 초안 열기');
   studio.hidden = !current.approved_at;
   if (current.approval_id) studio.href = '#/studio/' + current.approval_id;
   approve.onclick = () => {
    const dialog = el('dialog', 'cra-dialog');
    const form = el('form', 'cra-form');
    const theme = el('select');
    current.report.trends.filter(trend => trend.sourcing).forEach(trend => {
     theme.append(el('option', '', trend.name));
    });
    const field = (name, input) => {
     const label = el('label', '', name);
     label.append(input);
     input.required = true;
     return label;
    };
    const target = el('input'), conditions = el('textarea'), guide = el('textarea');
    const products = el('div', 'cra-form');
    const add = el('button', 'btn', '상품 추가');
    add.type = 'button';
    add.onclick = () => {
     if (products.children.length >= 15) return;
     const row = el('fieldset', 'cra-products');
     for (const [name, label, type] of [
      ['title', '상품명', 'text'], ['url', '상품 링크', 'url'],
      ['list_price', '정상가(원)', 'number'], ['sale_price', '판매가(원)', 'number'],
      ['cost', '원가(원)', 'number'], ['stock', '재고(개)', 'number'],
     ]) {
      const input = el('input');
      input.name = name; input.type = type;
      if (type === 'number') { input.min = 0; input.max = 1000000000; input.step = 1; }
      row.append(field(label, input));
     }
     const remove = el('button', 'btn', '상품 삭제');
     remove.type = 'button';
     remove.onclick = () => row.remove();
     row.append(remove);
     products.append(row);
    };
    add.onclick();
    const cancel = el('button', 'btn', '닫기');
    cancel.type = 'button'; cancel.onclick = () => dialog.close();
    const submit = el('button', 'btn dark', '상품·조건 확정 및 승인');
    const message = el('p', 'rp-error');
    message.setAttribute('role', 'status');
    form.append(el('h2', '', '기획전 인계'), field('트렌드', theme), field('대상 고객', target),
     field('협력사 조건', conditions), field('브랜드 가이드·금지 문구', guide), products, add, message, submit, cancel);
    form.onsubmit = async event => {
     event.preventDefault();
     submit.disabled = true;
     message.textContent = '';
     try {
      const rows = [...products.children].map(row => Object.fromEntries([...row.querySelectorAll('input')]
       .map(input => [input.name, input.type === 'number' ? input.valueAsNumber : input.value])));
      const saved = await api('/api/magazine', {action: 'approve', edition: current.edition, revision: current.revision,
       theme: theme.value, target: target.value, conditions: conditions.value, guide: guide.value, products: rows});
      approve.textContent = '상품·조건 추가 승인';
      studio.hidden = false;
      dialog.close();
      MONO.toast(saved.campaign_error ? '승인했습니다. 기획전 제작을 시작하지 못했습니다: ' + saved.campaign_error
       : '승인했습니다. 기획전 제작을 시작했습니다. 기획전 초안에서 확인할 수 있습니다.');
     } catch (error) {
      message.textContent = error.message;
     } finally {
      submit.disabled = false;
     }
    };
    dialog.append(form);
    dialog.addEventListener('close', () => dialog.remove(), {once: true});
    document.body.append(dialog);
    dialog.showModal();
   };
   const status = el('p', 'mg-status');
   status.setAttribute('role', 'status');
   const progressRow = el('div', 'mg-progress');
   progressRow.hidden = true;
   const spinner = el('span', 'mg-spinner');
   spinner.setAttribute('aria-hidden', 'true');
   const percent = el('strong');
   const meter = el('progress');
   meter.max = 100;
   meter.setAttribute('aria-label', '매거진 생성 진행률');
   progressRow.append(spinner, meter, percent);
   const history = el('details', 'mg-history');
   const historyTitle = el('summary', '', '매거진 생성 목록');
   const runList = el('ul');
   history.append(historyTitle, runList);
   let lastRuns = '', timer, starting = false, tracked = '', polling = false;
   const statusLabel = {running: '생성 중', completed: '저장 완료', failed: '실패', interrupted: '중단'};
   async function refreshRuns() {
    if (polling) return;
    polling = true;
    clearTimeout(timer);
    try {
     const {runs} = await api('/api/magazine/runs');
     const active = runs.find(run => run.status === 'running');
     const selected = runs.find(run => run.id === tracked) || runs[0];
     generate.disabled = starting || Boolean(active);
     edit.disabled = starting || Boolean(active) || current.historical;
     progressRow.hidden = !active;
     if (active) {
      meter.value = active.percent;
      percent.textContent = active.percent + '%';
     }
     if (!starting) {
      const message = active ? active.stage : selected
       ? statusLabel[selected.status] + (selected.percent === 100 ? ' · 100%' : '') + (selected.title ? ' · ' + selected.title : selected.error ? ' · ' + selected.error : '')
       : current.has_draft ? '이전에 저장한 편집본이 있습니다.' : '생성한 매거진이 없습니다.';
      if (status.textContent !== message) status.textContent = message;
     }
     const key = JSON.stringify(runs.map(({percent, stage, ...run}) => run));
     if (key !== lastRuns) {
      lastRuns = key;
      historyTitle.textContent = '매거진 생성 목록 (' + runs.length + ')';
      runList.replaceChildren(...runs.map(run => {
       const item = el('li');
       const time = new Date(run.started_at).toLocaleString('ko-KR');
       item.append(el('span', 'mg-run-meta', time + ' · ' + statusLabel[run.status]));
       if (run.status === 'completed') {
        const link = el('a', '', run.title);
        link.href = '#/magazine?edition=' + encodeURIComponent(run.id);
        item.append(link);
       } else if (run.error) {
        item.append(el('span', '', run.error));
       }
       const trace = el('a', 'mg-trace-link', '실행 분석');
       trace.href = '#/trace/workflow?run=' + encodeURIComponent(run.id);
       item.append(trace);
       return item;
      }));
      if (!runs.length) {
       const item = el('li', '', current.has_draft ? '저장된 편집본이 있습니다.' : '생성 기록이 없습니다.');
       if (current.has_draft) {
        const link = el('a', '', '저장된 편집본 열기');
        link.href = '#/magazine?edition=agent';
        item.append(link);
       }
       runList.append(item);
      }
     }
    } catch (error) {
     if (!starting) status.textContent = '생성 상태를 확인하는 중 · ' + error.message;
    } finally {
     polling = false;
     if (root.isConnected) timer = setTimeout(refreshRuns, 2500);
    }
   }
   if (offline) {
    generate.disabled = edit.disabled = true;
    status.textContent = '서버를 다시 시작하면 생성과 편집을 사용할 수 있습니다.';
   }
   const showDraft = async message => {
    MONO.toast(message);
    if (!box.isConnected) return;
    if (location.hash === '#/magazine?edition=agent') await this.render(box, {params: {edition: 'agent'}});
    else MONO.go('magazine', '', {edition: 'agent'});
   };
   generate.addEventListener('click', async () => {
    starting = true;
    generate.disabled = edit.disabled = true;
    status.textContent = '생성 요청 중…';
    try {
     const result = await api('/api/magazine', {action: 'generate'});
     tracked = result.id;
     history.open = true;
     starting = false;
     await refreshRuns();
    } catch (error) {
     starting = false;
     generate.disabled = edit.disabled = false;
     status.textContent = '생성 실패 · ' + error.message;
    }
   });
   edit.addEventListener('click', () => {
    const form = editor(report, async patch => {
     await api('/api/magazine', {action: 'edit', edition: current.edition, revision: current.revision, text: patch});
     await showDraft('편집 내용을 저장했습니다');
    }, () => { box.replaceChildren(layout); refreshRuns(); });
    box.replaceChildren(form);
    form.querySelector('textarea').focus();
   });
   // 후보 넣기·빼기 설정(다음 생성부터 적용). 리포트 화면이 없어져 매거진으로 옮김
   const adjust = el('button', '', '후보·검색어 설정');
   adjust.type = 'button';
   adjust.addEventListener('click', async () => {
    try { await MONO.openG3Adjustments(); } catch (error) { status.textContent = error.message; }
   });
   controls.append(studio, print);
   toolbar.append(navigation, controls, status, progressRow);
   if (report.context_missing) toolbar.append(el('p', 'mg-status', '이번 호는 배경 조사에 실패해 시장 동향·발생 배경·브랜드 사례·전망이 빠졌어요. 다시 생성하면 채워져요.'));
   const layout = el('div', 'mg-layout');  // 생성 목록은 매거진(.mg) 밖 왼쪽 기둥. 인쇄본에도 안 들어간다
   if (!offline) {
    history.open = matchMedia('(min-width: 1200px)').matches;
    layout.append(history);
    edit.disabled = current.historical;
    setTimeout(refreshRuns, 0);
   }

   // 표지: 첫 트렌드의 리드 사진과 마스트헤드·제목·총평
   const cover = el('header', 'mg-page mg-cover');
   const lead = report.trends.slice(1).reverse().flatMap(trend => leadFirst(trend.images).slice(1)).find(item => item.platform !== 'instagram')
    || report.trends[0]?.images?.[0];  // 펼침면 리드가 아니고 바로 뒤 01 펼침면과도 먼 마지막 트렌드의 사진
   // 제목은 폭 전체를 써서 줄바꿈을 줄이고, 그 아래에 총평과 사진을 나란히 둔다
   const head = el('div', 'mg-cover-head');
   head.append(el('p', 'mg-masthead', 'MONO'), el('p', 'mg-date', report.period), el('h1', '', report.title));
   if (report.subtitle) head.append(el('p', 'mg-subtitle', report.subtitle));
   const copy = el('div', 'mg-cover-copy');
   const summary = el('div', 'mg-summary');
   summary.append(...report.summary.map(line => el('p', '', line)));
   copy.append(summary, hashline(report.keywords.map(word => '#' + word.replace(/^#/, ''))));
   cover.append(head);
   if (lead) cover.append(photo(lead, 'mg-cover-photo'));
   cover.append(copy);

   // 목차: 번호는 펼침면 순서와 같다
   const map = el('section', 'mg-page mg-contents');
   map.append(el('h2', '', '트렌드 목차'));
   const grid = el('ol', 'mg-contents-list');
   map.append(grid);
   for (const row of report.review_dropped || []) {  // 원고 검수에서 끝까지 지적돼 뺀 트렌드
    map.append(el('p', 'mg-note', '검수에서 제외 · ' + row.name + ' · ' + row.issue));
   }
   root.append(toolbar, cover, map);

   const extra = report.context;
   if (extra) {  // 멘토 플로우: 시장 동향 → 소비자 행동 변화 → 주요 트렌드 → 향후 전망
    const context = el('section', 'mg-page mg-context');
    const market = el('div');
    market.append(el('h2', '', '시장 동향'), claim(extra.market, 'mg-lead'));
    const consumer = el('div');
    consumer.append(el('h2', '', '소비자 행동 변화'), claim(extra.consumer_shift, 'mg-lead'));
    context.append(market, consumer, el('p', 'mg-note mg-context-note', '웹 공개 자료 기준. 링크가 확인된 출처만 붙였고, 출처 링크가 없는 문장은 에디터 해석입니다.'));
    root.append(context);
   }

   let timeline = null;
   if (report.timeline?.observations?.length) {  // 숫자 근거라 향후 전망 뒤 부록으로 둔다
    timeline = el('section', 'mg-page mg-timeline');
    timeline.append(el('h2', '', '시점별 아우터 수요'));
    if (report.market_read) timeline.append(el('p', 'mg-market-read', report.market_read));
    const list = el('ol', 'mg-timeline-list');
    for (const entry of report.timeline.observations) {
     const item = el('li');
     const date = el('time', '', entry.date);
     date.dateTime = entry.date;
     const copy = el('div');
     copy.append(el('h3', '', entry.label), el('p', '', entry.text), el('p', 'mg-note', entry.scope),
      sourceLinks([{label: '무신사 원문', url: entry.url}]));
     item.append(date, copy);
     list.append(item);
    }
    timeline.append(list, el('p', 'mg-note', report.timeline.comparison_note));
   }

   let previous = '';
   const searchSlots = [];
   report.trends.forEach((trend, index) => {
    const number = String(index + 1).padStart(2, '0');
    const detail = el('section', 'mg-page mg-detail');
    detail.id = 'magazine-style-' + (index + 1);
    detail.tabIndex = -1;
    detail.dataset.spread = spreadOf(trend, index, previous);
    previous = detail.dataset.spread;

    // 목차 한 줄
    const entry = el('li');
    const jump = el('button', 'mg-jump');
    jump.type = 'button';
    jump.append(el('span', 'mg-num', number));
    if (trend.images.length) {
     const thumb = el('img');
     const first = leadFirst(trend.images)[0];
     thumb.src = first.asset || img(first.image.replace(/^데이터\//, ''));
     thumb.alt = '';
     thumb.addEventListener('error', () => thumb.remove());
     jump.append(thumb);
    }
    const label = el('span', 'mg-jump-copy');
    label.append(el('b', '', trend.name), el('span', '', trend.headline));
    jump.append(label);
    jump.addEventListener('click', () => {
     detail.focus({preventScroll: true});
     detail.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    });
    entry.append(jump);
    grid.append(entry);

    // 펼침면: 머리 · 사진 · 인용문 · 본문 · 각주
    const head = el('header', 'mg-spread-head');
    const title = el('div', 'mg-title');
    title.append(el('span', 'mg-num', number), el('h2', '', trend.name));
    head.append(title, el('p', 'mg-deck', trend.headline),
     el('p', 'mg-meta', trend.category + '  ·  ' + trend.formula));
    const photos = el('div', 'mg-photos');
    const ordered = leadFirst(trend.images).map(item => photo(item));
    const pair = el('div', 'mg-pair');
    if (['cover', 'quote'].includes(detail.dataset.spread) && ordered.length > 1) pair.append(...ordered.splice(1));
    photos.dataset.count = ordered.length;
    photos.append(...ordered);
    const quote = el('blockquote', 'mg-quote');
    quote.append(el('p', '', trend.pull_quote || trend.insight[0]));
    detail.append(head);
    if (trend.images.length) detail.append(photos);
    detail.append(quote);
    if (pair.childElementCount) detail.append(pair);

    const body = el('div', 'mg-body');
    if (extra) {
     const origin = el('section', 'mg-copy mg-origin');
     origin.append(el('h3', '', '발생 배경'), claim(trend.context?.background));
     body.append(origin);
    }
    body.append(runIn('포착', trend.signal), runIn('해석', trend.pull_quote ? trend.insight : trend.insight.slice(1)));
    if (extra) {
     const brands = el('section', 'mg-copy');
     brands.append(el('h3', '', '브랜드 사례'));
     brands.append(trend.context?.brand_cases?.length ? cases(trend.context.brand_cases) : el('p', 'mg-note', '확인된 자료 없음'));
     const ahead = el('section', 'mg-copy');
     ahead.append(el('h3', '', '전망'), claim(trend.context?.outlook));
     body.append(brands, ahead);
    }
    const action = el('section', 'mg-copy mg-action');
    action.append(el('h3', '', 'MD 메모'), el('p', '', trend.sourcing), hashline(trend.hashtags));
    body.append(action);
    if (trend.search_terms?.length && !offline) {
     const node = el('section', 'mg-copy mg-search');
     node.append(el('h3', '', '검색 추이'), MONO.skeleton(3));
     body.append(node);
     searchSlots.push({index: String(index), node, terms: trend.search_terms});
    }
    detail.append(body);

    const notes = el('footer', 'mg-notes');
    if (trend.observations?.length > 1) {
     const counts = el('p', 'mg-counts');
     counts.append(el('span', '', '주별 포착 사례'));
     for (const point of trend.observations) {
      const cell = el('span');
      const time = el('time', '', point.week.slice(5));
      time.dateTime = point.week;
      cell.append(time, ' ' + point.count + '건');
      counts.append(cell);
     }
     notes.append(counts, el('p', 'mg-note', '수집 자료에서 일치한 사례 수. 주별 수집 규모에 따라 달라집니다.'));
    }
    if (trend.sources) notes.append(sourceLinks(trend.sources));
    if (notes.childElementCount) detail.append(notes);
    if (trend.images.length) tintFrom(detail, detail.querySelector('.mg-photos img'));
    root.append(detail);
   });
   if (extra) {
    const outlook = el('section', 'mg-page mg-outlook');
    outlook.append(el('h2', '', '향후 전망·시사점'), claim(extra.outlook, 'mg-lead'));
    const plan = el('dl', 'mg-plan');
    for (const trend of report.trends) plan.append(el('dt', '', trend.name), el('dd', '', trend.sourcing));
    outlook.append(el('h3', '', '트렌드별 상품기획·마케팅 시사점'), plan);
    root.append(outlook);
   }
   if (timeline) root.append(timeline);
   if (report.market) {
    const market = el('section', 'mg-page mg-market');
    market.append(el('h2', '', '수요와 컬러 근거'));
    for (const entry of report.market) {
     const group = section(entry.title, entry.lines);
     group.append(sourceLinks(entry.sources));
     market.append(group);
    }
    root.append(market);
   }
   layout.append(root);
   box.replaceChildren(layout);
   const charts = searchSlots.length ? fillSearchTrends(searchSlots, current.edition) : Promise.resolve();
   await Promise.allSettled([...root.querySelectorAll('img')].map(picture => picture.decode()));
   charts.finally(() => { print.disabled = false; });  // 그래프까지 채워진 뒤에 인쇄한다
  }
 });
})();
