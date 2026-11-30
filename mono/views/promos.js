// 기획전 타임라인(간트): 한 줄 = 기획전 1개. 왼쪽에 사진·제목·상태, 오른쪽에 날짜 칸 위의 기간 선과 일수 표시.
(() => {
 const { el, api, go, n } = MONO;
 const COL = 56, LABEL = 320, ROW = 72, ACCENT = '#6a3fc8';
 const STATUS = ['전체', '진행', '예정', '종료'];
 const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
 const SRC = { official: '몰 화면 기간', end_only: '종료일만 표시 · 시작은 처음 본 날', observed: '기간 표시 없음 · 우리가 본 날짜 기준' };
 let data = null, picked = null;

 const css = el('style');
 css.textContent = `
 .pg-bar{display:flex;gap:8px;align-items:center;margin:0 0 12px}.pg-bar .sp{flex:1}
 .pg-bar select,.pg-bar button{height:34px;border:1px solid var(--line);background:var(--surface);border-radius:var(--r-sm);padding:0 10px;font-size:13px;color:var(--ink);cursor:pointer}
 .pg-bar b{font-weight:650}
 .pg-cats{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.pg-cats button{height:30px;border:1px solid var(--line);background:var(--surface);border-radius:15px;padding:0 12px;font-size:12.5px;color:var(--text);cursor:pointer}
 .pg-cats button[aria-pressed=true]{background:${ACCENT};border-color:${ACCENT};color:#fff}.pg-cats button i{font-style:normal;opacity:.7;margin-left:4px}
 .pg{border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);overflow:auto;max-height:calc(100vh - 300px)}
 .pg-in{position:relative}
 .pg-head,.pg-row{display:flex;border-bottom:1px solid var(--soft)}
 .pg-head{position:sticky;top:0;z-index:4;background:var(--surface);height:44px;border-bottom:1px solid var(--line)}
 .pg-row{height:${ROW}px;cursor:pointer}.pg-row:hover .pg-lab{background:var(--hover)}
 .pg-row[aria-selected=true] .pg-lab{background:var(--accent-soft)}
 .pg-lab{position:sticky;left:0;z-index:3;flex:0 0 ${LABEL}px;width:${LABEL}px;display:flex;gap:10px;align-items:center;padding:0 12px;background:var(--surface);border-right:1px solid var(--line)}
 .pg-head .pg-lab{font-weight:650;font-size:13px;color:var(--ink)}
 .pg-lab img{width:48px;height:48px;border-radius:6px;object-fit:cover;background:var(--soft);flex:none}
 .pg-lab .tx{min-width:0}.pg-lab b{display:block;font-size:13.5px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .pg-lab span{display:block;font-size:12px;color:var(--muted);white-space:nowrap}
 .pg-lab span.on{color:#137457}.pg-lab span.on::before{content:"● ";font-size:9px}
 .pg-days{position:relative;display:flex;flex:none}
 .pg-d{flex:0 0 ${COL}px;width:${COL}px;text-align:center;font-size:12px;color:var(--muted);line-height:44px}
 .pg-d.we{background:#f4f4f2}.pg-d.td{color:${ACCENT};font-weight:700}
 .pg-col{flex:0 0 ${COL}px;width:${COL}px;height:100%}.pg-col.we{background:#f7f7f5}
 .pg-line{position:absolute;top:50%;height:2px;margin-top:-1px;background:${ACCENT}}
 .pg-line.end{background:#c9c9c4}.pg-line.plan{background:repeating-linear-gradient(90deg,${ACCENT} 0 6px,transparent 6px 11px)}
 .pg-pill{position:absolute;top:50%;height:28px;margin-top:-14px;min-width:42px;padding:0 10px;border-radius:14px;background:${ACCENT};color:#fff;font-size:12.5px;font-weight:650;display:flex;align-items:center;justify-content:center;white-space:nowrap}
 .pg-pill.end{background:#c9c9c4;color:#fff}.pg-pill.plan{background:#fff;color:${ACCENT};border:1.5px solid ${ACCENT}}
 .pg-today{position:absolute;top:44px;bottom:0;width:2px;background:${ACCENT};opacity:.35;z-index:1;pointer-events:none}
 .pg-mon{position:absolute;left:12px;top:0;font-size:12px;color:var(--muted);line-height:44px}
 .pg-detail{display:flex;gap:16px;border:1px solid var(--line);border-radius:var(--radius);padding:12px;margin-bottom:12px;background:var(--surface)}
 .pg-detail img{width:112px;height:112px;object-fit:cover;border-radius:var(--r-sm);background:var(--soft);flex:none}
 .pg-detail h3{margin:0 0 4px;font-size:16px}.pg-detail p{margin:2px 0;color:var(--text);font-size:13px}.pg-detail .m{color:var(--muted);font-size:12.5px}
 `;
 document.head.append(css);

 const utc = s => Date.parse(s + 'T00:00:00Z');
 const diff = (a, b) => Math.round((utc(a) - utc(b)) / 86400000);
 const addDays = (s, k) => new Date(utc(s) + k * 86400000).toISOString().slice(0, 10);

 MONO.register('promos', {
  label: '기획전 타임라인', icon: 'stores',
  async subnav(ctx) {
   return STATUS.map(s => ({ label: s, active: (ctx.sub || '전체') === s, onClick: () => go('promos', s === '전체' ? '' : s, ctx.params) }));
  },
  async render(box, ctx) {
   data = await api('/api/promos');
   const status = ctx.sub || '전체', mall = ctx.params.mall || '', cat = ctx.params.cat || '', sort = ctx.params.sort === 'asc' ? 'asc' : 'desc';
   const c = data.counts;
   const head = el('div', 'head'); const t = el('div');
   t.append(el('h1', '', '기획전 타임라인'), el('p', '', `진행 ${n(c['진행'])} · 예정 ${n(c['예정'])} · 종료 ${n(c['종료'])} · 마지막 수집 ${data.malls.map(m => m.name + ' ' + m.latest.slice(5, 16).replace('T', ' ')).join(' / ')}`));
   head.append(t); box.append(head);

   const bar = el('div', 'pg-bar');
   const sortBtn = el('button', '', sort === 'desc' ? '↓ 시작일 최신순' : '↑ 시작일 오래된순');
   sortBtn.onclick = () => go('promos', status === '전체' ? '' : status, { ...ctx.params, sort: sort === 'desc' ? 'asc' : 'desc' });
   bar.append(sortBtn); box.append(bar);

   // 카테고리 줄: 선택한 쇼핑몰·상태 안에서 카테고리별 개수(자동 분류 · 추정)
   const inStatus = data.items.filter(r => status === '전체' || r.status === status);
   const mallCount = {}; inStatus.forEach(r => { mallCount[r.mall] = (mallCount[r.mall] || 0) + 1; });
   const malls = el('div', 'pg-cats'); malls.setAttribute('aria-label', '플랫폼');
   [['', '전체 플랫폼', inStatus.length], ...data.malls.map(m => [m.id, m.name, mallCount[m.id] || 0])].forEach(([k, l, v]) => {
    const b = el('button', '', l); b.setAttribute('aria-pressed', String(k === mall)); b.append(el('i', '', String(v)));
    b.onclick = () => go('promos', status === '전체' ? '' : status, { ...ctx.params, mall: k, cat: '' });
    malls.append(b);
   });
   box.append(malls);
   const base = inStatus.filter(r => !mall || r.mall === mall);
   const catCount = {}; base.forEach(r => { catCount[r.category] = (catCount[r.category] || 0) + 1; });
   const cats = el('div', 'pg-cats'); cats.setAttribute('aria-label', '카테고리'); cats.title = '제목·설명 키워드로 자동 분류한 값이라 틀릴 수 있어요(추정)';
   [['', '전체 카테고리', base.length], ...Object.entries(catCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, k, v])].forEach(([k, l, v]) => {
    const b = el('button', '', l); b.setAttribute('aria-pressed', String(k === cat)); b.append(el('i', '', String(v)));
    b.onclick = () => go('promos', status === '전체' ? '' : status, { ...ctx.params, cat: k });
    cats.append(b);
   });
   box.append(cats);

   let items = base.filter(r => !cat || r.category === cat);
   items.sort((a, b) => (sort === 'desc' ? -1 : 1) * (a.start_date.localeCompare(b.start_date) || a.end_date.localeCompare(b.end_date)));
   if (!items.length) return box.append(el('div', 'empty', data.items.length ? '조건에 맞는 기획전이 없어요.' : '아직 수집된 기획전이 없어요.'));

   const detail = el('div'); box.append(detail);
   // 표시 범위: 최근 21일 전 ~ 오늘 이후 가장 늦은 종료일(최대 28일)
   const today = data.today;
   const rangeStart = addDays(today, -21);
   const maxEnd = items.reduce((m, r) => r.end_date > m ? r.end_date : m, today);
   const rangeEnd = diff(maxEnd, today) > 28 ? addDays(today, 28) : addDays(maxEnd, 3);
   const total = diff(rangeEnd, rangeStart) + 1, width = total * COL;
   const x = s => diff(s, rangeStart) * COL;

   const wrap = el('div', 'pg'); const inner = el('div', 'pg-in'); inner.style.width = (LABEL + width) + 'px';
   const hd = el('div', 'pg-head'); hd.append(el('div', 'pg-lab', '기획전 · ' + n(items.length) + '개'));
   const days = el('div', 'pg-days');
   const dayList = Array.from({ length: total }, (_, i) => addDays(rangeStart, i));
   dayList.forEach((ds, i) => {
    const dow = new Date(utc(ds)).getUTCDay();
    const dd = el('div', 'pg-d' + (dow === 0 || dow === 6 ? ' we' : '') + (ds === today ? ' td' : ''), (i === 0 || ds.endsWith('-01') ? ds.slice(5, 7) * 1 + '월 ' : '') + (+ds.slice(8)) + '일');
    dd.title = ds + ' (' + WEEK[dow] + ')'; days.append(dd);
   });
   hd.append(days); inner.append(hd);

   items.forEach(r => {
    const row = el('div', 'pg-row'); row.setAttribute('aria-selected', String(picked === r.url)); row.dataset.url = r.url;
    const lab = el('div', 'pg-lab');
    if (r.image_url) { const i = el('img'); i.src = r.image_url; i.alt = ''; i.referrerPolicy = 'no-referrer'; i.loading = 'lazy'; lab.append(i); }
    const tx = el('div', 'tx'); tx.title = r.title;
    const observed = r.period_source !== 'official';
    const stateText = r.status === '진행' ? (observed ? `${r.days}일째 노출 중` : `${r.days}일간 게재 중`) : r.status === '예정' ? `${r.start_date.slice(5)} 시작 예정` : `${r.days}일간 ${observed ? '노출' : '게재'} · 종료`;
    tx.append(el('b', '', r.title), el('span', r.status === '진행' ? 'on' : '', stateText), el('span', '', r.mall_name + (r.kind ? ' · ' + r.kind : '') + ' · ' + r.category));
    lab.append(tx); row.append(lab);

    const track = el('div', 'pg-days'); track.style.height = '100%';
    dayList.forEach(ds => { const dow = new Date(utc(ds)).getUTCDay(); track.append(el('div', 'pg-col' + (dow === 0 || dow === 6 ? ' we' : ''))); });
    const cls = r.status === '종료' ? 'end' : r.status === '예정' ? 'plan' : '';
    const s0 = Math.max(x(r.start_date), 0), e0 = Math.min(x(r.end_date) + COL, width);
    const line = el('div', 'pg-line ' + cls); line.style.left = (s0 + 20) + 'px'; line.style.width = Math.max(e0 - s0 - 20, 0) + 'px';
    const pill = el('div', 'pg-pill ' + cls, r.days + '일'); pill.style.left = (s0 + 4) + 'px';
    track.append(line, pill); row.append(track);
    row.onclick = () => { picked = r.url; inner.querySelectorAll('.pg-row').forEach(e => e.setAttribute('aria-selected', String(e === row))); show(detail, r); };
    inner.append(row);
   });
   const tl = el('div', 'pg-today'); tl.style.left = (LABEL + x(today) + COL / 2) + 'px'; tl.title = '오늘'; inner.append(tl);
   wrap.append(inner); box.append(wrap);
   requestAnimationFrame(() => { wrap.scrollLeft = Math.max(0, x(today) - 3 * COL); });

   const sel0 = items.find(r => r.url === picked) || items[0];
   picked = sel0.url; show(detail, sel0);
   inner.querySelectorAll('.pg-row').forEach(e => e.setAttribute('aria-selected', String(e.dataset.url === picked)));
  },
 });

 function show(box, r) {
  box.replaceChildren();
  const wrap = el('div', 'pg-detail');
  if (r.image_url) { const i = el('img'); i.src = r.image_url; i.alt = ''; i.referrerPolicy = 'no-referrer'; wrap.append(i); }
  const t = el('div');
  const link = el('a', '', '기획전 원문 열기'); link.href = r.url; link.target = '_blank'; link.rel = 'noopener';
  t.append(el('h3', '', r.title), el('p', '', r.subtitle || ''),
   el('p', 'm', `${r.mall_name} · ${r.status} · ${r.start_date} ~ ${r.end_date} (${r.days}일) · ${r.position}${r.kind ? ' · ' + r.kind : ''} · 카테고리 ${r.category}(자동 분류)`),
   el('p', 'm', `기간 근거: ${SRC[r.period_source] || ''} · 처음 본 ${String(r.first_seen).replace('T', ' ').slice(0, 16)} · 마지막 ${String(r.last_seen).replace('T', ' ').slice(0, 16)}`), link);
  wrap.append(t); box.append(wrap);
 }
})();
