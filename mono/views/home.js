// 홈: MD가 오늘 볼 변화(순위 급상승·인기 검색어·검토 대기)를 먼저, 누적 자료는 뒤에 둔다
(() => {
 const { el, api, go, n, img, refCard, saveToBoard, toast } = MONO;
 const STORES = [['musinsa', '무신사'], ['29cm', '29CM'], ['zigzag', '지그재그'], ['ably', '에이블리']];

 // 실패해도 다른 영역은 보이도록 영역마다 따로 받는다
 const safe = promise => promise.catch(() => null);

 function section(title, linkText, onLink) {
  const s = el('section', 'home-section');
  const h = el('div', 'home-section-head');
  h.append(el('h2', '', title));
  if (linkText) { const a = el('button', 'text-link', linkText); a.type = 'button'; a.onclick = onLink; h.append(a); }
  s.append(h);
  return s;
 }

 function rankTile(it, platform) {
  const tile = el('article', 'rank-tile');
  const ph = el('a', 'rank-ph'); ph.href = it.url || '#'; ph.target = '_blank'; ph.rel = 'noopener noreferrer';
  if (it.image) { const i = el('img'); i.loading = 'lazy'; i.alt = it.name || ''; i.src = img(it.image); ph.append(i); }
  const no = el('span', 'rank-no' + (it.rank <= 3 ? ' top' : ''), String(it.rank ?? '-'));
  ph.append(no);
  const body = el('div', 'rank-body');
  body.append(el('b', 'rank-brand', it.brand || ''), el('span', 'rank-name', it.name || ''));
  const price = el('div', 'rank-price');
  if (it.discount) price.append(el('em', '', it.discount + '%'));
  price.append(document.createTextNode(it.price ? n(it.price) + '원' : '-'));
  body.append(price);
  const meta = el('div', 'rank-meta');
  if (it.new) meta.append(el('span', 'new', 'NEW'));
  else if (it.change > 0) meta.append(el('span', 'up', '▲' + it.change));
  else if (it.change < 0) meta.append(el('span', 'down', '▼' + Math.abs(it.change)));
  const save = el('button', 'save', '보드에 저장'); save.type = 'button';
  save.onclick = async () => {
   try { await saveToBoard({ key: it.key, platform, image: it.image, title: it.name, account: it.brand, url: it.url, meta: `${it.rank}위` }); save.textContent = '저장됨'; save.classList.add('done'); }
   catch (e) { toast(e.message); }
  };
  meta.append(save); body.append(meta);
  tile.append(ph, body);
  return tile;
 }
 MONO.rankTile = rankTile;

 MONO.register('home', {
  label: '홈', icon: 'home',
  async render(box) {
   const [refs, trends, status, magazine, ...details] = await Promise.all([
    safe(api('/api/references?limit=12')), safe(api('/api/trends')), safe(api('/collect/api/status')), safe(api('/api/magazine').catch(async () => ({report: await api('/magazine-fw-2026.json')}))),
    ...STORES.map(([id]) => safe(api(`/api/store?platform=${id}&category=`))),
   ]);
   const issue = magazine?.report;

   // 직전 수집 대비 움직인 상품(누적 합계 대신 변화를 앞에 둔다)
   const moved = [];
   details.forEach((d, idx) => (d?.items || []).forEach(it => moved.push({ ...it, platform: STORES[idx][0], store: STORES[idx][1] })));
   const rising = moved.filter(it => it.change > 0).sort((a, b) => b.change - a.change);
   const entered = moved.filter(it => it.new);

   // 1. 제목 + 한 줄 요약(할 일과 연결된 숫자만)
   const head = el('div', 'head');
   const t = el('div');
   const today = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
   t.append(el('h1', '', '오늘 현황'), el('p', '', `${today} · 수집 상태 ${status?.updatedAt || '-'} 기준`));
   head.append(t); box.append(head);
   const stats = [
    ['순위 상승', n(rising.length), () => document.getElementById('home-rising')?.scrollIntoView({ behavior: 'smooth' })],
    ['신규 진입', n(entered.length), () => go('stores')],
    ['매거진 검토본', magazine?.has_draft ? '1' : '0', () => go('magazine'), magazine?.has_draft],
    ['수집 오류', status ? n(status.errors) : '-', () => go('collect'), status?.errors > 0],
   ];
   const strip = el('div', 'stat-strip');
   stats.forEach(([label, value, onClick, hot]) => {
    const b = el('button', 'stat' + (hot ? ' hot' : '')); b.type = 'button'; b.onclick = onClick;
    b.append(el('b', '', value), el('span', '', label));
    strip.append(b);
   });
   box.append(strip);

   // 2. 순위 급상승 상품(쇼핑몰 4곳 종합, 직전 수집 대비)
   const rise = section('순위 급상승', '쇼핑몰 랭킹', () => go('stores'));
   rise.id = 'home-rising';
   const picks = (rising.length ? rising : entered).slice(0, 12);
   if (picks.length) {
    rise.append(el('p', 'home-note', rising.length ? '쇼핑몰 4곳 종합 카테고리 · 직전 수집 대비 오른 칸 수 순' : '오른 상품이 없어 새로 들어온 상품을 보여 줘요'));
    const grid = el('div', 'rank-grid dense');
    picks.forEach(it => { const tile = rankTile(it, it.platform); tile.querySelector('.rank-brand').textContent = `${it.store} · ${it.brand || ''}`; grid.append(tile); });
    rise.append(grid);
   } else rise.append(el('div', 'empty', '비교할 이전 수집 회차가 없어요. 같은 쇼핑몰을 한 번 더 수집하면 변동이 보여요.'));
   box.append(rise);

   // 3. 키워드(네이버 인기 검색어 · 해시태그)
   const cols = el('div', 'home-cols');
   const kw = section('네이버 인기 검색어', '검색어 순위', () => go('trends', 'search'));
   const allPopular = trends?.naverPopular || [];
   // 같은 기간에 분류·연령대별 순위가 섞여 있어 첫 묶음만 보여 준다
   const popular = allPopular.filter(p => p.category === allPopular[0].category && p.ages === allPopular[0].ages).slice(0, 10);
   if (popular.length) {
    kw.append(el('p', 'home-note', [popular[0].category, popular[0].ages && popular[0].ages.replace(/,/g, '·') + '대', popular[0].period].filter(Boolean).join(' · ')));
    const ol = el('ol', 'rank-list');
    popular.forEach(p => { const li = el('li'); const b = el('button', '', ''); b.type = 'button'; b.append(el('span', 'no' + (p.rank <= 3 ? ' top' : ''), String(p.rank)), el('span', 'kw', p.keyword)); b.onclick = () => go('references', '', { q: p.keyword }); li.append(b); ol.append(li); });
    kw.append(ol);
   } else kw.append(el('div', 'empty', '인기 검색어 자료가 아직 없어요.'));
   const tags = section('자주 쓰인 해시태그', '해시태그 트렌드', () => go('trends'));
   const top = (trends?.hashtags || []).filter(h => h.tag && h.tag.toLowerCase() !== 'nan').slice(0, 10);
   if (top.length) {
    tags.append(el('p', 'home-note', '수집한 게시물·영상 본문 · 한 시점 빈도(증감 아님)'));
    const max = top[0].count || 1;
    const ol = el('ol', 'rank-list');
    top.forEach((h, idx) => {
     const li = el('li'); const b = el('button'); b.type = 'button';
     const bar = el('i', 'bar'); bar.style.width = Math.max(6, Math.round(h.count / max * 100)) + '%';
     b.append(el('span', 'no' + (idx < 3 ? ' top' : ''), String(idx + 1)), el('span', 'kw', '#' + h.tag), bar, el('span', 'cnt', n(h.count)));
     b.onclick = () => go('references', '', { q: h.tag }); li.append(b); ol.append(li);
    });
    tags.append(ol);
   } else tags.append(el('div', 'empty', '해시태그 자료가 아직 없어요.'));
   cols.append(kw, tags); box.append(cols);

   const rep = section('트렌드 매거진 리포트', '매거진 열기', () => go('magazine'));
   if (issue) {
    const row = el('button', 'report-row'); row.type = 'button'; row.onclick = () => go('magazine');
    row.append(el('strong', '', issue.title), el('span', 'report-terms', issue.keywords.join(' · ')),
     el('span', 'report-date', issue.period));
    rep.append(row);
   } else rep.append(el('div', 'empty', '아직 발행된 매거진이 없어요.'));
   box.append(rep);

   // 5. 최근 수집 레퍼런스(강조 없이 최신순)
   const items = refs?.items || [];
   const recent = section('최근 수집 레퍼런스', '레퍼런스 검색', () => go('references'));
   if (items.length) { const grid = el('div', 'grid reference-grid dense'); items.forEach(it => grid.append(refCard(it))); recent.append(grid); }
   else recent.append(el('div', 'empty', '아직 수집된 레퍼런스가 없어요.'));
   box.append(recent);
  },
 });
})();
