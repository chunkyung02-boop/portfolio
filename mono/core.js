// MONO 대시보드 공통: 화면 이동(#/메뉴/세부?조건), 아이콘 레일, 하위 메뉴, 로딩, 알림, 보드 저장
(() => {
 const ICONS = {
  home: '<path d="M4 10.5L12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/>',
  agent: '<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  references: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  accounts: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5"/><path d="M16 5.5a3 3 0 010 5.6M18 14.6c1.4.6 2.3 2 2.6 4.4"/>',
  stores: '<path d="M4 9l1.2-4.5h13.6L20 9"/><path d="M4 9h16v1.5a2.7 2.7 0 01-5.3 0 2.7 2.7 0 01-5.4 0A2.7 2.7 0 014 10.5z"/><path d="M5.5 13v6.5h13V13"/>',
  trends: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  studio: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 15l4.5-4 4 3.5 3-2.5 5.5 4.5"/><circle cx="15.5" cy="9" r="1.6"/>',
  boards: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  reports: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6"/>',
  costs: '<circle cx="12" cy="12" r="8"/><path d="M14.6 9.4c-.4-.9-1.4-1.4-2.6-1.4-1.5 0-2.5.7-2.5 1.8s1 1.5 2.5 1.8 2.5.7 2.5 1.8-1 1.8-2.5 1.8c-1.2 0-2.2-.5-2.6-1.4M12 6.5V8M12 16v1.5"/>',
  trace: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
  errors: '<path d="M12 4l9 15.5H3z"/><path d="M12 10v4.5M12 17.2v.1"/>',
  prompts: '<path d="M5 5h14v10H10l-4 4v-4H5z"/><path d="M8.5 9h7M8.5 12h4"/>',
  rawdata: '<path d="M6 3h8l4 4v14H6zM14 3v5h4"/><circle cx="11.5" cy="14.5" r="2.6"/><path d="M13.4 16.4l2.2 2.2"/>',
  collect: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6"/><path d="M5 12v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-6"/>',
 };
 const PLATFORM = {
  instagram: ['인스타그램', '#c13584'], youtube: ['유튜브', '#e62117'], musinsa: ['무신사', '#141414'], '29cm': ['29CM', '#6b6b67'],
  zigzag: ['지그재그', '#ff5aa5'], ably: ['에이블리', '#ff6a3d'],
 };
 const $ = id => document.getElementById(id);
 const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; };
 const svg = name => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICONS[name] || ''; return s; };
 const n = v => (v === null || v === undefined || v === '') ? '-' : Number(v).toLocaleString('ko-KR');
 const img = path => /^(https?:|data:)/.test(path || '') ? path : '';
 const views = {}, order = [];
 let loaderTimer = 0, toastTimer = 0, renderToken = 0;
 let prevIdx = -1;

 async function api(url, body) {
  const r = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(data.error || '요청을 처리하지 못했어요');
  return data;
 }
 function loading(on) {
  clearTimeout(loaderTimer);
  if (on) loaderTimer = setTimeout(() => $('loader').classList.add('on'), 320);
  else $('loader').classList.remove('on');
 }
 // 화면 안에서 따로 불러오는 자리에 쓰는 빈 줄
 function skeleton(rows = 5) {
  const box = el('div', 'sk-lines'); box.setAttribute('role', 'status'); box.setAttribute('aria-label', '불러오는 중');
  for (let i = 0; i < rows; i++) box.append(el('i', 'sk'));
  return box;
 }
 function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 1800); }

 function parse() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  const [section = 'home', ...rest] = path.split('/').map(decodeURIComponent);
  if (section === 'trend_g' || section === 'reports') { history.replaceState(null, '', '#/magazine'); return {section:'magazine', sub:'', params:{}}; }  // 리포트 화면은 매거진으로 대체됨
  return { section: views[section] ? section : 'home', sub: rest.join('/'), params: Object.fromEntries(new URLSearchParams(query)) };
 }
 function go(section, sub = '', params = {}) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)).toString();
  location.hash = '#/' + section + (sub ? '/' + encodeURIComponent(sub) : '') + (q ? '?' + q : '');
 }

 const groups = {
  references: { label: '레퍼런스 탐색', items: ['references', 'accounts', 'stores', 'promos', 'trends'] },
  studio: { label: '작업', items: ['studio', 'magazine'] },
 };
 function sectionLabel(key) {
  return { accounts: '계정 탐색' }[key] || views[key].label;
 }

 function buildRail() {
  const top = $('rail-top'), bottom = $('rail-bottom');
  const nested = new Set(Object.values(groups).flatMap(group => group.items.slice(1)));
  order.forEach(id => {
   if (nested.has(id)) return;
   const v = views[id];
   if (v.hidden) return;
   const config = groups[id];
   const label = config?.label || v.railLabel || v.label;
   const b = el(config ? 'button' : 'a', 'rail-btn');
   if (config) b.type = 'button';
   else b.href = '#/' + id;
   b.dataset.id = id; b.setAttribute('aria-label', label);
   b.append(svg(v.icon || id), el('span', 'tip', label));
   if (v.beta && !config) b.append(el('span', 'beta', '준비'));
   if (id === 'collect') b.append(el('i', 'dot idle'));
   const target = v.bottom ? bottom : top;
   if (!config) { target.append(b); return; }
   const group = el('div', 'rail-group'); group.dataset.sections = config.items.join(' ');
   const menu = el('nav', 'rail-submenu');
   menu.id = 'rail-submenu-' + id;
   menu.setAttribute('aria-label', label + ' 메뉴');
   b.setAttribute('aria-controls', menu.id);
   b.setAttribute('aria-expanded', 'false');
   menu.inert = true;
   for (const key of config.items) {
    const link = el('a', 'rail-subitem', sectionLabel(key));
    link.href = '#/' + key; link.dataset.id = key; menu.append(link);
   }
   group.append(b, menu); target.append(group);

   let mode = null;
   let closeTimer;
   function setOpen(nextMode) {
    clearTimeout(closeTimer);
    if (!nextMode && menu.contains(document.activeElement)) b.focus();
    mode = nextMode;
    group.classList.toggle('open', Boolean(mode));
    b.setAttribute('aria-expanded', String(Boolean(mode)));
    menu.inert = !mode;
   }
   group.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch' && mode !== 'keyboard') setOpen('hover');
   });
   group.addEventListener('pointerleave', () => {
    if (mode === 'hover') closeTimer = setTimeout(() => setOpen(null), 110);
   });
   b.addEventListener('click', () => {
    setOpen(null);
    go(config.items[0]);
   });
   group.addEventListener('keydown', event => {
    if (['ArrowRight', 'ArrowDown'].includes(event.key) && document.activeElement === b) {
     event.preventDefault();
     setOpen('keyboard'); menu.firstElementChild.focus();
    } else if (event.key === 'Escape' && mode) {
     event.preventDefault();
     setOpen(null);
    }
   });
   group.addEventListener('focusout', event => {
    if (mode === 'keyboard' && !group.contains(event.relatedTarget)) setOpen(null);
   });
   document.addEventListener('pointerdown', event => {
    if (mode && !group.contains(event.target)) setOpen(null);
   });
   menu.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(null);
   });
  });
 }
 function markRail(section) {
  document.querySelectorAll('.rail-btn, .rail-subitem').forEach(link => {
   if (link.dataset.id === section) link.setAttribute('aria-current', 'page');
   else link.removeAttribute('aria-current');
  });
  document.querySelectorAll('.rail-group').forEach(group => {
   group.classList.toggle('section-active', group.dataset.sections.split(' ').includes(section));
  });
 }

 // 사이드 메뉴 도우미
 function sideItem(label, active, onClick, extra) {
  const b = el('button', 'side-item'); b.type = 'button';
  const l = el('span', '', label); b.append(l);
  if (extra !== undefined && extra !== null && extra !== '') b.append(typeof extra === 'string' || typeof extra === 'number' ? el('span', 'count', String(extra)) : extra);
  if (active) b.setAttribute('aria-current', 'true');
  b.onclick = onClick; return b;
 }

 // 레퍼런스 카드(인스타 사진·유튜브 썸네일·쇼핑몰 상품 공통)
 function refCard(item, opts = {}) {
  const card = el('article', 'ref');
  const ph = el(opts.preview ? 'button' : 'a', 'ph');
  if (opts.preview) {
   ph.type = 'button'; ph.setAttribute('aria-label', (item.title || '레퍼런스') + ' 미리보기');
   ph.onclick = () => opts.preview(item);
  } else {
   ph.href = item.url || '#'; ph.target = '_blank'; ph.rel = 'noopener noreferrer';
  }
  if (item.image) { const i = el('img'); i.loading = 'lazy'; i.decoding = 'async'; i.alt = item.title || ''; i.src = img(item.image); i.onerror = () => { i.remove(); ph.append(el('span', 'none', '이미지 없음')); }; ph.append(i); }
  else ph.append(el('span', 'none', '이미지 없음'));
  const body = el('div', 'body');
  const row1 = el('div', 'row1');
  const [pname, color] = PLATFORM[item.platform] || [item.platform, '#999'];
  const pill = el('span', 'pill'); const dot = el('i'); dot.style.background = color; pill.append(dot, document.createTextNode(pname));
  row1.append(pill);
  if (opts.remove) { const r = el('button', 'save done', '빼기'); r.onclick = opts.remove; row1.append(r); }
  else { const s = el('button', 'save', '보드에 저장'); s.onclick = async () => { try { await saveToBoard(item); s.textContent = '저장됨'; s.classList.add('done'); } catch (e) { toast(e.message); } }; row1.append(s); }
  body.append(row1, el('div', 'title', item.title || '(제목 없음)'));
  if (item.account) { const a = el('div', 'sub', (item.platform === 'instagram' ? '@' : '') + item.account); body.append(a); }
  body.append(el('div', 'sub', [item.date, item.meta].filter(Boolean).join(' · ')));
  card.append(ph, body); return card;
 }
 async function saveToBoard(item) {
  let board = 'inbox'; try { board = localStorage.getItem('mono.board') || 'inbox'; } catch { }
  const data = await api('/api/boards', { action: 'add', board, item });
  const b = data.boards.find(x => x.id === board) || data.boards[0];
  toast(`'${b.name}' 보드에 저장했어요`);
 }

 function sparkline(values, w = 90, h = 26) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('width', w); s.setAttribute('height', h); s.classList.add('spark');
  if (!values || values.length < 2) return s;
  const max = Math.max(...values), min = Math.min(...values), span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * (w - 4) + 2},${h - 3 - ((v - min) / span) * (h - 6)}`).join(' ');
  s.innerHTML = `<polyline points="${pts}" fill="none" stroke="#141414" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  return s;
 }

 function renderSidebar(side, ctx) {
  const view = views[ctx.section];
  const group = Object.values(groups).find(config => config.items.includes(ctx.section));
  side.replaceChildren(el('h2', '', group?.label || view.label));
 }

 function categoryBar(section) {
  const group = Object.values(groups).find(config => config.items.includes(section));
  if (!group) return null;
  const links = el('nav', 'category-tabs');
  links.setAttribute('aria-label', group.label + ' 하위 카테고리');
  for (const id of group.items) {
   const active = id === section;
   const link = el('a', 'category-tab', id === 'references' ? '레퍼런스 검색' : sectionLabel(id));
   link.href = '#/' + id;
   if (active) link.setAttribute('aria-current', 'page');
   links.append(link);
  }
  return links;
 }

 // 하위 카테고리: 왼쪽 면을 늘리지 않고 상단 탭 아래 한 줄로 붙는다
 function subTabs(items, label) {
  if (!items || !items.length) return null;
  const nav = el('nav', 'sub-tabs'); nav.setAttribute('aria-label', label + ' 하위 카테고리');
  items.forEach(it => {
   const b = el('button', 'sub-tab'); b.type = 'button';
   b.append(document.createTextNode(it.label));
   if (it.count !== undefined && it.count !== null && it.count !== '') b.append(el('span', 'count', String(it.count)));
   if (it.active) b.setAttribute('aria-current', 'true');
   b.onclick = it.onClick; nav.append(b);
  });
  return nav;
 }
 async function render() {
  const ctx = parse(); const token = ++renderToken;
  document.body.dataset.analyticsScreen = ctx.section;
  window.siteAnalytics?.screen(ctx.section);
  const key = views.dev && views.dev.owns.includes(ctx.section) ? 'dev' : ctx.section;
  const v = views[key];
  markRail(ctx.section);
  const side = $('side'), main = $('main');
  if (v.update && main.dataset.section === key) {  // 같은 메뉴 안 이동은 본문을 다시 만들지 않는다(프레임 유지)
   renderSidebar(side, ctx); if (v.sidebar) await v.sidebar(side, ctx); await v.update(ctx); return;
  }
  document.querySelector('.app').classList.toggle('no-side', !v.sidebar);  // 하위 메뉴가 없는 화면은 왼쪽 면을 접어 본문을 넓힌다
  document.querySelector('.app').classList.toggle('workspace-mode', Boolean(v.workspace));
  renderSidebar(side, ctx);
  main.className = 'main' + (v.flush ? ' flush' : '');
  loading(true);
  try {
   if (v.sidebar) await v.sidebar(side, ctx);
   const box = el('div', 'view');
   const idx = order.indexOf(ctx.section);
   box.dataset.dir = main.dataset.section === key ? 'none' : idx < prevIdx ? 'back' : 'forward';  // 같은 메뉴 안에서 목록을 눌러 바꿀 때는 밀려 들어오는 모션을 쓰지 않는다
   // (다른 메뉴로 갈 때만)  // 메뉴 순서상 앞쪽으로 가면 왼쪽에서, 뒤쪽이면 오른쪽에서 밀려 들어온다
   prevIdx = idx;
   await v.render(box, ctx);
   if (token !== renderToken) return;
   const bar = categoryBar(ctx.section);
   const subBar = v.subnav ? subTabs(await v.subnav(ctx), v.label) : null;
   // 상위 탭과 하위 탭을 한 장의 떠 있는 유리 막대로 묶는다
   let topbar = null;
   if (bar || subBar) { topbar = el('div', 'topbar'); topbar.append(...[bar, subBar].filter(Boolean)); }
   main.replaceChildren(...[topbar, box].filter(Boolean));
   main.scrollTop = 0; main.dataset.section = key;
  } catch (e) {
   if (token === renderToken) main.replaceChildren(el('div', 'empty', '화면을 불러오지 못했어요. ' + e.message));
  } finally { if (token === renderToken) loading(false); }
 }

 async function pollStatus() {
  try {
   const s = await api('/collect/api/status');
   const dot = document.querySelector('.rail-btn[data-id=collect] .dot');
   if (dot) dot.className = 'dot ' + (s.errors ? 'bad' : s.running ? 'ok' : 'idle');
  } catch { }
 }

 const completionKey = 'mono-completion-cursor';
 let completionCursor = Date.now() / 1000;
 const shownCompletions = new Set();
 try {
  const saved = Number(localStorage.getItem(completionKey));
  if (saved > 0 && saved <= completionCursor) completionCursor = saved;
 } catch {}
 // 알림은 화면을 누르거나 닫을 때까지 남긴다. 다른 탭을 보던 중이거나 새로고침해도 놓치지 않도록 브라우저에 보관
 const keptKey = 'mono-completion-kept';
 let kept = [];
 const saveKept = () => { try { localStorage.setItem(keptKey, JSON.stringify(kept)); } catch {} };
 function closeNotice(card, id) {
  card.remove();
  kept = kept.filter(event => event.id !== id);
  saveKept(); syncCloseAll();
 }
 function syncCloseAll() {
  const area = $('job-notifications');
  area.querySelector('.job-notification-clear')?.remove();
  if (area.childElementCount < 2) return;
  const button = el('button', 'job-notification-clear', '알림 모두 닫기');
  button.type = 'button';
  button.onclick = clearNotices;
  area.prepend(button);
 }
 function clearNotices() {
  $('job-notifications').replaceChildren(); kept = []; saveKept();
 }
 // 알림 밖의 화면을 누르면 닫는다. 같은 대시보드 안의 프레임(데이터 수집 화면) 클릭도 포함한다
 function dismissOnClick(event) {
  const area = $('job-notifications');
  if (area.childElementCount && !area.contains(event.target)) clearNotices();
 }
 document.addEventListener('pointerdown', dismissOnClick, true);
 document.addEventListener('load', event => {
  if (event.target.tagName !== 'IFRAME') return;
  try { event.target.contentDocument.addEventListener('pointerdown', dismissOnClick, true); } catch { }
 }, true);
 function showNotice(event) {
    if (shownCompletions.has(event.id)) return;
    shownCompletions.add(event.id);
    const area = $('job-notifications');
    const card = el('div', 'job-notification ' + event.status);
    const result = {ok: '완료', warn: '확인 필요', bad: '실패'}[event.status];
    const link = el('a', 'job-notification-link');
    link.href = event.href;
    const icon = el('span', 'job-notification-icon');
    icon.append(svg(event.href.startsWith('#/collect') ? 'collect' : 'reports'));
    const copy = el('span', 'job-notification-copy');
    copy.append(el('strong', '', event.label), el('span', 'job-notification-result', result));
    const arrow = el('span', 'job-notification-arrow', '›');
    arrow.setAttribute('aria-hidden', 'true');
    link.append(icon, copy, arrow);
    const close = el('button', '', '×');
    close.type = 'button';
    close.setAttribute('aria-label', '알림 닫기');
    close.onclick = () => closeNotice(card, event.id);
    link.addEventListener('click', () => closeNotice(card, event.id));
    card.append(link, close);
    area.prepend(card);
    kept = [...kept.filter(old => old.id !== event.id), event].slice(-8);
    while (area.querySelectorAll('.job-notification').length > 8) area.querySelector('.job-notification:last-child').remove();
    saveKept(); syncCloseAll();
 }
 function restoreNotices() {
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(keptKey)) || []; } catch {}
  saved.forEach(showNotice);
 }
 async function pollCompletions() {
  try {
   const {at, events} = await api('/api/job-completions?since=' + completionCursor);
   events.forEach(showNotice);
   completionCursor = at;
   try { localStorage.setItem(completionKey, String(at)); } catch {}
  } catch {}
  setTimeout(pollCompletions, 5000);
 }

 window.MONO = {
  $, el, svg, n, img, api, skeleton, toast, loading, go, parse, sideItem, refCard, sparkline, saveToBoard, PLATFORM,
  register(id, def) { views[id] = def; order.push(id); },
  rerender: render, markRail, views,
  start() { buildRail(); addEventListener('hashchange', render); if (!location.hash) location.hash = '#/home'; else render(); pollStatus(); setInterval(pollStatus, 15000); restoreNotices(); pollCompletions(); },
 };
})();
