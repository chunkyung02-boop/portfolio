// 기획전 목록: 썸네일 타일 2열, 우클릭(또는 ⋯) 메뉴.
(() => {
 const { el, api, go } = MONO;
 const FILTERS = [['all', '전체'], ['making', '제작 중'], ['draft', '초안'], ['approved', '승인'], ['deleted', '삭제한 항목']];
 const state = {query: '', filter: 'all', brand: '', sort: 'new'};
 const making = row => ['대기', '제작 중', '실패'].includes(row.status);
 const picture = (row, kind) => 'data/img/campaign-' + row.id + '-' + kind + '.webp';
 const page = row => 'campaign-winter.html?id=' + row.id;
 let menu = null;

 function closeMenu() {
  if (!menu) return;
  menu.node.remove();
  menu.opener?.focus({preventScroll: true});
  menu = null;
 }
 document.addEventListener('pointerdown', event => { if (menu && !menu.node.contains(event.target)) closeMenu(); });
 document.addEventListener('keydown', event => {
  if (!menu) return;
  if (event.key === 'Escape') { event.preventDefault(); closeMenu(); return; }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const items = [...menu.node.querySelectorAll('[role=menuitem]')];
  const step = event.key === 'ArrowDown' ? 1 : -1;
  items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
 });
 for (const name of ['scroll', 'resize', 'hashchange']) window.addEventListener(name, closeMenu, true);

 function openMenu(entries, x, y, opener) {
  closeMenu();
  const node = el('div', 'cb-menu');
  node.setAttribute('role', 'menu');
  for (const entry of entries) {
   if (!entry) { node.append(el('hr')); continue; }
   const [label, run, options = {}] = entry;
   const item = el(options.href ? 'a' : 'button', options.danger ? 'danger' : '', label);
   item.setAttribute('role', 'menuitem');
   if (options.href) { item.href = options.href; item.download = options.download; item.onclick = () => setTimeout(closeMenu); }
   else { item.type = 'button'; item.onclick = () => { closeMenu(); run(); }; }
   node.append(item);
  }
  document.body.append(node);
  node.style.left = Math.max(8, Math.min(x, window.innerWidth - node.offsetWidth - 8)) + 'px';
  node.style.top = Math.max(8, Math.min(y, window.innerHeight - node.offsetHeight - 8)) + 'px';
  menu = {node, opener};
  node.querySelector('[role=menuitem]').focus({preventScroll: true});
 }

 MONO.campaignBoard = async root => {
  const board = el('section', 'cb');
  const search = el('input', 'cb-search');
  search.type = 'search'; search.placeholder = '기획전을 검색해보세요'; search.value = state.query;
  search.setAttribute('aria-label', '기획전 검색');
  const tabs = el('div', 'cb-tabs'); tabs.append(el('span', '', '전체'));
  const filters = el('div', 'cb-filters');
  const brand = el('select'); brand.setAttribute('aria-label', '브랜드');
  const bar = el('div', 'cb-bar');
  const count = el('span');
  const sort = el('select'); sort.setAttribute('aria-label', '정렬');
  for (const [value, label] of [['new', '최신순'], ['name', '이름순']]) {
   const option = el('option', '', label); option.value = value; sort.append(option);
  }
  sort.value = state.sort;
  bar.append(count, sort);
  const grid = el('div', 'cb-grid');
  board.append(search, tabs, filters, bar, grid);
  root.append(board);
  let rows = [], seen = '';

  async function change(row, action, extras = {}, done = '') {
   try {
    take(await api('/api/campaigns', {action, id: row.id, ...extras}));
    if (done) MONO.toast(done);
   } catch (error) { MONO.toast(error.message); }
  }

  function entries(row) {
   if (row.deleted) return [['복원', () => change(row, 'restore', {}, '복원했습니다.')]];
   const list = [];
   if (row.version) {
    list.push(['열기', () => { location.href = page(row); }],
     ['새 탭에서 열기', () => window.open(page(row), '_blank', 'noopener')]);
    if (row.current && row.status !== '승인') list.push(['수정 작업대', () => go('campaign-workspace', row.report_id, {proposal: row.proposal})]);
    list.push(null);
   }
   list.push([row.pinned ? '고정 해제' : '상단 고정', () => change(row, row.pinned ? 'unpin' : 'pin')]);
   list.push(['이름 변경', () => {
    const title = window.prompt('목록에 표시할 기획전 이름 (40자 이내)', row.title);
    if (title && title.trim()) change(row, 'rename', {title: title.trim()});
   }]);
   if (row.has_image) list.push(null,
    ['썸네일 저장', null, {href: picture(row, 'thumbnail'), download: 'MONO-' + row.id + '-thumbnail'}],
    ['배너 저장', null, {href: picture(row, 'banner'), download: 'MONO-' + row.id + '-banner'}]);
   if (row.status === '실패') list.push(null, ['다시 시도', () => change(row, 'retry', {}, '제작 대기열에 넣었습니다.')]);
   else if (row.can_rebuild && row.current && !making(row)) {
    list.push(null, ['사진 다시 제작', () => change(row, 'refresh_art', {}, '사진 제작을 시작합니다.')]);
    if (row.seasonal) list.push(['상품 구성부터 다시 제작', () => {
     if (window.confirm('상품 선정과 문구까지 새로 만듭니다. 시작할까요?')) change(row, 'regenerate', {}, '제작을 시작합니다.');
    }]);
   }
   list.push(null, ['삭제', () => change(row, 'delete', {}, "삭제했습니다. '삭제한 항목'에서 복원할 수 있습니다."), {danger: true}]);
   return list;
  }

  function tile(row) {
   const node = el('article', 'cb-tile');
   const open = el('button', 'cb-open'); open.type = 'button';
   const shot = el('span', 'cb-shot');
   if (row.has_image) {
    const image = el('img'); image.src = picture(row, 'thumbnail'); image.alt = ''; image.loading = 'lazy';
    shot.append(image);
   } else shot.append(el('span', 'cb-wait', row.status === '실패' ? '제작 실패' : row.status === '대기' ? '제작 대기' : '제작 중'));
   const badges = el('span', 'cb-badges');
   if (row.pinned) badges.append(el('em', '', '고정'));
   if (making(row) && row.has_image) badges.append(el('em', '', row.status));
   if (Date.now() - new Date(row.created_at).getTime() < 3 * 86400000) badges.append(el('em', '', 'NEW'));
   shot.append(badges);
   const brands = row.brands.length ? row.brands[0] + (row.brands.length > 1 ? ' 외 ' + (row.brands.length - 1) + '개' : '') : '';
   const body = el('span', 'cb-text');
   body.append(el('span', 'cb-kind', row.demo ? '연습용 기획전' : '기획전'), el('strong', '', row.title),
    el('span', 'cb-sub', row.subtitle || row.theme), el('span', 'cb-brand', brands),
    el('span', 'cb-date', row.created_at.slice(0, 10).replaceAll('-', '.') + ' 제작 · ' + row.status));
   if (row.error) body.append(el('span', 'cb-error', row.error));
   open.append(shot, body);
   open.onclick = () => {
    if (row.version && !row.deleted) location.href = page(row);
    else MONO.toast(row.deleted ? '복원한 뒤 열 수 있습니다.' : row.error || '제작이 끝나면 열 수 있습니다.');
   };
   const more = el('button', 'cb-more', '⋯'); more.type = 'button';
   more.setAttribute('aria-label', row.title + ' 메뉴'); more.setAttribute('aria-haspopup', 'menu');
   more.onclick = () => { const box = more.getBoundingClientRect(); openMenu(entries(row), box.right - 180, box.bottom + 4, more); };
   node.oncontextmenu = event => {
    event.preventDefault();
    const box = open.getBoundingClientRect();
    openMenu(entries(row), event.clientX || box.left + 12, event.clientY || box.top + 12, open);
   };
   node.append(open, more);
   return node;
  }

  function draw() {
   filters.replaceChildren();
   for (const [key, label] of FILTERS) {
    const chip = el('button', '', label); chip.type = 'button';
    chip.setAttribute('aria-pressed', String(state.filter === key));
    chip.onclick = () => { state.filter = key; draw(); };
    filters.append(chip);
   }
   const names = [...new Set(rows.flatMap(row => row.brands))].sort((a, b) => a.localeCompare(b, 'ko'));
   if (!names.includes(state.brand)) state.brand = '';
   brand.replaceChildren(...['', ...names].map(name => { const o = el('option', '', name || '브랜드'); o.value = name; return o; }));
   brand.value = state.brand;
   filters.append(brand);
   const words = state.query.trim().toLowerCase();
   const shown = rows.filter(row => row.deleted === (state.filter === 'deleted')
    && (state.filter !== 'making' || making(row)) && (state.filter !== 'draft' || row.status === '초안')
    && (state.filter !== 'approved' || row.status === '승인') && (!state.brand || row.brands.includes(state.brand))
    && (!words || [row.title, row.subtitle, row.theme, ...row.brands].join(' ').toLowerCase().includes(words)));
   if (state.sort === 'name') shown.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
   shown.sort((a, b) => b.pinned - a.pinned);
   count.textContent = '총 ' + shown.length + '개';
   grid.replaceChildren(...shown.map(tile));
   if (!shown.length) grid.append(el('p', 'cb-empty', rows.length ? '조건에 맞는 기획전이 없습니다.' : '매거진에서 트렌드를 승인하면 기획전이 제작됩니다.'));
  }

  function take(data) {
   const next = JSON.stringify(data.campaigns);
   if (next === seen) return;
   seen = next; rows = data.campaigns;
   closeMenu(); draw();
  }

  async function load() {
   try { take(await api('/api/campaigns')); }
   catch (error) { if (!rows.length) grid.replaceChildren(el('p', 'cb-empty', error.message)); }
   setTimeout(poll, rows.some(row => row.status === '대기' || row.status === '제작 중') ? 10000 : 30000);
  }
  function poll() {
   if (board.isConnected) load();  // 다른 화면으로 가면 갱신을 멈춘다
  }
  search.oninput = () => { state.query = search.value; draw(); };
  brand.onchange = () => { state.brand = brand.value; draw(); };
  sort.onchange = () => { state.sort = sort.value; draw(); };
  await load();  // 처음에는 화면이 아직 문서에 붙기 전일 수 있어 바로 읽는다
 };
})();
