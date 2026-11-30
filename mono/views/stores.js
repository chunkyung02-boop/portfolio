// 쇼핑몰 랭킹: 쇼핑몰별 상품·수집 회차 요약, 카테고리별 순위와 직전 수집 대비 변동
(() => {
 const { el, api, sideItem, go, n, img, sparkline, saveToBoard, toast } = MONO;
 let stores = [];

 MONO.register('stores', {
  label: '쇼핑몰 랭킹', icon: 'stores',
  async subnav(ctx) {
   if (!stores.length) stores = (await api('/api/stores')).items;
   return [{ label: '전체 쇼핑몰', active: !ctx.sub, onClick: () => go('stores') },
    ...stores.map(st => ({ label: st.name, count: n(st.products), active: ctx.sub === st.id, onClick: () => go('stores', st.id) }))];
  },
  async render(box, ctx) {
   stores = (await api('/api/stores')).items;
   if (ctx.sub) return detail(box, ctx.sub, ctx.params.category || '');
   const head = el('div', 'head'); const t = el('div'); t.append(el('h1', '', '쇼핑몰 랭킹'), el('p', '', '')); head.append(t); box.append(head);
   const panel = el('div', 'panel'); const table = el('table', 'table');
   table.innerHTML = '<thead><tr><th>쇼핑몰</th><th>카테고리</th><th class="num">모은 상품</th><th class="num">수집 회차</th><th>최근 순위 상위</th><th>회차별 상품 수</th><th>마지막 수집</th></tr></thead>';
   const tb = el('tbody');
   stores.forEach(st => {
    const tr = el('tr', 'click'); tr.onclick = () => go('stores', st.id);
    const th = el('td'); const ts = el('div', 'thumbs'); st.thumbs.forEach(s => { const i = el('img'); i.loading = 'lazy'; i.src = img(s); i.alt = ''; ts.append(i); }); th.append(ts);
    const sp = el('td'); sp.append(sparkline(st.series));
    tr.append(el('td', '', st.name), el('td', '', st.categories.map(c => c.name).join(' · ') || '-'), el('td', 'num', n(st.products)), el('td', 'num', n(st.snapshots)), th, sp, el('td', '', (st.latest || '').replace('T', ' ')));
    tb.append(tr);
   });
   table.append(tb); panel.append(table); box.append(panel);
  },
 });

 async function detail(box, id, category) {
  const d = await api(`/api/store?platform=${id}&category=${encodeURIComponent(category)}`);
  const head = el('div', 'head'); const t = el('div'); t.append(el('h1', '', d.name + ' 랭킹'), el('p', '', `수집 ${d.snapshots.length}회 · 마지막 ${(d.snapshots[d.snapshots.length - 1] || '').replace('T', ' ')} · 변동은 직전 수집 대비`)); head.append(t); box.append(head);
  if (d.categories.length > 1) {
   const tabs = el('div', 'tabs');
   d.categories.forEach(c => { const b = el('button', '', c.name); b.setAttribute('aria-pressed', String(c.code === d.category)); b.onclick = () => go('stores', id, { category: c.code }); tabs.append(b); });
   box.append(tabs);
  }
  if (MONO.rankTile && d.items.length) {
   const grid = el('div', 'rank-grid wide');
   d.items.forEach(it => grid.append(MONO.rankTile(it, id)));
   return box.append(grid);
  }
  const panel = el('div', 'panel'); const table = el('table', 'table');
  table.innerHTML = '<thead><tr><th class="num">순위</th><th>변동</th><th>상품</th><th class="num">가격</th><th class="num">할인</th><th></th></tr></thead>';
  const tb = el('tbody');
  d.items.forEach(it => {
   const tr = el('tr');
   const ch = el('td'); ch.append(it.new ? el('span', 'new', 'NEW') : it.change === null ? el('span', 'same', '-') : it.change > 0 ? el('span', 'up', '▲' + it.change) : it.change < 0 ? el('span', 'down', '▼' + Math.abs(it.change)) : el('span', 'same', '='));
   const pc = el('td'); const p = el('a', 'prod'); p.href = it.url || '#'; p.target = '_blank'; p.rel = 'noopener'; p.style.textDecoration = 'none';
   const i = el('img'); i.loading = 'lazy'; i.alt = ''; if (it.image) i.src = img(it.image); const tt = el('div', 't'); tt.append(el('b', '', it.name), el('span', '', it.brand)); p.append(i, tt); pc.append(p);
   const act = el('td'); const s = el('button', 'save', '보드에 저장'); s.onclick = async () => { try { await saveToBoard({ key: it.key, platform: id, image: it.image, title: it.name, account: it.brand, url: it.url, meta: `${it.rank}위` }); s.textContent = '저장됨'; s.classList.add('done'); } catch (e) { toast(e.message); } }; act.append(s);
   tr.append(el('td', 'num', it.rank ?? '-'), ch, pc, el('td', 'num', it.price ? n(it.price) + '원' : '-'), el('td', 'num', it.discount ? it.discount + '%' : '-'), act);
   tb.append(tr);
  });
  table.append(tb); panel.append(table); box.append(panel);
  if (!d.items.length) box.append(el('div', 'empty', '이 카테고리는 아직 수집된 순위가 없어요.'));
 }
})();
