// 데이터 원본(개발자용): 정제 저장소와 수집 원문을 읽어 '데이터가 어떻게 생겼고 어떻게 추출됐는지' 보여 준다. 읽기 전용
(() => {
 const { el, api, go, toast, img } = MONO;
 const endpoint = '/api/raw-data';
 const wide = matchMedia('(min-width:901px)');
 const text = v => (v === null || v === undefined || v === '') ? '' : (Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v));
 const when = t => (t || '').slice(0, 16).replace('T', ' ');
 const NAME = { instagram: '인스타그램', youtube: '유튜브', tiktok: '틱톡', musinsa: '무신사', '29cm': '29CM', zigzag: '지그재그', ably: '에이블리', naver: '네이버', google_trends: '구글 트렌드' };
 const COLUMNS = {
  sources: ['status', 'platform', 'text', 'reason'], items: ['아이템', '핏', '기장', '색상', '패턴', '질감'], subtypes: ['아이템', '세부종류', '확신'],
  details: ['kind', '아이템', '디테일', '스타일', '요약'], excluded: ['아이템', '색상', 'reason'],
  texts: ['kind', 'text', '아이템', '소재', '스타일·키워드', '브랜드·행사']
 };
 const PLATFORMS = ['instagram', 'youtube', 'musinsa', '29cm', 'zigzag', 'ably', 'naver', 'google_trends', 'tiktok'];
 const STATUSES = ['착장', '상품', '검색어', '보류', '제외'];
 const FEATURE_VIEWS = {
  sns: { title: '착장 사진의 특징', what: '인스타그램·유튜브 착장 사진에서 읽은 아이템별 특징이에요. 정해진 칸(핏·기장·색상·패턴·질감)과 세부종류, 자유 문구(디테일·소재감·포인트)를 아이템 한 줄에 모았어요.' },
  shop: { title: '쇼핑 상품의 특징', what: '무신사·29CM·지그재그·에이블리 상품 사진과 상품명에서 읽은 아이템별 특징이에요. 착장 사진과 같은 칸으로 모았어요.' }
 };

 function button(label, cls, onclick) { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (onclick) b.onclick = onclick; return b; }
 function table(head, rows, cls) {
  const t = el('table', 'rd-table' + (cls ? ' ' + cls : ''));
  const tr = el('tr'); head.forEach(h => tr.append(el('th', '', h)));
  const thead = el('thead'); thead.append(tr); t.append(thead);
  const body = el('tbody'); addRows(body, rows);
  t.append(body); return t;
 }
 // 칸이 null이면 위 칸이 이어진 것(건너뜀), {span, v}면 그 칸을 span줄에 걸쳐 합친다(같은 사진의 아이템을 한 묶음으로 보여 줄 때)
 const SKIP = Symbol("skip");  // 위 칸이 아래로 이어진 자리(건너뜀). 값이 비어 있는 null과 섞이지 않게 따로 둔다
 function addRows(body, rows) { let left = 0; rows.forEach(r => { const row = el('tr'); const first = r[0] && r[0].span; if (first) left = r[0].span; if (left > 1) row.className = 'rd-in'; if (left) left--; r.forEach(c => { if (c === SKIP) return; const td = el('td'); let v = c; if (c && c.span) { td.rowSpan = c.span; td.className = 'rd-merged'; v = c.v; } if (v instanceof Node) td.append(v); else td.textContent = text(v); row.append(td); }); body.append(row); }); }
 // 무한 스크롤 공용: 처음 30건을 보여 주고, 표 끝이 화면 가까이 오면 30건씩 이어 붙인다. 부르면 처음부터 다시 불러오는 함수를 돌려준다
 function infinite(host, fetchPage, headers, cls, rowOf, unit, onFirst) {
  const scroller = document.getElementById('main');
  let gen = 0, busy = false, total = 0, count = 0, tbody = null, tail = null;
  const flat = list => list.flatMap(r => { const x = rowOf(r); return x.rows || [x]; });  // rowOf가 {rows:[...]}를 돌려주면 한 자료가 여러 줄
  const grid = cls === 'tiles';  // 타일 모드: rowOf가 돌려준 노드를 격자에 그대로 붙인다
  const put = rows => { if (grid) rows.forEach(r => tbody.append(rowOf(r))); else addRows(tbody, flat(rows)); };
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) more(); }, { root: scroller, rootMargin: '300px 0px' });
  const tailText = () => { if (tail) tail.textContent = !total ? '조건에 맞는 자료가 없어요.' : count >= total ? '모두 불러왔어요.' : '아래로 내리면 더 불러와요…'; };
  const watch = () => { if (tail && tail.isConnected) { io.unobserve(tail); io.observe(tail); } };
  async function more() {
   if (busy || !tbody || count >= total) return;
   const mine = gen; busy = true;
   let data; try { data = await fetchPage(count); } catch (e) { busy = false; toast(e.message); return; }
   if (mine !== gen) return;
   put(data.rows); count += data.rows.length; total = data.total; if (!data.rows.length) count = total;
   tailText(); busy = false; watch();
  }
  return async function reload() {
   const mine = ++gen; busy = true; host.replaceChildren(MONO.skeleton(10));
   let data; try { data = await fetchPage(0); } catch (e) { busy = false; host.replaceChildren(el('p', 'rp-error', e.message)); return; }
   if (mine !== gen) return;
   if (onFirst) onFirst(data);
   const tbl = grid ? el('div', 'rd-tiles') : table(headers, flat(data.rows), cls);
   tbody = grid ? tbl : tbl.tBodies[0]; if (grid) put(data.rows); total = data.total; count = data.rows.length; tail = el('p', 'rp-note rd-tail');
   host.replaceChildren(...(unit ? [el('p', 'rp-note', '전체 ' + total.toLocaleString('ko-KR') + unit)] : []), tbl, tail); tailText(); busy = false; watch();
  };
 }
 function facts(obj, skip = []) {
  const dl = el('dl', 'rd-facts');
  for (const [k, v] of Object.entries(obj || {})) {
   if (skip.includes(k) || v === null || v === '' || v === 'None') continue;
   dl.append(el('dt', '', k), el('dd', '', text(v)));
  }
  return dl;
 }
 function step(no, title, note) { const h = el('h3', 'rd-step'); h.append(el('span', 'rd-no', no), document.createTextNode(title)); const box = el('section', 'rd-block'); box.append(h); if (note) box.append(el('p', 'rp-note', note)); return box; }
 const bar = (label, done, total) => total ? label + ' ' + done.toLocaleString('ko-KR') + '/' + total.toLocaleString('ko-KR') : label;

 // 사진 타일(상자 없이 사진 + 글). 누르면 onclick
 function tile({ image, plat, name, sub, badge, label, onclick }) {
  const t = el('button', 'rd-tile'); t.type = 'button'; t.setAttribute('aria-label', label || name);
  const box = el('span', 'rd-tile-img');
  if (image) { const i = el('img'); i.src = img(image); i.alt = ''; i.loading = 'lazy'; box.append(i); } else box.append(el('em', '', '사진 없음'));
  if (badge) box.append(el('b', 'rd-tile-n', badge));
  const meta = el('span', 'rd-tile-meta'); meta.append(el('span', 'rd-tile-plat', plat || ''), el('span', 'rd-tile-name', name || ''), el('span', 'rd-tile-id', sub || ''));
  t.append(box, meta); t.onclick = () => onclick(t); return t;
 }
 // 값 팝업: sections=[{h, data}] 값 목록, actions=[[이름, async ({body, btn, close, back}) => …]] 아래 버튼(첫 번째가 크게)
 function popup(title, image, sections, actions, opener) {
  if (document.getElementById('rd-item-modal')) return;
  const back = el('div', 'rd-modal-back'), dlg = el('div', 'rd-modal wide');
  back.id = 'rd-item-modal'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', title);
  const head = el('div', 'rd-modal-head'), closeBtn = el('button', 'rd-modal-x', '닫기'); closeBtn.type = 'button'; closeBtn.setAttribute('aria-label', '닫기');
  head.append(el('h2', '', title), closeBtn);
  const body = el('div', 'rd-modal-body'), foot = el('div', 'rd-modal-foot');
  const drawBody = () => {
   body.replaceChildren();
   if (image) { const i = el('img', 'rd-bigimg'); i.src = img(image); i.alt = ''; body.append(i); }
   sections.forEach(x => { const sec = el('section', 'rd-itemsec'); if (x.h) sec.append(el('h3', '', x.h)); sec.append(facts(x.data)); body.append(sec); });
  };
  drawBody();
  const onKey = e => { if (e.key === 'Escape') close(); };
  const close = () => { back.classList.remove('open'); document.removeEventListener('keydown', onKey); setTimeout(() => { back.remove(); if (opener && opener.isConnected) opener.focus(); }, 260); };
  actions.forEach(([label, fn], idx) => {
   const b = el('button', idx ? 'rd-modal-sub' : 'rd-modal-apply', label); b.type = 'button';
   b.onclick = async () => { try { await fn({ body, btn: b, close, back: drawBody }); } catch (e) { toast(e.message); } };
   foot.append(b);
  });
  dlg.append(head, body); if (actions.length) dlg.append(foot); back.append(dlg); document.body.append(back);
  document.addEventListener('keydown', onKey);
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  closeBtn.onclick = close;
  requestAnimationFrame(() => requestAnimationFrame(() => { back.classList.add('open'); closeBtn.focus(); }));
 }
 // 수집·정제 이력은 팝업 안에서 바로 펼친다(목록 맨 아래에 그리면 무한 스크롤에 밀려 안 보인다)
 const lineageAction = key => ['수집·정제 이력 보기', async ({ body, btn, back }) => {
  const d = await api(endpoint + '?' + new URLSearchParams({ id: key }));
  const label = btn.textContent, orig = btn.onclick, host = el('div', 'rd-detail');
  body.replaceChildren(host); drawLineage(host, d); body.scrollTop = 0;
  btn.textContent = '특징값으로 돌아가기'; btn.onclick = () => { back(); btn.textContent = label; btn.onclick = orig; };
 }];

 // 자료 1건의 이력: 수집 원문 → 정제 → 아이템 → 세부종류 → 디테일
 function drawLineage(host, d) {
  host.replaceChildren();
  const top = el('div', 'rd-top');
  if (d.image) { const image = el('img', 'rd-photo'); image.src = img(d.image); image.alt = '정제에 쓴 사진'; top.append(image); }
  const head = el('div', 'rd-headtext'); head.append(el('h2', '', d.id), el('p', 'rp-note', '아래는 이 자료 1건이 수집에서 판독까지 거친 순서예요.')); top.append(head); host.append(top);

  const s1 = step('1', '수집 원문', d.raw && d.raw.file ? d.raw.file : '');
  // 원문 파일·사진 파일을 이 PC의 기본 프로그램으로 열거나 폴더에서 보여 준다(서버가 이 PC에서 돌고 있어서 가능)
  const openFile = async (path, reveal) => { try { await api('/collect/api/open', { path, reveal }); } catch (e) { toast(e.message); } };
  const actions = el('div', 'rd-actions');
  if (d.raw && d.raw.file) actions.append(button('원문 파일 열기', 'sm', () => openFile(d.raw.file, false)), button('원문 폴더에서 보기', 'sm', () => openFile(d.raw.file, true)));
  if (d.image) actions.append(button('사진 파일 열기', 'sm', () => openFile(d.image, false)));
  if (actions.childNodes.length) s1.append(actions);
  if (d.raw && d.raw.found) s1.append(facts(d.raw.record));
  else s1.append(el('p', 'rp-note', (d.raw && d.raw.reason) || '원문을 찾지 못했어요.'));
  host.append(s1);

  const s2 = step('2', '정제 판정', '정제 에이전트가 사진·상품명을 보고 정한 결과예요.');
  s2.append(facts(d.source, ['id', 'image_file', 'image_sha256', 'observations', 'source_file', 'text']));
  if (d.source.text) s2.append(facts({ '원문 글': d.source.text }));
  if (d.source.observations && typeof d.source.observations === 'object') s2.append(facts(d.source.observations));
  if (d.runs.length > 1) s2.append(el('p', 'rp-note', '정제를 ' + d.runs.length + '번 했어요. 아래는 가장 최근 실행 결과예요.'));
  if (d.prompt) { const row = el('p', 'rp-note', '쓴 지시문: ' + d.prompt + ' '); row.append(button('지시문 보기', 'sm', () => go('prompts', d.prompt))); s2.append(row); }
  host.append(s2);

  if (d.items.length) {
   const s3 = step('3', '아이템과 특징', '정해진 칸(핏·기장·색상·패턴·질감)에 세부종류·디테일을 이어 붙였어요. 비어 있는 칸은 사진에서 확인되지 않은 값이에요.');
   const rows = d.items.map(x => [x.item['아이템'], x.item['핏'], x.item['기장'], x.item['색상'], x.item['패턴'], x.item['질감'], x.subtype ? x.subtype['세부종류'] + (x.subtype['확신'] === '높음' ? '' : '(확신 낮음)') : '',
    x.detail ? text(x.detail['디테일']) : '', x.detail ? [x.detail['소재감'], x.detail['연출'], x.detail['포인트']].filter(Boolean).join(' · ') : '']);
   s3.append(table(['아이템', '핏', '기장', '색상', '패턴', '질감', '세부종류', '디테일', '소재·연출·포인트'], rows, 'rd-wide rd-nw7'));
   host.append(s3);
  }
  if (d.outfits.length) {
   const s4 = step('4', '코디 포인트', '착장 전체를 읽은 값이에요. 시즌·상황만 해석이고 나머지는 사진에서 보이는 것이에요.');
   d.outfits.forEach(o => { const ul = el('ul', 'rd-points'); [['실루엣', o['실루엣']], ['스타일', o['스타일']], ['색 구성', o['색 구성']], ['포인트 요소', o['포인트 요소']], ['요약', o['요약']], ['시즌·상황(해석)', o['시즌·상황']]]
    .forEach(([k, v]) => { if (text(v)) { const li = el('li'); li.append(el('b', '', k + ': '), document.createTextNode(text(v))); ul.append(li); } }); s4.append(ul); });
   host.append(s4);
  }
  if (d.texts && d.texts.length) {
   const s6 = step('텍', '글에서 뽑은 특징', '상품명·검색어·본문·제목 같은 글에서 뽑았어요. 코드가 원문에 실제로 있는 말인지 확인해 없는 말은 버렸어요.');
   d.texts.forEach(t => { const ul = el('ul', 'rd-points'); [['원문', t.text], ['아이템', t['아이템']], ['소재', t['소재']], ['핏·기장', t['핏·기장']], ['디테일', t['디테일']], ['스타일·키워드', t['스타일·키워드']], ['브랜드·행사', t['브랜드·행사']]]
    .forEach(([k, v]) => { if (text(v)) { const li = el('li'); li.append(el('b', '', k + ': '), document.createTextNode(text(v))); ul.append(li); } }); s6.append(ul); });
   host.append(s6);
  }
  if (d.excluded.length) {
   const s5 = step('5', '기본템으로 제외된 아이템', '트렌드 집계에서 뺀 기록이에요(지운 것이 아니에요).');
   s5.append(table(['아이템', '색상', '이유'], d.excluded.map(x => [x['아이템'], x['색상'], x['reason']]))); host.append(s5);
  }
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
 }

 MONO.register('rawdata', {
  label: '특징값 원본', icon: 'rawdata', hidden: true,
  async render(box, ctx) {
   let sets = [], cover = null, fail = null, exp = null;
   const openPath = async (path, reveal) => { try { await api('/collect/api/open', { path, reveal }); } catch (e) { toast(e.message); } };
   const fileButtons = set => { const s = el('span', 'rd-actions'); const p = set.file.replace(/^데이터\//, ''); s.append(button('파일 열기', 'sm', () => openPath(p, false)), button('폴더에서 보기', 'sm', () => openPath(p, true))); return s; };
   const root = el('div', 'rp rd-rp');
   const listWrap = el('details', 'rp-list'), listBody = el('div', 'rp-items'), docWrap = el('section', 'rp-doc');
   const sideBox = el('aside', 'rd-side');  // 오른쪽 열: 파일 만들기·열기 버튼을 세로로 모아 둔다
   listWrap.append(el('summary', '', '데이터 보기'), listBody); root.append(listWrap, docWrap, sideBox); box.replaceChildren(root);
   listWrap.open = wide.matches || !ctx.sub;
   const state = { offset: 0, platform: '', status: '', q: '', extract: '', sort: '', item: [], subtype: [], color: [], fit: [], length: [], pattern: [], texture: [] };

   // 아코디언: 묶음 제목을 누르면 여닫는다. 지금 보고 있는 항목이 든 묶음은 열려 있다
   function group(title, open) {
    const d = el('details', 'rd-group'); d.open = open; d.append(el('summary', '', title)); listBody.append(d); return d;
   }
   function item(parent, sub, title, meta) {
    const row = el('button', 'rp-item' + (sub === ctx.sub ? ' on' : '')); row.type = 'button';
    if (sub === ctx.sub) row.setAttribute('aria-current', 'true');
    row.append(el('b', '', title), el('span', 'rp-meta', meta));
    row.onclick = () => { if (sub !== ctx.sub) go('rawdata', sub); };
    parent.append(row);
   }
   function drawList() {
    listBody.replaceChildren();
    const f = cover.families, files = sets.filter(s => s.name !== 'texts');
    const viewing = ['sns', 'shop', 'texts'].includes(ctx.sub), g1 = group('특징 추출값 보기', viewing || !(files.some(s => s.name === ctx.sub) || ctx.sub === 'failed'));
    item(g1, 'sns', '착장 사진의 특징', bar('아이템 디테일 추출', f.sns.with_detail, f.sns.items));
    item(g1, 'shop', '쇼핑 상품의 특징', bar('아이템 디테일 추출', f.shop.with_detail, f.shop.items));
    const tx = sets.find(s => s.name === 'texts');
    item(g1, 'texts', '글에서 뽑은 특징', '상품명·검색어·본문·제목 ' + (tx ? tx.count.toLocaleString('ko-KR') : 0) + '건');
    const failTotal = fail.kinds.filter(k => k.kind !== 'excluded').reduce((a, k) => a + k.count, 0), exc = fail.kinds.find(k => k.kind === 'excluded');
    const g3 = group('점검', ctx.sub === 'failed');
    item(g3, 'failed', '판독 실패·누락 이미지', '실패 ' + failTotal.toLocaleString('ko-KR') + '장 · 제외 판정 ' + (exc ? exc.count : 0).toLocaleString('ko-KR') + '장(확인용)');
    const g2 = group('원본 파일(개발자용)', files.some(s => s.name === ctx.sub));
    files.forEach(s => item(g2, s.name, s.title, s.count.toLocaleString('ko-KR') + '줄 · ' + s.file.split('/').pop()));
   }

   // 특징 추출값 합본(착장 사진·쇼핑 상품·플랫폼별)
   function drawFeatures(family, platform, detail) {
    const fv = FEATURE_VIEWS[family];
    const head = el('header', 'rp-head');
    head.append(el('h1', '', platform ? (NAME[platform] || platform) + '의 특징' : fv.title));
    docWrap.append(head, el('p', 'pm-what', fv.what));
    const progress = el('p', 'rp-note');
    docWrap.append(progress);
    const bar1 = el('div', 'rd-bar');
    const q = el('input'); q.type = 'search'; q.placeholder = '검색(아이템·색상·디테일…)'; q.value = state.q; q.setAttribute('aria-label', '검색');
    const ex = el('select'); [['', '추출 상태 전체'], ['done', '디테일 추출됨'], ['todo', '디테일 아직 안 됨']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; ex.append(o); }); ex.value = state.extract;
    bar1.append(q, ex);
    // 플랫폼 카테고리(검색창 위): 누르면 그 플랫폼 자료만 보인다
    const chips = el('div', 'rd-chips'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', '플랫폼');
    const fam = cover.families[family], mine = cover.platforms.filter(p => p.family === family);
    const chipDefs = [['', '전체', fam.with_detail, fam.items], ...mine.map(p => [p.platform, NAME[p.platform] || p.platform, p.with_detail, p.items])];
    const chipButtons = chipDefs.map(([v, t, done, total]) => {
     const b = el('button', 'chip', t + ' ' + done.toLocaleString('ko-KR') + '/' + total.toLocaleString('ko-KR')); b.type = 'button'; b.title = '디테일 추출/아이템';
     b.setAttribute('aria-pressed', String(state.platform === v));
     b.onclick = () => { state.platform = v; state.offset = 0; chipButtons.forEach(([x, y]) => x.setAttribute('aria-pressed', String(y === v))); load(); };
     chips.append(b); return [b, v];
    });
    const search = () => { state.q = q.value.trim(); state.extract = ex.value; state.offset = 0; load(); };
    bar1.append(button('찾기', 'dark', search)); q.onkeydown = e => { if (e.key === 'Enter') search(); }; ex.onchange = search;
    // 정렬·세부 필터(아이템·세부종류·색상·핏·기장·패턴·질감): 선택지는 불러올 때마다 이 범위에서 많이 나온 값으로 채운다
    const FILTERS = [['item', '아이템'], ['subtype', '세부종류'], ['color', '색상'], ['fit', '핏'], ['length', '기장'], ['pattern', '패턴'], ['texture', '질감']];
    // 필터 영역을 칩과 모달이 함께 쓴다: 칩을 누르면 모달이 그 칸 탭으로 열리고, 고른 값은 칩과 모달에 똑같이 보인다
    const bar2 = el('div', 'rd-filterbar'), sortLine = el('div', 'rd-sortline'), countEl = el('span', 'rd-count'), sortWrap = el('div', 'rd-sortwrap'), sortBtn = el('button', 'rd-sortbtn'), sortMenu = el('div', 'rd-sortmenu'), fbtn = el('button', 'rd-fbtn'), chipBtns = {};
    let facetCache = {}, lastTotal = 0;
    fbtn.type = 'button'; fbtn.append(el('span', '', '필터'), el('b', 'rd-badge', '')); fbtn.onclick = () => openFilter(fbtn, FILTERS[0][0]);
    bar2.append(fbtn);
    FILTERS.forEach(([k, label]) => { const b = el('button', 'rd-fchip', label); b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.onclick = () => openFilter(b, k); chipBtns[k] = b; bar2.append(b); });
    const clearBtn = el('button', 'rd-tagclear', '전체 해제'); clearBtn.type = 'button'; clearBtn.hidden = true;
    clearBtn.onclick = () => { FILTERS.forEach(([k]) => { state[k] = []; }); state.offset = 0; load(); };
    bar2.append(clearBtn);
    // 정렬은 버튼을 누르면 목록이 펼쳐지는 팝업(고른 항목은 진하게, 나머지는 회색)
    sortBtn.type = 'button'; sortBtn.setAttribute('aria-haspopup', 'listbox'); sortBtn.setAttribute('aria-expanded', 'false'); sortMenu.setAttribute('role', 'listbox');
    const sortOpen = open => { sortWrap.classList.toggle('open', open); sortBtn.setAttribute('aria-expanded', String(open)); };
    sortBtn.onclick = e => { e.stopPropagation(); sortOpen(!sortWrap.classList.contains('open')); };
    const sortOutside = e => { if (!sortWrap.isConnected) { document.removeEventListener('click', sortOutside); return; } if (!sortWrap.contains(e.target)) sortOpen(false); };
    document.addEventListener('click', sortOutside);
    sortWrap.append(sortBtn, sortMenu); sortLine.append(countEl, sortWrap);
    const zone = el('div', 'rd-filterzone'); zone.append(bar2, sortLine); chips.classList.add('rd-platband');
    const activeCount = () => FILTERS.reduce((a, [k]) => a + state[k].length, 0);
    // 색상 칸 견본(대표 태그 이름에 이 말이 들어 있으면 그 색). 모르는 색은 견본 없이 글만 보인다
    const SWATCH = [['청록', '#2aa198'], ['연두', '#a6d96a'], ['검', '#111111'], ['블랙', '#111111'], ['흰', '#ffffff'], ['화이트', '#ffffff'], ['아이보리', '#fffff0'], ['크림', '#f5ecd0'], ['베이지', '#e6c98a'], ['카키', '#6b6b3a'], ['올리브', '#6b6b3a'], ['회', '#9a9a9a'], ['그레이', '#9a9a9a'], ['은', '#c8c9cc'], ['실버', '#c8c9cc'], ['금', '#d4a933'], ['골드', '#d4a933'], ['갈', '#6b4423'], ['브라운', '#6b4423'], ['카멜', '#c68a2e'], ['남', '#1f3558'], ['네이비', '#1f3558'], ['하늘', '#8ec9f0'], ['연청', '#8ec9f0'], ['청', '#2a62d6'], ['파란', '#2a62d6'], ['파랑', '#2a62d6'], ['블루', '#2a62d6'], ['민트', '#7fd8c4'], ['초록', '#2e8b57'], ['녹', '#2e8b57'], ['그린', '#2e8b57'], ['노랑', '#f4d03f'], ['노란', '#f4d03f'], ['옐로', '#f4d03f'], ['주황', '#f08a24'], ['오렌지', '#f08a24'], ['분홍', '#ff8fb0'], ['핑크', '#ff8fb0'], ['빨', '#e5121c'], ['레드', '#e5121c'], ['와인', '#7a1f3d'], ['버건디', '#7a1f3d'], ['보라', '#7a4cc2'], ['퍼플', '#7a4cc2']];
    const swatchOf = v => (SWATCH.find(([key]) => v.includes(key)) || [])[1] || '';
    function openFilter(opener, startKey) {
     if (document.getElementById('rd-filter-modal')) return;
     const draft = Object.fromEntries(FILTERS.map(([k]) => [k, [...state[k]]]));
     let current = startKey, shown = 40;
     const back = el('div', 'rd-modal-back'), dlg = el('div', 'rd-modal');
     back.id = 'rd-filter-modal'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', '필터');
     const head = el('div', 'rd-modal-head'), headBtns = el('div', 'rd-modal-headbtns'), reset = el('button', 'rd-modal-reset', '초기화'), closeBtn = el('button', 'rd-modal-x', '닫기');
     reset.type = 'button'; closeBtn.type = 'button'; closeBtn.setAttribute('aria-label', '닫기'); headBtns.append(reset, closeBtn); head.append(el('h2', '', '필터'), headBtns);
     const tabs = el('div', 'rd-tabs'), tabBtns = {}, body = el('div', 'rd-modal-body'), foot = el('div', 'rd-modal-foot'), apply = el('button', 'rd-modal-apply');
     tabs.setAttribute('role', 'tablist'); apply.type = 'button'; foot.append(apply);
     FILTERS.forEach(([k]) => { const t = el('button', 'rd-tab'); t.type = 'button'; t.setAttribute('role', 'tab'); t.onclick = () => show(k); tabBtns[k] = t; tabs.append(t); });
     const setApply = n => apply.replaceChildren(el('b', '', n.toLocaleString('ko-KR')), document.createTextNode('장의 사진보기'));
     setApply(lastTotal);
     // 고를 때마다 결과 개수만 가볍게 다시 물어본다(0.2초 쉬었다가, 늦게 온 답은 버림)
     let timer = 0, seq = 0;
     const preview = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
       const mine = ++seq;
       try {
        const p = new URLSearchParams({ view: 'features', family, platform: platform || state.platform, state: state.extract, q: state.q, offset: 0, limit: 1, sort: state.sort, ...Object.fromEntries(FILTERS.map(([k]) => [k, draft[k].join(',')])) });
        const r = await api(endpoint + '?' + p); if (mine === seq) setApply(r.total);
       } catch { /* 개수 미리보기만 실패한 것이라 그대로 둔다 */ }
      }, 200);
     };
     const marks = () => FILTERS.forEach(([k, label]) => { tabBtns[k].textContent = draft[k].length ? label + ' ' + draft[k].length : label; tabBtns[k].setAttribute('aria-selected', String(k === current)); });
     const drawOptions = () => {
      body.replaceChildren();
      const list = facetCache[current] || [], grid = el('div', 'rd-grid');
      const values = [...list.map(f => [f.value, f.count]), ...draft[current].filter(v => !list.some(f => f.value === v)).map(v => [v, 0])];
      if (!values.length) body.append(el('p', 'rp-note', '고를 수 있는 값이 없어요.'));
      values.slice(0, shown).forEach(([v, n]) => {
       const row = el('button', 'rd-row'); row.type = 'button'; row.setAttribute('role', 'checkbox'); row.setAttribute('aria-checked', String(draft[current].includes(v)));
       row.append(el('i', 'rd-check'));
       const sw = current === 'color' ? swatchOf(v) : '';
       if (sw) { const s = el('i', 'rd-swatch'); s.style.background = sw; row.append(s); }
       row.append(el('span', 'rd-name', v), el('em', '', n.toLocaleString('ko-KR')));
       row.onclick = () => { const k = current; draft[k] = draft[k].includes(v) ? draft[k].filter(x => x !== v) : [...draft[k], v]; row.setAttribute('aria-checked', String(draft[k].includes(v))); marks(); preview(); };
       grid.append(row);
      });
      body.append(grid);
      if (values.length > shown) { const more = el('button', 'rd-more', '더보기'); more.type = 'button'; more.onclick = () => { shown += 60; drawOptions(); }; body.append(more); }
     };
     const show = k => { current = k; shown = 40; marks(); drawOptions(); body.scrollTop = 0; tabBtns[k].scrollIntoView({ inline: 'nearest', block: 'nearest' }); };
     dlg.append(head, tabs, body, foot); back.append(dlg); document.body.append(back);
     const onKey = e => { if (e.key === 'Escape') close(); };
     const close = () => { back.classList.remove('open'); document.removeEventListener('keydown', onKey); setTimeout(() => { back.remove(); if (opener.isConnected) opener.focus(); }, 260); };
     document.addEventListener('keydown', onKey);
     back.addEventListener('mousedown', e => { if (e.target === back) close(); });
     closeBtn.onclick = close;
     reset.onclick = () => { FILTERS.forEach(([k]) => { draft[k] = []; }); marks(); drawOptions(); preview(); };
     apply.onclick = () => { FILTERS.forEach(([k]) => { state[k] = draft[k]; }); state.offset = 0; close(); load(); };
     show(current);
     requestAnimationFrame(() => requestAnimationFrame(() => { back.classList.add('open'); closeBtn.focus(); }));
    }
    function fillFilters(data) {
     facetCache = data.facets || {}; lastTotal = data.total;
     sortMenu.replaceChildren();
     const sortList = [['', '기본 순서'], ...data.sorts.map(x => [x.value, x.label])];
     sortBtn.textContent = (sortList.find(([v]) => v === state.sort) || sortList[0])[1];
     sortList.forEach(([v, t]) => {
      const b = el('button', 'rd-sortitem', t); b.type = 'button'; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(v === state.sort));
      b.onclick = () => { state.sort = v; state.offset = 0; sortOpen(false); load(); };
      sortMenu.append(b);
     });
     countEl.textContent = '사진 ' + data.total.toLocaleString('ko-KR') + '장 · 아이템 ' + (data.item_total || 0).toLocaleString('ko-KR') + '개';
     const n = activeCount(), badge = fbtn.querySelector('.rd-badge'); badge.textContent = n ? String(n) : ''; badge.hidden = !n; fbtn.classList.toggle('on', n > 0);
     FILTERS.forEach(([k, label]) => { const c = state[k].length; chipBtns[k].textContent = c ? label + ' ' + c : label; chipBtns[k].classList.toggle('on', c > 0); });
     clearBtn.hidden = !n;
    }
    const listHost = el('div', 'rd-records');
    const headBlock = el('div', 'rd-head'); headBlock.append(bar1, chips, zone);
    const note = el('p', 'rp-note', '"안 됨"은 디테일 판독을 아직 하지 않은 아이템이에요. 정해진 칸 값은 정제 때 이미 들어 있어요.');
    // 위쪽 버튼·제목은 스크롤하면 위로 밀려 올라가고, 검색·필터 줄만 화면 위에 남는다(높이가 변하지 않아 흔들리지 않는다)
    const sticky = el('div', 'rd-sticky'); sticky.append(headBlock);
    docWrap.append(note, sticky, listHost, detail);
    const featParams = offset => new URLSearchParams({ view: 'features', family, platform: platform || state.platform, state: state.extract, q: state.q, offset, limit: 30, sort: state.sort, ...Object.fromEntries(FILTERS.map(([k]) => [k, state[k].join(',')])) });
    // 사진 타일: 같은 사진에서 나온 아이템은 한 타일로 묶는다(화면에서만 묶고 데이터 파일은 그대로). 누르면 특징값 팝업이 열린다
    const idOf = g => String(g.key).split(':').slice(1).join(':') || String(g.key);
    const rowOf = g => {
     const names = [...new Set(g.items.map(x => text(x.item['아이템'])).filter(Boolean))].join(' · ') || '아이템 없음';
     const todo = g.items.filter(x => !x.extracted).length;
     return tile({ image: g.image, plat: NAME[g.platform] || g.platform, name: names, sub: idOf(g) + (todo ? ' · 디테일 안 됨 ' + todo : ''), badge: '아이템 ' + g.items.length, label: (NAME[g.platform] || g.platform) + ' ' + idOf(g) + ' 특징값 보기',
      onclick: t => popup((NAME[g.platform] || g.platform) + ' · ' + idOf(g), g.image, g.items.map(x => { const d = x.detail || {}; return { h: text(x.item['아이템']) || '아이템' + (x.extracted ? '' : ' · 디테일 아직 안 됨'), data: { '핏': x.item['핏'], '기장': x.item['기장'], '색상': x.item['색상'], '패턴': x.item['패턴'], '질감': x.item['질감'], '세부종류': x.subtype, '디테일': d['디테일'], '소재감': d['소재감'], '연출': d['연출'], '포인트': d['포인트'], '확신': d['확신'] } }; }), [lineageAction(g.key)], t) });
    };
    const load = infinite(listHost, o => api(endpoint + '?' + featParams(o)), [], 'tiles', rowOf, '', data => {
     fillFilters(data);
     progress.textContent = '이 범위의 아이템 ' + data.scope_total.toLocaleString('ko-KR') + '개 중 디테일 추출 ' + data.scope_done.toLocaleString('ko-KR') + '개 · 아직 안 됨 ' + (data.scope_total - data.scope_done).toLocaleString('ko-KR') + '개';
    });
    load();
   }

   // 원본 파일(줄 단위)과 글 특징
   function drawDataset(set, detail) {
    const head = el('header', 'rp-head');
    head.append(el('h1', '', set.title), el('p', 'rp-sub', set.file + ' · ' + set.count.toLocaleString('ko-KR') + '줄 · 마지막 수정 ' + when(set.updated)));
    docWrap.append(head, fileButtons(set), el('p', 'pm-what', set.what));
    const how = el('ol', 'rd-how'); set.how.forEach(h => how.append(el('li', '', h))); docWrap.append(el('h2', 'rd-h', '어떻게 만들어지나'), how);
    const names = Object.values(set.prompts || {});
    if (names.length) { const p = el('p', 'rp-note', '쓰는 지시문: '); [...new Set(names)].forEach(n => p.append(button(n, 'sm', () => go('prompts', n)), document.createTextNode(' '))); docWrap.append(p); }
    const counts = set.by_platform ? Object.entries(set.by_platform).map(([k, v]) => (NAME[k] || k) + ' ' + v).join(' · ') + '  /  ' + Object.entries(set.by_status).map(([k, v]) => k + ' ' + v).join(' · ') : (set.by_kind ? Object.entries(set.by_kind).map(([k, v]) => k + ' ' + v).join(' · ') : '');
    if (counts) docWrap.append(el('p', 'rp-note', '구성: ' + counts));
    const cols = el('details', 'rd-cols'); cols.append(el('summary', '', '열 설명과 예시(' + set.fields.length + '개)'));
    cols.append(table(['열', '뜻', '예시'], set.fields.map(f => [f.name, f.help, text(f.example)]))); docWrap.append(cols);

    docWrap.append(el('h2', 'rd-h', '실제 줄'));
    const bar1 = el('div', 'rd-bar');
    const q = el('input'); q.type = 'search'; q.placeholder = '검색(아이템·상품명·ID…)'; q.value = state.q; q.setAttribute('aria-label', '검색'); bar1.append(q);
    let plat, stat;
    if (set.name === 'sources') {
     plat = el('select'); [['', '플랫폼 전체'], ...PLATFORMS.map(p => [p, NAME[p] || p])].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; plat.append(o); }); plat.value = state.platform;
     stat = el('select'); [['', '상태 전체'], ...STATUSES.map(p => [p, p])].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; stat.append(o); }); stat.value = state.status;
     bar1.append(plat, stat);
    }
    const search = () => { state.q = q.value.trim(); state.platform = plat ? plat.value : ''; state.status = stat ? stat.value : ''; state.offset = 0; load(); };
    bar1.append(button('찾기', 'dark', search)); q.onkeydown = e => { if (e.key === 'Enter') search(); };
    const listHost = el('div', 'rd-records');
    const sticky = el('div', 'rd-sticky'); sticky.append(bar1); docWrap.append(sticky, listHost, detail);

    const cs = COLUMNS[set.name] || [];
    const load = infinite(listHost, o => api(endpoint + '?' + new URLSearchParams({ set: set.name, offset: o, limit: 30, q: state.q, platform: state.platform, status: state.status })), [], 'tiles', r => {
     const row = r.row || {}, pl = row.platform ? (NAME[row.platform] || row.platform) : set.title;
     const name = cs.map(c => text(row[c])).filter(Boolean).slice(0, 3).join(' · ') || String(r.key);
     return tile({ image: r.image, plat: pl, name, sub: String(r.key), label: String(r.key) + ' 값 보기',
      onclick: t => popup(pl + ' · ' + String(r.key), r.image, [{ data: row }], [lineageAction(r.key)], t) });
    }, '줄');
    load();
   }

   // 판독 실패·누락 이미지: 유형별(정제 안 됨, 디테일 판독 실패, 사진 파일 없음, 정제 보류, 제외 판정)로 모아 본다
   function drawFailed(detail) {
    const head = el('header', 'rp-head'); head.append(el('h1', '', '판독 실패·누락 이미지'));
    docWrap.append(head, el('p', 'pm-what', '판독이 안 됐거나 정제에서 빠진 사진을 모았어요. 유형을 골라 어떤 사진이 왜 빠졌는지 확인하세요. 제외 판정은 실패가 아니라 "옷이 아니라고 뺀 사진"이라, 잘못 뺀 것이 없는지 보는 용도예요.'));
    const st = { kind: '', platform: '', offset: 0 };
    const chips = el('div', 'rd-chips'), note = el('p', 'rp-note'), bar1 = el('div', 'rd-bar'), listHost = el('div', 'rd-records');
    const plat = el('select'); plat.setAttribute('aria-label', '플랫폼'); plat.onchange = () => { st.platform = plat.value; st.offset = 0; load(); };
    bar1.append(plat); const sticky = el('div', 'rd-sticky'); sticky.append(chips, note, bar1); docWrap.append(sticky, listHost, detail);
    const open = async (path, reveal) => { try { await api('/collect/api/open', { path, reveal }); } catch (e) { toast(e.message); } };
    let title = {};
    const load = infinite(listHost, o => api(endpoint + '?' + new URLSearchParams({ view: 'failures', kind: st.kind, platform: st.platform, offset: o, limit: 30 })), [], 'tiles', r => {
     const kind = title[r.kind] || r.kind, pl = NAME[r.platform] || r.platform, short = String(r.key).split('/').pop();
     const acts = []; if (r.has_source) acts.push(lineageAction(r.key));
     if (r.file) acts.push(['사진 열기', async () => open(r.file, false)], ['폴더에서 보기', async () => open(r.file, true)]);
     return tile({ image: r.image, plat: pl, name: r.reason || kind, sub: kind + ' · ' + short, badge: kind, label: pl + ' ' + short + ' 실패 내용 보기',
      onclick: t => popup(pl + ' · ' + short, r.image, [{ data: { '유형': kind, '플랫폼': pl, 'ID': r.key, '이유': r.reason, '파일': r.file } }], acts, t) });
    }, '장', data => {
     if (!plat.options.length) { [['', '플랫폼 전체'], ...data.platforms.map(p => [p, NAME[p] || p])].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; plat.append(o); }); }
     const failTotal = data.kinds.filter(k => k.kind !== 'excluded').reduce((a, k) => a + k.count, 0);
     chips.replaceChildren();
     [['', '실패 전체', failTotal, ''], ...data.kinds.map(k => [k.kind, k.title, k.count, k.note])].forEach(([v, t, c, n]) => {
      const b = el('button', 'chip', t + ' ' + c.toLocaleString('ko-KR')); b.type = 'button'; b.setAttribute('aria-pressed', String(st.kind === v));
      b.onclick = () => { st.kind = v; st.offset = 0; load(); }; chips.append(b); if (st.kind === v) note.textContent = n || '정제 안 됨·디테일 판독 실패·사진 파일 없음·보류를 모두 보여 줘요.';
     });
     title = Object.fromEntries(data.kinds.map(k => [k.kind, k.title]));
    });
    load();
   }

   function drawDoc() {
    docWrap.replaceChildren();
    const detail = el('div', 'rd-detail');
    // 상단 한 줄: 제품 선정 데이터 다시 만들기 + 파일 열기 메뉴. 상태는 아래 한 줄 글로만 보인다
    let fuse = null;
    const top = el('div', 'rd-top'), topMsg = el('p', 'rp-note rd-topmsg'), msgParts = { export: '', fuse: '' };
    const menu = el('details', 'rd-menu'), menuList = el('div', 'rd-menu-list');
    menu.append(el('summary', 'btn sm', '파일 열기'), menuList);
    const showMsg = () => { topMsg.textContent = [msgParts.export, msgParts.fuse].filter(Boolean).join(' · '); };
    const entry = (label, path, reveal) => { const b = el('button', 'rd-menu-item', label); b.type = 'button'; b.onclick = () => { menu.open = false; openPath(path, reveal); }; return b; };
    // 이름만 보고 무슨 파일인지 알 수 있게: 사진에서 읽은 값 3종, 글에서 읽은 값 1종
    const SRC_LABEL = { details: '이미지 디테일 특징', items: '이미지 아이템 특징', subtypes: '이미지 세부 종류', texts: '글 특징' };
    const drawMenu = () => {
     menuList.replaceChildren();
     const add = (title, items) => { const rows = items.filter(Boolean); if (rows.length) menuList.append(el('span', 'rd-menu-title', title), ...rows); };
     add('제품 선정 데이터(특징값 한 파일)', fuse && fuse.exists ? [entry('제품 선정 데이터', fuse.path, false), entry('폴더에서 보기', fuse.path, true)] : []);
     add('특징 추출 원본(JSON)', ['details', 'items', 'subtypes', 'texts'].map(name => { const s = sets.find(x => x.name === name); return s ? entry(SRC_LABEL[name] + ' · ' + s.count.toLocaleString('ko-KR') + '줄', s.file.replace(/^데이터\//, ''), false) : null; }));
    };
    // 제품 선정 데이터: 특징 추출 원문 4개(아이템·세부종류·디테일·텍스트)의 줄을 요약 없이 한 파일에 모은 것. 특징값은 이 파일 하나로 관리한다
    const showFuse = s => {
     fuse = s; drawMenu();
     if (!s.exists) { msgParts.fuse = '제품 선정 데이터 아직 없음(수집 뒤 사이클이 끝나면 만들어져요)'; showMsg(); return; }
     const c = s.counts || {};
     msgParts.fuse = `제품 선정 데이터 ${when(s.made_at)} · ` + Object.keys(c).map(k => k + ' ' + Number(c[k]).toLocaleString('ko-KR')).join(' · ') + (s.fresh ? '' : ' · 정제 결과가 더 새로워요(다시 만들기)');
     showMsg();
    };
    const remake = button('제품 선정 데이터 다시 만들기', 'dark', async () => {
     remake.disabled = true; msgParts.fuse = '제품 선정 데이터 만드는 중…'; showMsg();
     try { showFuse(await api('/api/selection', {})); } catch (e) { msgParts.fuse = e.message; showMsg(); }
     remake.disabled = false;
    });
    top.append(remake, menu); sideBox.replaceChildren(top, topMsg); drawMenu(); showMsg();
    api('/api/selection').then(showFuse).catch(() => {});
    const sub = ctx.sub || '';
    if (sub === 'failed') return drawFailed(detail);
    if (sub === 'sns' || sub === 'shop') return drawFeatures(sub, '', detail);
    if (sub.startsWith('p:')) { const p = cover.platforms.find(x => x.platform === sub.slice(2)); return p ? drawFeatures(p.family, p.platform, detail) : docWrap.append(el('p', 'rp-empty', '이 플랫폼 자료가 없어요.')); }
    const set = sets.find(s => s.name === sub);
    if (!set) { docWrap.append(el('p', 'rp-empty', '왼쪽에서 볼 자료를 선택해 주세요.')); return; }
    drawDataset(set, detail);
   }

   try { [sets, cover, fail] = await Promise.all([api(endpoint).then(r => { exp = r.export; return r.items; }), api(endpoint + '?view=coverage'), api(endpoint + '?view=failures&limit=1')]); } catch (e) { docWrap.append(el('p', 'rp-error', e.message)); return; }
   if (!ctx.sub) ctx = { ...ctx, sub: 'sns' };
   drawList(); drawDoc();
  }
 });
})();
