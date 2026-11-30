// 계정 아카이브: 인스타 관찰 계정(팔로워·패션 비중·팔로우 상태)과 계정별 게시물·날짜 타임라인
(() => {
 const { el, api, sideItem, refCard, go, n, img } = MONO;
 const FILTERS = [['', '전체 계정'], ['followed', '팔로우한 계정'], ['pass', '조건 충족'], ['collected', '게시물 수집됨']];

 function verdictBadge(a) {
  if (a.followed === '팔로우 완료' || a.followed === '이미 팔로우 중이거나 버튼 없음') return el('span', 'badge ok', '팔로우');
  if ((a.verdict || '').includes('미충족')) return el('span', 'badge bad', '조건 미충족');
  if ((a.verdict || '').includes('충족') || (a.verdict || '').includes('사용자')) return el('span', 'badge idle', '조건 충족');
  return el('span', 'badge idle', '확인 전');
 }

 MONO.register('accounts', {
  label: '계정 아카이브', icon: 'accounts',
  async subnav(ctx) {
   return FILTERS.map(([id, label]) => ({ label, active: !ctx.sub && (ctx.params.f || '') === id, onClick: () => go('accounts', '', { f: id, q: ctx.params.q }) }));
  },
  async render(box, ctx) {
   if (ctx.sub) return detail(box, ctx.sub, ctx.params.tab || 'posts');
   const f = ctx.params.f || '';
   const q = (ctx.params.q || '').trim().replace(/^@/, '').toLowerCase();
   const all = (await api('/api/accounts')).items;
   const rows = all.filter(a => {
    if (q && !a.account.toLowerCase().includes(q)) return false;
    if (f === 'followed') return ['팔로우 완료', '이미 팔로우 중이거나 버튼 없음'].includes(a.followed);
    if (f === 'pass') return !a.verdict.includes('미충족') && /충족|사용자/.test(a.verdict);
    return f !== 'collected' || a.posts > 0;
   });
   const head = el('div', 'head'); const t = el('div'); t.append(el('h1', '', '계정 아카이브'), el('p', '', `${n(rows.length)}개 계정 · 게시물 많은 순`)); head.append(t); box.append(head);
   const search = el('form', 'searchbar account-search');
   const input = el('input'); input.type = 'search'; input.value = ctx.params.q || '';
   input.placeholder = '인스타그램 계정 아이디 검색'; input.setAttribute('aria-label', '계정 아이디 검색');
   const submit = el('button', 'btn dark', '검색'); submit.type = 'submit';
   search.append(input, submit);
   search.onsubmit = event => { event.preventDefault(); go('accounts', '', { f, q: input.value.trim() }); };
   if (q) {
    const clear = el('button', 'btn', '초기화'); clear.type = 'button';
    clear.onclick = () => go('accounts', '', { f }); search.append(clear);
   }
   box.append(search);
   const panel = el('div', 'panel'); const table = el('table', 'table');
   table.innerHTML = '<thead><tr><th>계정</th><th>상태</th><th class="num">팔로워</th><th class="num">패션 비중</th><th class="num">게시물</th><th>최근 게시</th><th>최근 사진</th></tr></thead>';
   const tb = el('tbody');
   rows.forEach(a => {
    const tr = el('tr', 'click'); tr.onclick = () => go('accounts', a.account);
    const name = el('td'); const p = el('div', 'prod'); const av = el('span', 'avatar', a.account.slice(0, 1).toUpperCase());
    if (a.thumbs[0]) { const i = el('img'); i.src = img(a.thumbs[0]); i.alt = ''; av.replaceChildren(i); }
    const tt = el('div', 't'); tt.append(el('b', '', '@' + a.account), el('span', '', a.found ? '발견: ' + a.found : '')); p.append(av, tt); name.append(p);
    const st = el('td'); st.append(verdictBadge(a));
    const th = el('td'); const ts = el('div', 'thumbs'); a.thumbs.slice(0, 3).forEach(s => { const i = el('img'); i.loading = 'lazy'; i.src = img(s); i.alt = ''; ts.append(i); }); th.append(ts);
    tr.append(name, st, el('td', 'num', n(a.followers)), el('td', 'num', a.fashion === null || a.fashion === undefined ? '-' : Math.round(a.fashion * 100) + '%'), el('td', 'num', n(a.posts)), el('td', '', a.latest || '-'), th);
    tb.append(tr);
   });
   table.append(tb); panel.append(table); box.append(panel);
   if (!rows.length) box.append(el('div', 'empty', '아직 해당하는 계정이 없어요.'));
  },
 });

 async function detail(box, name, tab) {
  const data = await api('/api/account?name=' + encodeURIComponent(name));
  const a = data.account;
  const back = el('button', 'btn sm', '← 계정 목록'); back.onclick = () => go('accounts'); box.append(back);
  const head = el('div', 'acct-head'); head.style.marginTop = '14px';
  const av = el('span', 'avatar', name.slice(0, 1).toUpperCase()); if (data.posts[0] && data.posts[0].image) { const i = el('img'); i.src = img(data.posts[0].image); i.alt = ''; av.replaceChildren(i); }
  const info = el('div'); const h = el('h1', '', '@' + name); h.style.cssText = 'font-size:22px;margin:0 0 6px;letter-spacing:-.5px';
  const kv = el('div', 'kv');
  [['팔로워', n(a.followers)], ['패션 비중', a.fashion === null || a.fashion === undefined ? '-' : Math.round(a.fashion * 100) + '%'], ['수집 게시물', n(data.posts.length)], ['팔로우', a.followed || '안 함'], ['발견 경로', a.found || '-']]
   .forEach(([k, v]) => { const s = el('span', '', k); s.append(el('b', '', v)); kv.append(s); });
  const link = el('a', 'btn sm', '인스타에서 열기 ↗'); link.href = 'https://www.instagram.com/' + encodeURIComponent(name) + '/'; link.target = '_blank'; link.rel = 'noopener';
  info.append(h, kv); head.append(av, info, link); link.style.marginLeft = 'auto'; box.append(head);
  const tabs = el('div', 'tabs');
  [['posts', '수집한 게시물'], ['timeline', '게시 타임라인']].forEach(([id, label]) => { const b = el('button', '', label); b.setAttribute('aria-pressed', String(tab === id)); b.onclick = () => go('accounts', name, { tab: id }); tabs.append(b); });
  box.append(tabs);
  if (!data.posts.length) return box.append(el('div', 'empty', '아직 수집한 게시물이 없어요. 조건을 통과해야 수집돼요.'));
  if (tab === 'timeline') {
   const byDay = {}; data.posts.forEach(p => (byDay[p.date || '날짜 없음'] = byDay[p.date || '날짜 없음'] || []).push(p));
   const tl = el('div', 'timeline');
   Object.keys(byDay).sort().reverse().forEach(d => { const day = el('div', 'tl-day'); day.append(el('h4', '', `${d} · ${byDay[d].length}개`)); const row = el('div', 'tl-row'); byDay[d].forEach(p => { const i = el('img'); i.loading = 'lazy'; i.src = img(p.image); i.alt = p.title || ''; i.title = p.title || ''; row.append(i); }); day.append(row); tl.append(day); });
   box.append(tl);
  } else { const grid = el('div', 'grid'); data.posts.forEach(p => grid.append(refCard(p))); box.append(grid); }
 }
})();
