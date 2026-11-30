// 트렌드: 해시태그 빈도(단어 구름·표), 네이버 인기검색어·구글 급상승, 네이버·구글 검색 추이 그래프
(() => {
 const { el, api, sideItem, go, n } = MONO;
 const COLORS = ['#141414', '#c13584', '#3d6fd1', '#0f9b6a', '#e0782f', '#8a8a86', '#b8860b'];
 const SUBS = [['', '해시태그 트렌드'], ['search', '검색어 순위'], ['series', '검색 추이']];
 let cache = null;

 MONO.register('trends', {
  label: '트렌드', icon: 'trends',
  async subnav(ctx) {
   return SUBS.map(([id, label]) => ({ label, active: (ctx.sub || '') === id, onClick: () => go('trends', id) }));
  },
  async render(box, ctx) {
   cache = await api('/api/trends');
   if (ctx.sub === 'search') return search(box);
   if (ctx.sub === 'series') return series(box, ctx.params.src || 'naver');
   return hashtags(box);
  },
 });

 function head(box, title, sub) { const h = el('div', 'head'); const t = el('div'); t.append(el('h1', '', title), el('p', '', sub)); h.append(t); box.append(h); }

 function hashtags(box) {
  head(box, '해시태그 트렌드', '게시물·영상 본문 기준 · 한 시점 빈도');
  const tags = cache.hashtags.filter(item => !['', 'nan', 'none', 'null', 'nat'].includes(item.tag.trim().toLowerCase()));
  // 핵심 키워드(빈도 상위 6개)만 색을 입히고 나머지는 회색으로 물러나게 한다
  const keyColors = ['#6a3fc8', '#1f6fb5', '#0f8a5f', '#c2255c', '#b7791f', '#6d4fd1'.replace('#6d4fd1', '#0b7285')];
  const panel = el('div', 'panel'); panel.append(el('h3', '', '자주 쓰인 해시태그'), el('p', 'cloud-note', '글자가 클수록 자주 등장 · 누르면 레퍼런스 검색'));
  const cloud = el('div', 'cloud'); const max = Math.max(1, ...tags.map(t => t.count));
  cloud.setAttribute('aria-label', '해시태그 워드 클라우드');
  const key0 = i => i < keyColors.length;
  for (const [index, tag] of tags.slice(0, 40).entries()) {
   const button = el('button', 'cloud-word', '#' + tag.tag);
   button.style.fontSize = (key0(index) ? (14 + Math.round((tag.count / max) ** .72 * 30)) : Math.min(18, 13 + Math.round((tag.count / max) * 8))) + 'px';
   const key = index < keyColors.length;
   button.style.setProperty('--word-color', key ? keyColors[index] : '#9a9a93');
   if (!key) button.classList.add('quiet');
   button.title = n(tag.count) + '회 · 레퍼런스 보기';
   button.setAttribute('aria-label', '#' + tag.tag + ' · ' + n(tag.count) + '회');
   button.onclick = () => go('references', '', { q: tag.tag });
   cloud.append(button);
  }
  panel.append(cloud); box.append(panel);
  const p2 = el('div', 'panel'); p2.append(el('h3', '', '해시태그 목록'));
  const table = el('table', 'table'); table.innerHTML = '<thead><tr><th class="num">순위</th><th>해시태그</th><th class="num">빈도</th><th></th></tr></thead>';
  const tb = el('tbody');
  tags.forEach((t, i) => { const tr = el('tr'); const a = el('td'); const b = el('button', 'btn sm', '레퍼런스 보기'); b.onclick = () => go('references', '', { q: t.tag }); a.append(b); tr.append(el('td', 'num', i + 1), el('td', '', '#' + t.tag), el('td', 'num', n(t.count)), a); tb.append(tr); });
  table.append(tb); p2.append(table); box.append(p2);
  if (!tags.length) box.append(el('div', 'empty', '아직 해시태그 자료가 없어요. 수집 관리에서 인스타·유튜브를 돌려 주세요.'));
 }

 function search(box) {
  head(box, '검색어 순위', '네이버 쇼핑인사이트 · 구글 급상승');
  const cols = el('div', 'cols2');
  const groups = {};
  cache.naverPopular.forEach(r => (groups[r.category] = groups[r.category] || []).push(r));
  Object.entries(groups).forEach(([cat, rows]) => {
   const p = el('div', 'panel'); p.append(el('h3', '', `네이버 ${cat} · ${rows[0].period}${rows[0].ages ? ' · ' + rows[0].ages + '대' : ''}`));
   const table = el('table', 'table'); table.innerHTML = '<thead><tr><th class="num">순위</th><th>검색어</th><th></th></tr></thead>';
   const tb = el('tbody'); rows.slice(0, 20).forEach(r => { const tr = el('tr'); const a = el('td'); const b = el('button', 'btn sm', '레퍼런스'); b.onclick = () => go('references', '', { q: r.keyword }); a.append(b); tr.append(el('td', 'num', r.rank), el('td', '', r.keyword), a); tb.append(tr); });
   table.append(tb); p.append(table); cols.append(p);
  });
  const g = el('div', 'panel'); g.append(el('h3', '', '구글 급상승 검색어(한국, 패션 외 포함)'));
  const gt = el('table', 'table'); gt.innerHTML = '<thead><tr><th class="num">순위</th><th>검색어</th><th>검색량 표시</th></tr></thead>';
  const gb = el('tbody'); cache.googleRising.forEach(r => { const tr = el('tr'); tr.append(el('td', 'num', r.rank), el('td', '', r.keyword), el('td', '', r.volume || '-')); gb.append(tr); });
  gt.append(gb); g.append(gt); cols.append(g); box.append(cols);
 }

 function series(box, src) {
  head(box, '검색 추이', '상대 지수(최대 100) · 검색량 아님');
  const seg = el('div', 'seg'); [['naver', '네이버 30일'], ['google', '구글 3개월']].forEach(([id, label]) => { const b = el('button', '', label); b.setAttribute('aria-pressed', String(src === id)); b.onclick = () => go('trends', 'series', { src: id }); seg.append(b); });
  box.append(seg);
  const data = src === 'google' ? cache.googleSeries : cache.naverSeries;
  const panel = el('div', 'panel'); panel.style.marginTop = '14px';
  if (!data.length) { panel.append(el('div', 'empty', '추이 자료가 없어요.')); return box.append(panel); }
  const on = new Set(data.map(d => d.keyword));
  const legend = el('div', 'legend'); const holder = el('div');
  const draw = () => holder.replaceChildren(chart(data.filter(d => on.has(d.keyword)), data));
  data.forEach((d, i) => { const b = el('button'); const sw = el('i'); sw.style.background = COLORS[i % COLORS.length]; b.append(sw, document.createTextNode(d.keyword)); b.setAttribute('aria-pressed', 'true'); b.onclick = () => { on.has(d.keyword) ? on.delete(d.keyword) : on.add(d.keyword); b.setAttribute('aria-pressed', String(on.has(d.keyword))); draw(); }; legend.append(b); });
  panel.append(legend, holder); draw(); box.append(panel);
 }

 function chart(shown, all) {
  const W = 960, H = 300, L = 36, R = 12, T = 12, B = 30;
  const dates = [...new Set(all.flatMap(d => d.points.map(p => p[0])))].sort();
  const max = Math.max(1, ...shown.flatMap(d => d.points.map(p => p[1])));
  const x = i => L + (dates.length > 1 ? (i / (dates.length - 1)) * (W - L - R) : 0);
  const y = v => T + (1 - v / max) * (H - T - B);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="검색 추이 그래프">`;
  for (let k = 0; k <= 4; k++) { const v = (max / 4) * k; s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#ecebe7"/><text x="${L - 6}" y="${y(v) + 4}" font-size="11" text-anchor="end" fill="#8a8a86">${Math.round(v)}</text>`; }
  [0, Math.floor((dates.length - 1) / 2), dates.length - 1].forEach(i => { if (dates[i]) s += `<text x="${x(i)}" y="${H - 8}" font-size="11" text-anchor="middle" fill="#8a8a86">${dates[i].slice(5)}</text>`; });
  shown.forEach(d => {
   const color = COLORS[all.indexOf(d) % COLORS.length];
   const pts = d.points.map(p => `${x(dates.indexOf(p[0])).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ');
   s += `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><title>${d.keyword}</title></polyline>`;
  });
  s += '</svg>';
  const wrap = el('div'); wrap.innerHTML = s; return wrap;
 }
})();
