// 비용 관리: 숫자 요약 → 일별 막대 → 1회 비용 → 접힌 표. 한 줄로 읽히게
(() => {
 const { el, api } = MONO;
 const NS = 'http://www.w3.org/2000/svg';
 const COLORS = ['#2563eb', '#ff6b2c', '#12b886', '#f5b700', '#64748b'];  // 에이전트 순서대로. 선 끝이 아니라 범례와 툴팁에도 이름을 함께 둔다
 const INK = '#0f172a';
 const usd = v => v === null || v === undefined ? '-' : '$' + (v >= 1 ? v.toFixed(2) : v >= 0.1 ? v.toFixed(3) : v.toFixed(4));
 const when = text => (text || '').slice(5, 16).replace('T', ' ');
 const svg = (tag, attrs = {}) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
 const colorOf = (names, name) => COLORS[Math.min(Math.max(names.indexOf(name), 0), COLORS.length - 1)];

 function table(headers, rows, numeric = [], wrap = []) {
  const t = el('table', 'cm-table');
  const head = el('tr'); headers.forEach((h, i) => head.append(el('th', numeric.includes(i) ? 'num' : '', h)));
  const th = el('thead'); th.append(head); t.append(th);
  const body = el('tbody');
  for (const row of rows) {
   const tr = el('tr', row.sub ? 'sub' : '');
   row.cells.forEach((c, i) => tr.append(el('td', (numeric.includes(i) ? 'num ' : '') + (wrap.includes(i) ? 'wrap' : ''), c)));
   body.append(tr);
  }
  t.append(body);
  const scroller = el('div', 'cm-scroll'); scroller.append(t);
  return scroller;
 }

 function niceMax(v) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.5, 2, 3, 5, 10]) if (v <= m * p) return m * p;
  return 10 * p;
 }

 // 단계마다 어느 에이전트 소속인지, 하위 에이전트인지 판단인지 작업인지, 무슨 일을 하는지
 const INFO = {
  '세부 종류': ['작업', '정제된 아이템의 세부 종류를 정함 (예: 코트 → 발마칸·더플)'],
  'SNS 착장': ['작업', '인스타·유튜브 사진에서 아이템별 핏·기장·색을 뽑고 착장 여부를 정함'],
  'SNS 착장(이전 방식)': ['작업', '이미지 1장당 결과 1행을 만드는 이전 방식 (비교용)'],
  '쇼핑 상품': ['작업', '쇼핑몰 순위 상품의 제목·사진에서 상품 특징을 뽑음'],
  '검색어': ['작업', '패션 검색어인지 가르고 검색어에 든 특징만 뽑음'],
  '리뷰 태깅': ['작업', '리뷰마다 상품 종류와 기장·핏 같은 속성 평가를 태깅'],
  '판단 1': ['판단', '자료가 충분한지, 수집을 먼저 요청할지 정함'],
  '판단 2(트렌드 적합)': ['판단', '후보가 트렌드로 적합한지 정함 (흰 티 같은 기본템은 제외)'],
  '트렌드 작성': ['하위 에이전트', '후보 트렌드마다 정의·관찰·시사점·한계를 씀 (후보 수만큼 동시에)'],
  '기획전 제안': ['하위 에이전트', '상위 후보마다 기획전 주제·구성안·위험을 씀'],
  '브랜드 기획전 제안': ['하위 에이전트', '한 브랜드 상품이 순위에 많이 보이면 그 브랜드 전용 기획전을 제안'],
  '요약 작성': ['하위 에이전트', '검증을 통과한 내용을 모아 리포트 첫 장 요약을 씀'],
  '착장 다시 읽기': ['작업', '착장 사진을 다시 읽어 값을 고침'],
  '디테일': ['작업', '아이템의 디테일 특징을 읽음'],
  '특징 추출': ['작업', '사진 한 장에서 아이템·착장 특징을 뽑음'],
  '텍스트 특징': ['작업', '상품명·본문 같은 글에서 특징을 뽑음'],
  '특징 정규화': ['작업', '같은 뜻의 특징값을 한 표기로 맞춤'],
  '웹 자료 검색': ['작업', '요청한 자료를 웹에서 찾음'],
  '대화': ['작업', 'MD와 나눈 대화'],
  '후보 고르기': ['역할', '자료에서 트렌드 후보를 뽑고 겹치는 것을 합침'],
  '근거 조사': ['역할', '후보마다 한 명씩 동시에 근거를 찾음'],
  '후보 판정': ['역할', '근거를 보고 실을 후보를 정함'],
  '배경 조사': ['역할', '데이터·코디·문화 배경을 찾음'],
  '재판정': ['역할', '근거가 부딪칠 때 다시 판정함'],
  '대표 사진 고르기': ['역할', '후보마다 실을 사진을 고름'],
  '원고 쓰기': ['역할', '본문과 요약을 씀'],
  '원고 검수': ['역할', '근거와 맞는지 확인함'],
 };
 const stepKey = step => step.replace('(하위)', '');
 const who = (agent, step) => { const i = INFO[stepKey(step)]; return i ? short(agent).replace(/ ?에이전트$/, '') + ' ' + i[0] : short(agent); };
 const what = step => (INFO[stepKey(step)] || ['', ''])[1];
 const short = name => name.replace(' 에이전트', '');
 const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
 function countUp(node, value, fmt) {
  if (reduce() || !(value > 0)) { node.textContent = fmt(value); return; }
  const t0 = performance.now(), dur = 900;
  const tick = now => { const p = Math.min(1, (now - t0) / dur); node.textContent = fmt(value * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
 }

 // 기간 단위(일·주·월): 일봉·주봉·월봉처럼 같은 그래프를 기간만 바꿔 본다
 const MODES = ['분', '일', '주', '월'];  // 분 = 비용이 기록된 분마다(건당)
 const inGraph = () => true;  // 합계와 같은 범위: 기록된 모든 에이전트
 const two = n => String(n).padStart(2, '0');
 function weekStart(ds) {
  const d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
 }
 const bucket = (ds, mode) => mode === '월' ? ds.slice(0, 7) : mode === '주' ? weekStart(ds) : ds;
 const labelOf = (key, mode) => mode === '분' ? key.slice(11, 16) : mode === '월' ? key.slice(2) : mode === '주' ? key.slice(5) + '~' : key.slice(5);
 const titleOf = (key, mode) => mode === '분' ? key.replace('T', ' ') : mode === '월' ? key.slice(0, 4) + '년 ' + Number(key.slice(5)) + '월' : mode === '주' ? key + ' 시작 주(월~일)' : key;
 function bucketSeries(series, mode) {
  const map = new Map();
  for (const d of series) {
   const k = bucket(d.date, mode);
   if (!map.has(k)) map.set(k, { date: k, label: labelOf(k, mode), title: titleOf(k, mode), total: 0, agents: {} });
   const b = map.get(k);
   for (const [nm, info] of Object.entries(d.agents)) {
    if (!inGraph(nm)) continue;  // 그래프는 정제·리포트 에이전트만. 합계도 이 둘의 합
    b.agents[nm] = b.agents[nm] || { total: 0 }; b.agents[nm].total += info.total; b.total += info.total;
   }
  }
  return [...map.values()];
 }
 // 제목 아래 일·주·월 탭. 탭을 누르면 그래프만 다시 그린다
 let periodMode = '일';
 function withTabs(render) {
  let mode = periodMode;
  const bar = el('div', 'cm-tabs'), slot = el('div');
  const draw = () => { slot.replaceChildren(render(mode)); [...bar.children].forEach(b => b.classList.toggle('on', b.textContent === mode)); };
  MODES.forEach(m => { const b = el('button', '', m); b.type = 'button'; b.addEventListener('click', () => { mode = m; periodMode = m; draw(); }); bar.append(b); });
  draw();
  return [bar, slot];
 }

 // 공통 선 그래프: 점 없이 한 줄 + 아래 옅은 면. 점선은 기간 평균. 올리면 세로선·점·내역이 뜬다
 let gradId = 0;
 function lineChart(points, label) {
  const wrap = el('div', 'cm-chart');
  if (!points.length) { wrap.append(el('p', 'rp-empty', '아직 비용 기록이 없어요.')); return wrap; }
  const W = 640, H = 300, L = 56, R = 72, T = 26, B = 30, n = points.length, PW = W - L - R;
  const top = niceMax(Math.max(...points.map(p => p.value)));
  const x = i => n === 1 ? L + PW / 2 : L + PW * i / (n - 1);
  const y = v => T + (H - T - B) * (1 - v / top);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label });
  s.classList.add('cm-svg');
  const id = 'cmg' + (++gradId);
  const defs = svg('defs'), grad = svg('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
  grad.append(svg('stop', { offset: '0%', 'stop-color': INK, 'stop-opacity': 0.14 }), svg('stop', { offset: '100%', 'stop-color': INK, 'stop-opacity': 0 }));
  defs.append(grad); s.append(defs);
  for (let i = 0; i <= 4; i++) {
   const v = top * i / 4;
   s.append(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: i === 0 ? '#1b1b1b' : '#ebebe7', 'stroke-width': 1 }));
   const t = svg('text', { x: L - 10, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#6b6b67' }); t.textContent = usd(v);
   s.append(t);
  }
  const avg = points.reduce((sum, p) => sum + p.value, 0) / n;
  if (n > 1 && avg > 0) {
   s.append(svg('line', { x1: L, x2: W - R, y1: y(avg), y2: y(avg), stroke: '#9a9a96', 'stroke-width': 1, 'stroke-dasharray': '2 4' }));
   const t = svg('text', { x: W - R + 8, y: y(avg) - 4, 'font-size': 11.5, fill: '#6b6b67' }); t.textContent = '평균';
   const t2 = svg('text', { x: W - R + 8, y: y(avg) + 10, 'font-size': 11.5, fill: '#6b6b67' }); t2.textContent = usd(avg);
   s.append(t, t2);
  }
  const base = y(0), pts = points.map((p, i) => [x(i), y(p.value)]);
  const curve = list => {
   let d = `M${list[0][0]},${list[0][1]}`;
   for (let k = 0; k < list.length - 1; k++) {
    const p0 = list[k - 1] || list[k], p1 = list[k], p2 = list[k + 1], p3 = list[k + 2] || p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${Math.min(base, p1[1] + (p2[1] - p0[1]) / 6)} ${p2[0] - (p3[0] - p1[0]) / 6},${Math.min(base, p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]},${p2[1]}`;
   }
   return d;
  };
  // 합계는 진한 선과 옅은 면, 에이전트(또는 종류)별은 색 선. 이름·색은 범례로
  const series = [];
  for (const p of points) for (const l of p.lines || []) if (!series.some(z => z.name === l.name)) series.push({ name: l.name, color: l.color });
  if (n > 1) {
   const d = curve(pts);
   s.append(svg('path', { d: d + ` L${pts[n - 1][0]},${base} L${pts[0][0]},${base} Z`, fill: `url(#${id})`, stroke: 'none' }));
   s.append(svg('path', { d, fill: 'none', stroke: INK, 'stroke-width': 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, class: 'cm-line' }));
   series.forEach((z, k) => {
    const zp = points.map((p, i) => [x(i), y((p.lines || []).find(l => l.name === z.name)?.value || 0)]);
    const line = svg('path', { d: curve(zp), fill: 'none', stroke: z.color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, class: 'cm-line' });
    line.style.animationDelay = ((k + 1) * 0.12) + 's';
    s.append(line);
   });
  }
  series.forEach(z => {
   const v = (points[n - 1].lines || []).find(l => l.name === z.name)?.value || 0;
   s.append(svg('circle', { cx: x(n - 1), cy: y(v), r: 3.5, fill: z.color, stroke: '#fff', 'stroke-width': 1.5 }));
  });
  if (series.length) {
   const legend = el('ul', 'cm-legend');
   [{ name: '합계', color: INK }, ...series].forEach(z => { const li = el('li'); const sw = el('i', 'cm-sw'); sw.style.background = z.color; li.append(sw, z.name.replace(/ ?에이전트$/, '')); legend.append(li); });
   wrap.append(legend);
  }
  const step = Math.ceil(n / 8);
  points.forEach((p, i) => {
   if (i % step && i !== n - 1) return;
   if (i !== n - 1 && n - 1 - i < step * 0.6) return;
   const t = svg('text', { x: x(i), y: H - 8, 'text-anchor': 'middle', 'font-size': 12, fill: '#6b6b67' }); t.textContent = p.label;
   s.append(t);
  });
  const end = pts[n - 1];
  s.append(svg('circle', { cx: end[0], cy: end[1], r: 4.5, fill: INK, stroke: '#fff', 'stroke-width': 2 }));
  const last = svg('text', { x: end[0], y: end[1] - 12, 'text-anchor': n === 1 ? 'middle' : 'end', 'font-size': 13, 'font-weight': 700, fill: INK }); last.textContent = usd(points[n - 1].value);
  s.append(last);
  const guide = svg('line', { y1: T, y2: base, stroke: '#9a9a96', 'stroke-width': 1, visibility: 'hidden' });
  const dot = svg('circle', { r: 5, fill: INK, stroke: '#fff', 'stroke-width': 2, visibility: 'hidden' });
  s.append(guide, dot);
  const tip = el('div', 'cm-tip'); tip.hidden = true; tip.setAttribute('role', 'tooltip');
  const showTip = (i, px, py) => {
   const p = points[i];
   guide.setAttribute('x1', x(i)); guide.setAttribute('x2', x(i)); guide.setAttribute('visibility', 'visible');
   dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(p.value)); dot.setAttribute('visibility', 'visible');
   tip.replaceChildren(el('b', '', p.title), el('div', 'cm-tip-total', p.lead));
   for (const r of p.rows || []) { const row = el('div', 'cm-tip-row'); const sw = el('i', 'cm-sw'); sw.style.background = r.color; row.append(sw, el('span', '', r.name), el('em', '', usd(r.value))); tip.append(row); }
   for (const r of p.plain || []) { const row = el('div', 'cm-tip-row'); row.append(el('span', '', r.name), el('em', '', usd(r.value))); tip.append(row); }
   tip.hidden = false;
   const box = wrap.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
   tip.style.left = Math.max(4, Math.min(px - box.left + 16, box.width - w - 4)) + 'px';
   tip.style.top = Math.max(4, Math.min(py - box.top - h - 12, box.height - h - 4)) + 'px';
  };
  const hide = () => { tip.hidden = true; guide.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); };
  const hit = svg('rect', { x: L - 8, y: T, width: PW + 16, height: H - T - B, fill: 'transparent', class: 'cm-hit' });
  hit.addEventListener('pointermove', e => {
   const r = s.getBoundingClientRect(), sx = (e.clientX - r.left) * W / r.width;
   const i = n === 1 ? 0 : Math.max(0, Math.min(n - 1, Math.round((sx - L) / PW * (n - 1))));
   showTip(i, e.clientX, e.clientY);
  });
  hit.addEventListener('pointerleave', hide);
  s.append(hit);
  wrap.append(s, tip);
  return wrap;
 }

 // 일별 비용: 기간(일·주·월)별 합계 한 줄. 올리면 에이전트별 내역
 function dailyChart(series, agents, mode, minutes) {
  const names = agents.map(a => a.agent);
  if (mode === '분') {  // 비용이 기록된 최근 48개 분. 올리면 그 분에 쓴 단계별 금액
   const points = (minutes || []).slice(-48).map(m => {
    const own = Object.entries(m.agents).filter(([nm]) => inGraph(nm));
    return {
     label: labelOf(m.minute, '분'), title: titleOf(m.minute, '분'), value: own.reduce((t, [, v]) => t + v.total, 0),
     rows: own.map(([nm, v]) => ({ name: nm, value: v.total, color: colorOf(names, nm) })).filter(r => r.value > 0),
     lines: own.map(([nm, v]) => ({ name: nm, value: v.total, color: colorOf(names, nm) })),
     plain: own.flatMap(([, v]) => Object.entries(v.steps)).sort((p, q) => q[1] - p[1]).map(([st, v]) => ({ name: stepKey(st), value: v })),
    };
   }).filter(p => p.value > 0).map(p => ({ ...p, lead: '합계 ' + usd(p.value) }));
   return lineChart(points, '분별 비용(비용이 기록된 분)');
  }
  const points = bucketSeries(series, mode).map(d => ({
   label: d.label, title: d.title, value: d.total, lead: '합계 ' + usd(d.total),
   rows: Object.entries(d.agents).filter(([, v]) => v.total > 0).sort((p, q) => q[1].total - p[1].total).map(([nm, v]) => ({ name: nm, value: v.total, color: colorOf(names, nm) })),
   lines: Object.entries(d.agents).map(([nm, v]) => ({ name: nm, value: v.total, color: colorOf(names, nm) })),
  }));
  return lineChart(points, '기간별 비용(합계)');
 }

 // 최근 실행은 합계 그래프와 달리 개별 실행의 시각·금액·단계를 확인한다.
 function recentRuns(runs) {
  const wrap = el('div');
  if (!runs.length) { wrap.append(el('p', 'rp-empty', '완료된 실행 기록이 없습니다.')); return wrap; }
  for (const run of runs.slice(0, 8)) {
   const details = el('details', 'cm-more'); details.dataset.runId = run.agent + ':' + run.run_id;
   const summary = el('summary');
   const runState = run.status || run.run_status;
   const suffix = runState === 'running' ? ' · 진행 중' : runState === 'failed' ? ' · 실패' : '';
   summary.append(document.createTextNode(when(run.ts) + ' · ' + short(run.agent) + suffix + ' · '), el('b', '', usd(run.usd)));
   details.append(summary, el('p', 'cm-note', '실행 ' + run.run_id + (run.note ? ' · ' + run.note : '')));
   const rows = Object.entries(run.steps || {}).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({cells:[stepKey(name), usd(value)]}));
   details.append(table(['실행 단계', '비용'], rows, [1])); wrap.append(details);
  }
  return wrap;
 }

 // 에이전트별 1회 비용: 이름 · 금액 · 가로 막대(가장 큰 것을 100%)
 function perRunBars(agents) {
  const items = [];
  for (const a of agents) {
   if (a.pipeline) items.push({ name: a.agent, usd: a.avg_run_usd, sub: '모든 역할을 더한 1건 비용' });
   else for (const s of a.steps) items.push({ name: s.step, usd: s.avg_per_run, sub: [who(a.agent, s.step), what(s.step)].filter(Boolean).join(' · ') });
  }
  items.sort((p, q) => q.usd - p.usd);
  const max = Math.max(...items.map(i => i.usd), 0.0001);
  const list = el('ul', 'cm-bars');
  items.forEach((it, i) => {
   const li = el('li'); const track = el('span', 'cm-track'); const fill = el('i', 'cm-fill');
   fill.style.width = (it.usd / max * 100) + '%'; fill.style.setProperty('--d', (i * 0.07) + 's');
   track.append(fill);
   const money = el('b', 'cm-money', usd(it.usd));
   const nm = el('span', 'cm-name'); nm.append(el('b', '', it.name), el('small', '', it.sub));
   li.append(nm, money, track);
   list.append(li);
  });
  return list;
 }

 // 1회 비용 구성: 한 줄 막대와 단계별 비중
 function breakdown(agent) {
  const own = short(agent.agent).replace(/ ?에이전트$/, '');
  const wrap = el('div', 'cm-flow');
  const steps = agent.steps.filter(s => s.avg_per_run > 0);
  const total = steps.reduce((sum, s) => sum + s.avg_per_run, 0) || 1;
  const seg = el('div', 'cm-seg');
  seg.setAttribute('role', 'img'); seg.setAttribute('aria-label', agent.agent + ' 1회 비용 구성');
  steps.forEach((st, i) => { const b = el('i'); b.style.flex = st.avg_per_run + ' 0 0'; b.style.background = COLORS[i % COLORS.length]; seg.append(b); });
  wrap.append(seg);
  const list = el('ul', 'cm-flow-list');
  steps.forEach((st, i) => {
   const li = el('li'); const sw = el('i', 'cm-sw'); sw.style.background = COLORS[i % COLORS.length];
   const members = st.members || [];
   const nm = el('span', 'cm-st'); nm.append(el('b', '', stepKey(st.step) + (members.length > 1 ? ' ×' + members.length : '')), el('small', '', what(st.step) || who(agent.agent, st.step)));
   if (members.length > 1) {  // 후보별 금액은 눌러서 펼친다
    const more = el('details', 'dv-members'); more.dataset.runId = agent.agent + ':' + st.step;
    more.append(el('summary', '', '최근 실행의 대상별 금액'));
    for (const m of members) { const row = el('span'); row.append(el('span', '', m.name), el('em', '', usd(m.usd))); more.append(row); }
    nm.append(more);
   }
   li.append(sw, nm, el('em', '', usd(st.avg_per_run)), el('small', '', (st.avg_per_run / total * 100).toFixed(0) + '%'));
   list.append(li);
  });
  const sum = el('li', 'cm-flow-sum'); sum.append(el('i', 'cm-sw cm-sw-none'), el('span', '', '1회 합계'), el('em', '', usd(agent.avg_run_usd)), el('small', '', ''));
  list.append(sum);
  wrap.append(list);
  return wrap;
 }

 MONO.register('costs', {
  label: '비용', railLabel: '개발자 · 비용', icon: 'costs', bottom: true,
  async render(box) {
   const root = el('div', 'cm');
   box.replaceChildren(root);
   let data;
   try { data = await api('/api/costs'); } catch (error) { root.append(el('p', 'rp-error', error.message)); return; }

   const updated = el('p', 'cm-note'); updated.setAttribute('role', 'status');
   let signature = '', refreshing = false, timer = 0;
   function draw(data, animate = false) {
    const open = new Set([...root.querySelectorAll('details[open]')].map((node, i) => node.dataset.runId || node.querySelector('summary')?.textContent || String(i)));
    root.replaceChildren();
   const head = el('header', 'cm-head');
   head.append(el('h1', '', '비용 관리'));
   const sums = el('dl', 'cm-sums');
   [['누적', data.total_usd, usd], ['오늘', data.today_usd, usd], ['기록', data.rows, v => Math.round(v) + '줄']].forEach(([k, v, f]) => {
    const d = el('div'); const dd = el('dd'); if (animate) countUp(dd, v, f); else dd.textContent = f(v); d.append(el('dt', '', k), dd); sums.append(d);
   });
   head.append(sums);
   root.append(head);

   // 기간 합계와 개별 실행 기록을 구분한다.
   const row1 = el('div', 'cm-duo');
   const daily = el('section', 'cm-sec');
   const h1 = el('h2', 'cm-h'); h1.append('기간별 지출', el('small', '', '같은 기간의 모든 실행 합계 · 시험 포함'));
   daily.append(h1, ...withTabs(mode => dailyChart(data.series, data.agents, mode, data.minutes)));
   // 그래프 아래: 에이전트별 누적 비용과 비중
   const graphAgents = data.agents.filter(g => inGraph(g.agent));
   const totalAll = graphAgents.reduce((t, g) => t + g.total_usd, 0) || 1;
   const cum = el('ul', 'cm-flow-list cm-cum');
   graphAgents.filter(g => g.total_usd > 0).sort((x, y) => y.total_usd - x.total_usd).forEach(g => {
    const li = el('li'); const sw = el('i', 'cm-sw'); sw.style.background = colorOf(data.agents.map(z => z.agent), g.agent);
    li.append(sw, el('span', '', short(g.agent) + ' 누적'), el('em', '', usd(g.total_usd)), el('small', '', (g.total_usd / totalAll * 100).toFixed(0) + '%'));
    cum.append(li);
   });
   daily.append(el('h3', 'cm-sub-h', '에이전트별 누적'), cum);
   const rec = el('section', 'cm-sec');
   const h3 = el('h2', 'cm-h'); h3.append('실행별 비용', el('small', '', '최근 8건 · 진행 중은 기록된 비용'));
   rec.append(h3, recentRuns(data.recent || []));
   row1.append(daily, rec);
   root.append(row1);

   // 2행(아래): 리포트 구성 | 에이전트별 1회 비용(우측 하단). 자주 바뀌지 않는 내용
   const row2 = el('div', 'cm-duo');
   const current = '트렌드 매거진 에이전트', old = ['자유 탐색 리포트 에이전트', '리포트 작성 에이전트'];
   for (const ag of data.agents.filter(x => x.agent === current)) {
    const b = el('section', 'cm-sec');
    const h = el('h2', 'cm-h'); h.append('매거진 1회 비용 구성', el('small', '', '역할별 평균'));
    b.append(h, breakdown(ag));
    row2.append(b);
   }
   const a = el('section', 'cm-sec');
   const h2 = el('h2', 'cm-h'); h2.append('에이전트별 1회 비용', el('small', '', '추정값'));
   a.append(h2, perRunBars(data.agents.filter(x => !old.includes(x.agent))));
   row2.append(a);
   root.append(row2);

   // 자세한 표는 접어 둔다
   const more = el('div', 'cm-sec');
   const past = data.agents.filter(x => old.includes(x.agent));
   if (past.length) {
    const d0 = el('details', 'cm-more'); d0.append(el('summary', '', '옛 리포트 에이전트 구성(지금은 매거진 사용)'));
    for (const ag of past) d0.append(el('h3', 'cm-sub-h', ag.agent), breakdown(ag));
    more.append(d0);
   }
   const d1 = el('details', 'cm-more'); d1.append(el('summary', '', '단계별 내역'));
   const rows = [];
   for (const ag of data.agents) {
    rows.push({ cells: [ag.agent, '', ag.pipeline ? usd(ag.avg_run_usd) : '-', '', String(ag.runs), usd(ag.total_usd)] });
    for (const s of ag.steps) rows.push({ sub: true, cells: ['└ ' + stepKey(s.step), who(ag.agent, s.step) + ' · ' + what(s.step), usd(s.avg_per_run), s.avg_units ? s.avg_units.toLocaleString('ko-KR') + s.unit : '', String(s.runs), usd(s.total_usd)] });
   }
   d1.append(table(['에이전트 · 단계', '역할', '1회 평균', '1회 처리량', '실행', '누적'], rows, [2, 3, 4, 5], [1]),
    el('p', 'cm-note', '1회 평균에는 모델·프롬프트 비교 같은 시험을 넣지 않았어요.'));
   more.append(d1, el('p', 'cm-note', '금액은 토큰 사용량 × 공개 단가로 계산한 추정값이라 실제 청구액과 다를 수 있어요. 장부: ' + data.ledger));
   root.append(more);
    for (const node of root.querySelectorAll('details')) {
     const key = node.dataset.runId || node.querySelector('summary')?.textContent;
     if (open.has(key)) node.open = true;
    }
    root.append(updated);
   }
   function checked() {
    updated.textContent = '실행 기록 10초마다 확인 · 마지막 확인 ' + new Date().toLocaleTimeString('ko-KR') + ' · 실행 중인 비용은 단계가 끝날 때마다 반영';
   }
   signature = JSON.stringify(data); draw(data, true); checked();
   function cleanup() { clearInterval(timer); window.removeEventListener('hashchange', onRoute); document.removeEventListener('visibilitychange', onVisible); }
   const onRoute = () => { if (MONO.parse().section !== 'costs') cleanup(); };
   const onVisible = () => { if (!document.hidden) refresh(); };
   async function refresh() {
    if (!root.isConnected || MONO.parse().section !== 'costs') { cleanup(); return; }
    if (document.hidden || refreshing) return;
    refreshing = true;
    try {
     const next = await api('/api/costs');
     if (!root.isConnected || MONO.parse().section !== 'costs') return;
     const nextSignature = JSON.stringify(next);
     if (nextSignature !== signature) { data = next; signature = nextSignature; draw(data); }
     checked();
    } catch (error) { updated.textContent = '비용 기록 갱신 실패 · ' + error.message; }
    finally { refreshing = false; }
   }
   timer = setInterval(refresh, 10000);
   window.addEventListener('hashchange', onRoute); document.addEventListener('visibilitychange', onVisible);

  },
 });
})();
