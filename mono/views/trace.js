// 개발자 · 실행 추적: 지금 하는 일 → 실행 목록 → 고른 실행의 흐름(단계별 상태·시간·비용)
(() => {
 const { el, api, n } = MONO;
 const NAMES = { ok: '정상', warn: '주의', bad: '실패', run: '진행 중', wait: '대기', skip: '실행 안 함' };
 const KINDS = ['매거진', '기획전', '수집', '정제·특징', '수집 에이전트', '전체'];
 const seconds = v => v == null ? '' : v >= 60 ? Math.floor(v / 60) + '분 ' + Math.round(v % 60) + '초' : Math.round(v * 10) / 10 + '초';
 const money = v => v == null ? '' : '$' + (v >= 0.1 ? v.toFixed(3) : v.toFixed(4));
 const stamp = v => v ? v.slice(5, 16).replace('T', ' ') : '시각 없음';
 const status = v => { const s = el('span', 'ax-status ax-' + v); s.append(el('i'), NAMES[v] || '미확인'); return s; };
 const view = { kind: '매거진', id: null, picked: false, node: null, open: new Set() };
 // 'gpt-6.2-sol' → '6.2 sol'
 const modelName = id => id.replace(/^gpt-/, '').replace(/-(sol|luna|astra)$/, ' $1');
 const modelText = node => node.models?.length ? node.models.map(modelName).join(' · ') : node.models && node.state === 'ok' ? '모델 안 씀' : '';

 function stageRow(run, stage, index, span) {
  const box = el('details', 'dv-stage dv-' + stage.state);
  const key = run.id + '/' + index;
  box.open = view.open.has(key);
  box.addEventListener('toggle', () => box.open ? view.open.add(key) : view.open.delete(key));
  const head = el('summary');
  const name = el('span', 'dv-name');
  name.append(el('b', '', stage.name + (stage.items.length > 1 ? ' ×' + stage.items.length : '')));
  if (stage.what) name.append(el('small', '', stage.what));
  const lane = el('span', 'dv-lane');
  if (stage.sec != null && span.total > 0) {
   const bar = el('i');
   const from = span.timed ? (stage.start || 0) : span.before[index];
   bar.style.left = Math.min(99, 100 * from / span.total) + '%';
   bar.style.width = Math.max(1, Math.min(100, 100 * stage.sec / span.total)) + '%';
   lane.append(bar);
  }
  head.append(el('span', 'dv-no', String(index + 1)), name, status(stage.state), lane, el('span', 'dv-num', seconds(stage.sec)), el('span', 'dv-num', money(stage.usd)));
  box.append(head);
  const body = el('div', 'dv-items');
  for (const item of stage.items) {
   const row = el('div', 'dv-item');
   row.append(el('b', '', item.name), status(item.state));
   const facts = [modelText(item), seconds(item.sec), money(item.usd), item.calls ? '모델 호출 ' + item.calls + '회' : '', item.tools ? '도구 ' + item.tools + '회' : '', item.tokens ? '토큰 ' + n(item.tokens) : ''].filter(Boolean).join(' · ');
   row.append(el('span', 'dv-facts', facts));
   const flow = [item.input ? '받은 것: ' + item.input : '', item.output ? '낸 것: ' + item.output : '', item.error ? '오류: ' + item.error : ''].filter(Boolean).join('  →  ');
   if (flow) row.append(el('small', '', flow));
   body.append(row);
  }
  if (!stage.items.length) body.append(el('p', 'dv-note', stage.state === 'skip' ? '이번 실행에서는 필요가 없어 건너뛰었거나 기록이 없어요.' : stage.state === 'wait' ? '앞 단계가 끝나면 시작해요.' : '이 단계는 세부 기록이 없어요.'));
  box.append(body);
  return box;
 }

 const VERDICTS = [['picks', '추천'], ['watch', '관찰'], ['excluded', '제외']];

 // 매거진 흐름도: 단계 → 후보별 갈래. 후보에는 추천·관찰·제외를 붙이고, 누르면 오른쪽에 세부 기록이 보인다
 function flow(run) {
  const layout = el('div', 'ax-graph-layout dv-flow');
  const list = el('ol', 'ax-workflow');
  const inspector = el('aside', 'ax-inspector'); inspector.setAttribute('aria-live', 'polite');
  const verdicts = new Map();
  for (const [key, label] of VERDICTS) for (const name of run.decision?.[key] || []) verdicts.set(name, label);
  if (!verdicts.size) for (const stage of run.stages) if (stage.name === '대표 사진 고르기') for (const item of stage.items) verdicts.set(item.name, '추천');
  const buttons = [];
  function show(button) {
   for (const b of buttons) b.button.setAttribute('aria-pressed', String(b.button === button));
   const { node, title } = buttons.find(b => b.button === button);
   const body = el('div', 'ax-inspect-body');
   body.append(el('h3', '', title), status(node.state));
   if (verdicts.has(title)) body.append(el('p', 'dv-verdict', '판정: ' + verdicts.get(title)));
   if (node.what) body.append(el('p', 'dv-note', node.what));
   const facts = el('dl', 'dv-facts-list');
   for (const [k, v] of [['모델', modelText(node)], ['시간', node.state === 'run' ? '진행 중' : seconds(node.sec)], ['비용', money(node.usd)], ['모델 호출', node.calls ? node.calls + '회' : ''], ['도구 사용', node.tools ? node.tools + '회' : ''], ['함께 쓴 모델', node.also?.replace(/gpt-[\w.-]+/g, id => modelName(id))], ['받은 것', node.input], ['낸 것', node.output], ['오류', node.error]]) {
    if (v) facts.append(el('dt', '', k), el('dd', '', v));
   }
   body.append(facts);
   if (title === '후보 판정' || title === '재판정') for (const [key, label] of VERDICTS) {
    const names = run.decision?.[key] || [];
    if (names.length) body.append(el('p', 'dv-verdict', label + ' ' + names.length + '개'), el('p', 'dv-note', names.join(' · ')));
   }
   inspector.replaceChildren(body);
  }
  function node(data, title, key, className = '') {
   const button = el('button', 'ax-flow-node ax-step-' + data.state + ' ' + className); button.type = 'button';
   button.dataset.key = key;
   button.append(el('b', '', title), status(data.state));
   if (verdicts.has(title)) button.append(el('em', 'dv-mark', verdicts.get(title)));
   if (data.sec != null && data.state !== 'run') button.append(el('small', '', seconds(data.sec)));
   const used = modelText(data);
   if (used) button.append(el('span', 'dv-model' + (/sol|astra/.test(used) ? ' dv-model-big' : ''), used));
   button.onclick = () => { view.node = key; show(button); };
   buttons.push({ button, node: data, title });
   return button;
  }
  run.stages.forEach((stage, i) => {
   const li = el('li', 'ax-workflow-stage');
   const single = stage.items.length === 1;
   li.append(node(single ? { ...stage.items[0], what: stage.what } : stage, stage.name + (stage.items.length > 1 ? ' ×' + stage.items.length : ''), run.id + '/' + i, 'ax-stage-head'));
   if (stage.items.length > 1) {
    const branch = el('div', 'ax-flow-branch'), column = el('div', 'ax-branch-column'), leaves = el('div', 'ax-flow-leaves');
    stage.items.forEach((item, j) => leaves.append(node(item, item.name, run.id + '/' + i + '/' + j)));
    column.append(leaves); branch.append(column); li.append(branch);
   }
   list.append(li);
  });
  layout.append(list, inspector);
  // 고른 칸이 없으면 지금 도는 칸 → 실패한 칸 → 첫 칸
  const find = test => buttons.findLast(test)?.button;
  show(find(b => b.button.dataset.key === view.node) || find(b => b.node.state === 'run') || find(b => b.node.state === 'bad') || buttons[0].button);
  return layout;
 }

 function detail(run) {
  const box = el('section', 'ax-run-detail');
  if (!run) { box.append(el('p', 'rp-empty', '이 종류의 실행 기록이 없어요.')); return box; }
  const top = el('div', 'dv-top');
  top.append(el('h2', '', run.title), status(run.status));
  box.append(top);
  const facts = el('dl', 'dv-sums');
  for (const [k, v] of [['시작', stamp(run.at)], ['걸린 시간', seconds(run.sec) || (run.status === 'run' ? '진행 중' : '기록 없음')], ['비용', money(run.usd) || '비용 화면에서 확인'], ['모델 호출', run.calls == null ? '기록 없음' : n(run.calls) + '회']]) {
   const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); facts.append(d);
  }
  box.append(facts);
  if (run.now) box.append(el('p', 'dv-now-line', '지금 위치: ' + run.now));
  if (run.error) {
   const p = el('p', 'dv-error', run.error + ' ');
   const a = el('a', '', '원인과 할 일 보기'); a.href = '#/errors'; p.append(a); box.append(p);
  }
  const timed = run.stages.some(s => s.start != null);
  const before = []; let sum = 0;
  for (const s of run.stages) { before.push(sum); sum += s.sec || 0; }
  const total = timed ? Math.max(...run.stages.map(s => (s.start || 0) + (s.sec || 0))) : sum;
  if (['매거진', '기획전'].includes(run.kind) && run.stages.some(s => s.items.length)) box.append(el('h3', 'dv-sub', '흐름도'), flow(run), el('h3', 'dv-sub', '단계별 시간'));
  box.append(el('p', 'dv-note', '위에서 아래 순서로 실행돼요. 막대는 언제 시작해 얼마나 걸렸는지, 줄을 누르면 세부 기록이 펼쳐져요.'));
  run.stages.forEach((s, i) => box.append(stageRow(run, s, i, { timed, before, total })));
  return box;
 }

 MONO.register('trace', {
  label: '실행 추적', railLabel: '개발자 · 실행 추적', icon: 'trace', bottom: true,
  async render(box, ctx) {
   const root = el('div', 'ax-dashboard dv'); box.replaceChildren(root);
   let data;
   try { data = await api('/api/dev/runs'); } catch (error) { root.append(el('p', 'rp-error', error.message)); return; }
   // 기획전 화면에서 넘어오면 그 기획전의 가장 새 실행을 연다
   const asked = data.runs.find(r => r.id === ctx?.params?.run) || (ctx?.params?.campaign && data.runs.find(r => r.campaign === ctx.params.campaign));
   if (asked) { view.id = asked.id; view.kind = asked.kind; view.picked = true; }
   else {
    view.picked = false;
    const live = data.runs.find(r => r.status === 'run' && ['매거진', '기획전'].includes(r.kind));
    if (live) view.kind = live.kind;
   }
   let signature = '';
   function draw() {
    const scroll = root.querySelector('.ax-run-list')?.scrollTop || 0;
    root.replaceChildren();
    const now = el('div', 'dv-current'); now.setAttribute('role', 'status');
    now.append(el('b', '', '지금 하는 일'));
    if (!data.now.length) now.append(el('span', '', '돌고 있는 작업이 없어요.'));
    for (const item of data.now) {
     const line = el(item.run ? 'button' : 'span', 'dv-live'); if (item.run) { line.type = 'button'; line.onclick = () => { view.kind = item.kind || '매거진'; view.id = item.run; view.picked = false; draw(); }; }
     line.append(status('run'), el('span', '', item.name + ' · ' + item.where)); now.append(line);
    }
    root.append(now);
    const tabs = el('nav', 'ax-nav'); tabs.setAttribute('aria-label', '실행 종류');
    for (const kind of KINDS) {
     const count = data.runs.filter(r => kind === '전체' || r.kind === kind).length;
     const b = el('button', 'ax-nav-tab', kind + ' ' + count); b.type = 'button'; b.setAttribute('aria-current', kind === view.kind ? 'page' : 'false');
     b.onclick = () => { view.kind = kind; view.id = null; view.picked = false; draw(); }; tabs.append(b);
    }
    root.append(tabs);
    const runs = data.runs.filter(r => view.kind === '전체' || r.kind === view.kind);
    let selected = view.picked ? runs.find(r => r.id === view.id) : runs.find(r => r.id === view.id && r.status === 'run');
    selected = selected || runs.find(r => r.status === 'run') || runs.find(r => r.id === view.id) || runs[0];
    const grid = el('div', 'ax-analysis ax-body');
    const picker = el('section', 'ax-run-picker');
    const list = el('div', 'ax-run-list');
    for (const run of runs) {
     const b = el('button', 'ax-run-item'); b.type = 'button'; b.setAttribute('aria-pressed', String(run === selected));
     b.append(status(run.status), el('b', '', run.title), el('time', '', stamp(run.at)), el('small', '', [seconds(run.sec), money(run.usd)].filter(Boolean).join(' · ')));
     b.onclick = () => { view.id = run.id; view.picked = true; draw(); }; list.append(b);
    }
    picker.append(list); grid.append(picker, detail(selected)); root.append(grid);
    list.scrollTop = scroll;
   }
   const sign = d => JSON.stringify([d.now, d.runs]);
   signature = sign(data); draw();
   async function refresh() {
    if (!root.isConnected || MONO.parse().section !== 'trace') return;
    if (!document.hidden) {
     try {
      const next = await api('/api/dev/runs');
      if (sign(next) !== signature) { data = next; signature = sign(next); draw(); }
     } catch { }
    }
    setTimeout(refresh, 4000);
   }
   setTimeout(refresh, 4000);
  },
 });
})();
