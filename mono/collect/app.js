(() => {
 // 수집 현황 화면. 10초마다 값만 갱신하고(요소를 다시 만들지 않아) 깜빡임·스크롤 튐·크기 변동이 없게 한다.
 const $ = id => document.getElementById(id);
 const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; };
 const n = v => Number(v || 0).toLocaleString('ko-KR');
 const STATUS = { running: '작동 중', error: '오류', done: '완료', idle: '대기',
  stopped: '중단', incomplete: '일부만 수집' };
 const cards = new Map(), sig = {};
 let loading = false, actionPending = false;
 let filter = 'all';
 let statusVersion = 0;
 const filterButtons = [...$('status-filter').querySelectorAll('button')];
 function applyFilter() {
  let visible = 0;
  for (const { card } of cards.values()) {
   card.hidden = filter !== 'all' && card.dataset.status !== filter;
   if (!card.hidden) visible++;
  }
  $('cards-empty').hidden = visible > 0;
 }
 $('status-filter').addEventListener('click', event => {
  const button = event.target.closest('button[data-status]');
  if (!button) return;
  filter = button.dataset.status;
  for (const item of filterButtons) item.setAttribute('aria-pressed', String(item === button));
  applyFilter();
 });

 const post = async body => {
  const r = await fetch('/collect/api/job', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(data.error || '요청을 처리하지 못했어요');
  return data;
 };
 const act = async (body, ask) => {
  if (actionPending || (ask && !confirm(ask))) return;
  actionPending = true;
  const feedback = $('job-feedback');
  const controls = [$('start-all'), $('stop-all'), ...$('cards').querySelectorAll('[data-act="toggle"]')];
  for (const button of controls) button.disabled = true;
  feedback.hidden = false; feedback.classList.remove('bad-text');
  setText(feedback, '요청을 처리 중이에요.');
  try {
   const result = await post(body);
   if (body.action === 'start_all') {
    const entries = Object.entries(result);
    const started = entries.filter(([, value]) => value === true).length;
    const skipped = entries.filter(([, value]) => value !== true);
    const names = skipped.map(([job, reason]) => {
     const card = [...cards.values()].find(({ card }) => card.dataset.job === job)?.card;
     return (card?.dataset.name || job) + ' · ' + reason;
    });
    setText(feedback, started + '곳에 시작 요청을 보냈어요.' + (names.length ? '\n' + names.join(' / ') : ''));
   } else {
    const label = body.job === 'musinsa' ? '무신사 랭킹·스냅 ' : '';
    setText(feedback, label + (body.action.startsWith('stop') ? '중단 요청을 처리했어요.' : '수집 시작 요청을 보냈어요.'));
   }
  } catch (error) {
   feedback.classList.add('bad-text');
   setText(feedback, (body.job === 'musinsa' ? '무신사 랭킹·스냅 · ' : '') + error.message);
  } finally {
   statusVersion++;
   actionPending = false;
   for (const button of controls) button.disabled = false;
   for (const ref of cards.values()) updateCardControls(ref);
   load();
  }
 };
 const changed = (key, value) => { const s = JSON.stringify(value); if (sig[key] === s) return false; sig[key] = s; return true; };
 const setText = (node, text) => { if (node.textContent !== String(text)) node.textContent = text; };

 // 상단 숫자: 처음에 8개를 만들고 이후에는 숫자만 바꾼다
 // 도구 상태(작동 중·오류·완료·대기)와 수집된 데이터(이미지·리뷰…)는 화면을 나눠서 보여준다
 const KPIS = [['ok', 'running', '작동 중', 'kpis'], ['bad', 'errors', '오류', 'kpis'], ['done', 'done', '완료', 'kpis'], ['idle', 'idle', '대기', 'kpis'],
               ['', '이미지', '이미지', 'kpis-data'], ['', '리뷰', '리뷰·댓글', 'kpis-data'], ['', '해시태그', '해시태그', 'kpis-data'], ['', '검색어', '검색어', 'kpis-data'], ['', '추이', '추이', 'kpis-data']];
 const kpiNodes = KPIS.map(([cls, , label, where]) => { const d = el('div', 'kpi ' + cls); const b = el('b', '', '0'); d.append(b, el('span', '', label)); $(where).append(d); return b; });

 function renderKpis(data) {
  const t = data.totals || {};
  KPIS.forEach(([, key], i) => { const v = ['running', 'errors', 'done', 'idle'].includes(key) ? data[key] : t[key]; const text = n(v); if (kpiNodes[i].textContent !== text) { kpiNodes[i].textContent = text; } });
 }

 const SNAP_STATUS = {
  idle: ['대기', 'idle', '아직 스냅 수집 기록이 없어요.'],
  preparing: ['준비 중', 'running', '스냅 수집을 준비하고 있어요.'],
  scanning: ['수집 중', 'running', '남성 스냅을 최신순으로 확인하고 있어요.'],
  saving: ['저장 중', 'running', '새 스냅과 이미지를 저장하고 있어요.'],
  completed: ['이번 조회 완료', 'done', '최신순 피드에서 확인 가능한 목록의 끝에 도달했어요.'],
  restricted: ['접근 제한', 'error', '무신사에서 요청을 제한해 수집을 멈췄어요.'],
  incomplete: ['일부만 수집', 'warning', '피드 전체를 확인하기 전에 이번 실행이 끝났어요.'],
  stopped: ['수집 중단', 'warning', '이번 실행을 중단했어요.'],
  failed: ['수집 오류', 'error', '오류로 이번 수집을 마치지 못했어요.'],
 };
 function buildMusinsaSnapProgress() {
  const panel = el('section', 'snap-progress');
  const heading = el('h4', '', '남성 스냅');
  const badge = el('span', 'badge idle', '대기');
  badge.setAttribute('role', 'status');
  const top = el('div', 'snap-progress-top');
  top.append(heading, badge);
  const runTime = el('p', 'snap-progress-time muted', '이번 실행');
  const metrics = el('dl', 'snap-progress-counts');
  const counts = ['확인', '신규 저장', '이미 저장됨'].map(label => {
   const item = el('div');
   const value = el('dd', '', '–');
   item.append(el('dt', '', label), value);
   metrics.append(item);
   return value;
  });
  metrics.setAttribute('aria-label', '이번 실행');
  const reason = el('p', 'snap-progress-reason');
  const snapshot = el('p', 'snap-progress-total muted', '누적 저장 확인 중');
  panel.append(top, runTime, metrics, reason, snapshot);
  let hasSnapshot = false;
  function update(progress) {
   const [label, tone, fallback] = SNAP_STATUS[progress?.status] || SNAP_STATUS.idle;
   badge.className = 'badge ' + tone;
   setText(badge, label);
   const updated = new Date(progress?.updated_at || '');
   const stamp = Number.isNaN(updated.getTime()) ? '' : updated.toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
   });
   setText(runTime, '최근 실행' + (stamp ? ' · ' + stamp + ' 갱신' : ''));
   [progress?.scanned, progress?.saved, progress?.duplicates].forEach((value, i) => {
    setText(counts[i], value == null ? '–' : n(value) + '건');
   });
   const failures = [
    progress?.detail_failed > 0 ? '상세 확인 실패 ' + n(progress.detail_failed) + '건' : '',
    progress?.image_failed > 0 ? '이미지 저장 실패 ' + n(progress.image_failed) + '건' : '',
   ].filter(Boolean);
   const message = [progress?.reason || fallback, ...failures].join(' · ');
   setText(reason, message);
   if (!hasSnapshot && progress?.total != null) {
    setText(snapshot, '누적 저장 ' + n(progress.total) + '건');
   }
  }
  function showSnapshot(data) {
   hasSnapshot = true;
   const latest = data.latest_date ? ' · 최신 게시일 ' + data.latest_date : '';
   const storage = data.storage === 'supabase' ? 'Supabase' : '로컬 DB';
   setText(snapshot, '누적 저장 ' + n(data.total) + '건 · ' + storage + latest);
  }
  function showSnapshotError(error) {
   if (!hasSnapshot && snapshot.textContent === '누적 저장 확인 중') setText(snapshot, '누적 저장 확인 실패 · ' + error);
  }
  return { panel, update, showSnapshot, showSnapshotError };
 }

 function buildMusinsaSnapImport(onStateChange, progressPanel) {
  const endpoint = '/collect/api/musinsa-snaps';
  const panel = el('details', 'snap-import');
  const summary = el('summary', '', '스냅 파일 관리');
  const form = el('form', 'snap-form');
  const intro = el('p', 'muted', '수집을 시작하면 상품 랭킹과 남성 스냅을 함께 가져와요.');
  let pendingAction = '';
  const feed = el('a', '', '무신사 남성 스냅 열기');
  feed.href = 'https://www.musinsa.com/snap/main/recommend?gf=M&sort=NEWEST';
  feed.target = '_blank'; feed.rel = 'noopener';
  const sync = el('button', 'card-start', '로컬 자료를 Supabase로 옮기기');
  sync.type = 'button';
  sync.hidden = true;
  function showSnapshot(data) {
   if (data.total == null) return;
   progressPanel.showSnapshot(data);
   sync.hidden = data.storage !== 'supabase' || !data.local_total;
  }
  let refreshedAt = 0;
  async function refresh() {
   const now = Date.now();
   if (now - refreshedAt < 15000) return;
   refreshedAt = now;
   try {
    const response = await fetch(endpoint, { cache: 'no-store' });
    const data = await response.json();
    if (response.ok) showSnapshot(data);
    else throw Error(data.error || '저장소 상태를 읽지 못했어요.');
   } catch (error) {
    progressPanel.showSnapshotError(error.message);
   }
  }
  panel.addEventListener('toggle', refresh);
  const label = el('label', '', '스냅 JSON 파일');
  label.htmlFor = 'musinsa-snap-file';
  const input = el('input');
  input.id = 'musinsa-snap-file';
  input.type = 'file';
  input.accept = '.json,application/json';
  input.required = true;
  const submit = el('button', 'card-start', '가져오기');
  submit.type = 'submit';
  submit.disabled = true;
  const feedback = el('p', 'snap-feedback');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');
  feedback.hidden = true;
  const counts = el('dl', 'snap-result');
  counts.hidden = true;
  async function send(body) {
   const response = await fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
   });
   const data = await response.json().catch(() => ({}));
   if (!response.ok || data.error) throw Error(data.error || '스냅 요청을 완료하지 못했어요.');
   return data;
  }
  sync.addEventListener('click', () => run('sync-local'));
  input.addEventListener('change', () => { submit.disabled = !input.files.length; });
  form.addEventListener('submit', event => {
   event.preventDefault();
   const file = input.files[0];
   if (file) run('import', file);
  });
  async function run(action, file) {
   if (pendingAction) return;
   pendingAction = action;
   panel.open = true;
   form.setAttribute('aria-busy', 'true');
   input.disabled = submit.disabled = sync.disabled = true;
   onStateChange();
   counts.hidden = true;
   feedback.hidden = false;
   feedback.classList.remove('bad-text');
   const progress = {
    'collect-latest': '무신사 남성 스냅을 최신순으로 확인하고 있어요.',
    'sync-local': '저장소에 없는 로컬 스냅을 옮기는 중이에요.',
    import: '새 스냅인지 확인하고 사진과 JSON을 저장하는 중이에요.',
   };
   setText(feedback, progress[action]);
   try {
    let body = JSON.stringify({ action });
    if (file) {
     body = (await file.text()).replace(/^\uFEFF/, '');
     let manifest;
     try { manifest = JSON.parse(body); }
     catch (_) { throw Error('올바른 JSON 파일을 선택해 주세요.'); }
     if (!Array.isArray(manifest?.snaps)) throw Error('snaps 목록이 담긴 스냅 JSON 파일을 선택해 주세요.');
    }
    const result = await send(body);
    showSnapshot(result);
    if (action === 'sync-local') {
     setText(feedback, 'Supabase 신규 ' + n(result.added) + '건 · 기존 ' +
      n(result.existing) + '건 · 남은 스냅 ' + n(result.remaining) + '건');
     return;
    }
    const values = [
     ['확인한 스냅', result.scanned],
     ['신규 저장', result.added],
     ['이미 저장됨', result.existing],
     ['이미지 실패', result.image_failed],
    ].filter(([, value]) => value != null);
    counts.replaceChildren(...values.map(([name, value]) => {
     const metric = el('div');
     metric.append(el('dt', '', name), el('dd', '', n(Array.isArray(value) ? value.length : value) + '건'));
     return metric;
    }));
    const remaining = Number(result.remaining || 0);
    const restricted = ['http_403', 'http_429'].includes(result.stopped);
    const message = (result.stop_message || (restricted ? '무신사에서 요청을 제한해 수집을 멈췄어요.' :
     result.stopped === 'batch_time' ? '이번 회차 처리 시간이 끝났어요.' :
     result.stopped ? '이번 회차 수집을 중단했어요.' :
     result.added ? '새 스냅을 저장했어요.' :
     result.image_failed ? '이미지를 받지 못해 저장을 완료하지 못했어요.' : '저장할 새 스냅이 없어요.')) +
     (result.detail_failed ? ' 상세를 읽지 못한 스냅 ' + n(result.detail_failed) + '건.' : '') +
     (remaining > 0 ? ' 남은 스냅 ' + n(remaining) + '건.' : '');
    if (result.stopped) feedback.classList.add('bad-text');
    setText(feedback, message);
    counts.hidden = !values.length;
    if (file && !result.stopped && remaining <= 0) input.value = '';
   } catch (error) {
    feedback.classList.add('bad-text');
    setText(feedback, error.message);
   } finally {
    form.removeAttribute('aria-busy');
    pendingAction = '';
    input.disabled = sync.disabled = false;
    submit.disabled = !input.files.length;
    onStateChange();
   }
  }
  const fileImport = el('details', 'snap-file-import');
  fileImport.append(el('summary', '', '기존 JSON 가져오기'), label, input, submit);
  form.append(intro, feedback, counts, sync, feed, fileImport);
  panel.append(summary, form);
  return { panel, refresh, pending: () => pendingAction };
 }

 function buildCard(c) {
  const card = el('article', 'card'); card.dataset.id = c.id; card.dataset.job = c.job || ''; card.dataset.name = c.name;
  const top = el('div', 'card-top'); const badge = el('span', 'badge idle', '대기'); top.append(el('h3', '', c.name), badge);
  const note = el('p', 'note');
  const actions = el('div', 'card-actions');
  const toggle = el('button', 'primary', '시작'); toggle.dataset.act = 'toggle';
  const files = el('button', '', '파일 보기'); files.dataset.act = 'files';
  const ref = { card, badge, note, rows: el('ul', 'rows'), toggle, line: new Map() };
  if (c.id === 'musinsa') {
   ref.snapProgress = buildMusinsaSnapProgress();
   ref.snap = buildMusinsaSnapImport(() => updateCardControls(ref), ref.snapProgress);
  }
  if (c.job || ref.snap) actions.append(toggle);
  actions.append(files);
  card.append(top, note, ref.rows, actions);
  if (ref.snap) {  // 스냅 진행·파일 관리는 접어 두고 버튼 아래에 둔다
   const more = el('details', 'snap-more');
   ref.snapSummary = el('summary', '', '남성 스냅');
   more.append(ref.snapSummary, ref.snapProgress.panel, ref.snap.panel);
   card.append(more);
  }
  return ref;
 }

 function updateCardControls({ card, toggle, snap }) {
  const pending = snap?.pending();
  const running = card.dataset.status === 'running';
  toggle.className = running && !pending ? 'danger' : snap ? 'card-start snap-start' : 'card-start';
  toggle.disabled = actionPending || Boolean(pending);
  setText(toggle, pending === 'collect-latest' ? '수집 중…' : running ? '중단' :
   snap ? '수집 시작' : card.dataset.status === 'error' ? '다시 시도' : '시작');
 }

 function updateCard(c) {
  let ref = cards.get(c.id);
  if (!ref) { ref = buildCard(c); cards.set(c.id, ref); $('cards').append(ref.card); }
  const { card, badge, note, rows, line } = ref;
  card.className = 'card ' + c.status; card.dataset.status = c.status;
  badge.className = 'badge ' + c.status; setText(badge, STATUS[c.status]);
  setText(note, c.note || '아직 실행 기록이 없어요'); note.title = c.note || '';
  // 오늘·새 것·누적 세 칸. 서버가 옛 버전이면 지금까지의 한 숫자 화면을 그대로 쓴다
  const split = c.data.some(d => d.today !== undefined);
  if (split && !ref.head) {
   const li = el('li', 'cols cols-head'); ['', '오늘', '새 것', '누적'].forEach(label => li.append(el('span', '', label)));
   rows.prepend(li); ref.head = li;
  }
  // 랭킹 일수·홈 화면 파일 수는 내부 점검용이라 목록에서 뺀다(파일 보기에서 확인)
  c.data.filter(d => !['랭킹', '홈'].includes(d.key)).forEach(d => {
   let r = line.get(d.key);
   if (!r) {
    const li = el('li'); const left = el('span', 'label'); const dot = el('i', 'dot'); left.append(dot, document.createTextNode(d.label));
    const right = el('span', 'right'); const num = el('span', 'num'); const plus = el('span', 'plus'); const when = el('span', 'when'); right.append(num, plus, when);
    li.append(left, right); rows.append(li); r = { dot, num, plus, when }; line.set(d.key, r);
   }
   r.dot.className = 'dot' + (d.active ? ' on' : '');
   if (split) {
    const li = r.num.closest('li');
    if (!r.today) {
     li.className = 'cols'; r.today = el('span', 'num'); r.fresh = el('span', 'num');
     li.replaceChildren(li.querySelector('.label'), r.today, r.fresh, r.num);
    }
    for (const [node, value, cls] of [[r.today, d.today, 'today'], [r.fresh, d.new, 'fresh'], [r.num, d.count, 'total']]) {
     setText(node, value == null ? '-' : n(value));
     node.className = 'num ' + cls + (value ? '' : ' zero');
    }
    li.title = d.updated ? '마지막 갱신 ' + d.updated : '';
    return;
   }
   const text = n(d.count); if (r.num.textContent !== text) { r.num.textContent = text; }
   r.num.className = 'num' + (d.count ? '' : ' zero');
   const plusText = d.plus ? '오늘 +' + n(d.plus) : '';
   setText(r.plus, plusText); r.plus.hidden = !plusText;
   setText(r.when, d.updated || '');
  });
  updateCardControls(ref);
  if (ref.snap) {
   ref.snapProgress.update(c.snap_progress);
   const [label] = SNAP_STATUS[c.snap_progress?.status] || SNAP_STATUS.idle;
   const saved = c.snap_progress?.saved;
   setText(ref.snapSummary, '남성 스냅 · ' + label + (saved == null ? '' : ' · 신규 ' + n(saved) + '건'));
   ref.snap.refresh();
  }
 }

 $('cards').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const card = b.closest('.card'), id = card.dataset.id, job = card.dataset.job, name = card.dataset.name;
  if (b.dataset.act === 'files') return window.collectOpenFolder && window.collectOpenFolder('플랫폼/엑셀/' + id);
  const ref = cards.get(id);
  if (card.dataset.status === 'running') {
   return act({ action: 'stop', job }, `${name} 수집을 중단할까요?\n이미 저장된 자료는 그대로 남아요.`);
  }
  if (job) act({ action: 'start', job });
 });

 function renderAlerts(data) {
  const bad = data.cards.filter(c => c.status === 'error');
  if (!changed('alerts', bad.map(c => [c.name, c.note]))) return;
  const box = $('alerts'); box.replaceChildren();
  if (bad.length) { box.append(el('h2', '', '막힌 곳')); bad.forEach(c => { const p = el('p'); p.append(el('strong', '', c.name + ' '), document.createTextNode(c.note)); box.append(p); }); }
  box.hidden = !bad.length;
 }

 function table(headers, rows) {
  const t = el('table'); const h = el('tr'); headers.forEach(x => h.append(el('th', '', x))); t.append(h);
  rows.forEach(r => { const tr = el('tr'); r.forEach(cell => { const td = el('td', cell && cell.cls ? cell.cls : '', cell && cell.text !== undefined ? cell.text : cell); tr.append(td); }); t.append(tr); });
  return t;
 }

 function instagramToday(t) {
  const part = el('div', 'ig-today');
  if (!t) { part.append(el('p', 'muted', '오늘 게시물을 읽는 중이에요.')); return part; }
  const sum = el('dl', 'ig-sum');
  [['게시물', t.posts], ['사진', t.images], ['본문', t.captions], ['해시태그 있음', t.tagged], ['수집 계정', t.total_accounts]].forEach(([label, v]) => {
   const item = el('div'); item.append(el('dt', '', label), el('dd', '', n(v))); sum.append(item);
  });
  part.append(el('h3', '', '오늘 저장'), sum, el('p', 'muted', t.last ? '마지막 저장 ' + t.last + ' · 정제 전 게시물도 포함한 숫자예요.' : '오늘 저장한 게시물이 아직 없어요.'));
  if (!t.posts) return part;
  const shots = el('ul', 'ig-shots');
  t.recent.forEach(r => {
   const li = el('li'), link = el('a'), img = el('img');
   link.href = r.url; link.target = '_blank'; link.rel = 'noopener';
   img.src = r.image; img.alt = r.account + ' 게시물'; img.loading = 'lazy';
   link.append(img, el('span', '', r.account + ' · ' + r.at)); li.append(link); shots.append(li);
  });
  part.append(el('h3', '', '최근 저장 사진'), shots, el('h3', '', '계정별 수집'), table(['계정', '게시물'], t.accounts.map(a => [a.name, n(a.count)])));
  return part;
 }

 function renderInstagram(data) {
  const ig = data.instagram;
  if (!changed('ig', ig)) return;
  const box = $('ig-detail'); box.replaceChildren(el('h2', '', '인스타그램 진행'));
  box.append(instagramToday(ig.today), el('h3', 'ig-follow', '이번 실행'));
  const run = ig.run;
  if (run && run.pages !== undefined) {
   if (ig.run_started) box.append(el('p', 'muted', ig.run_started + ' 시작' + (ig.run_now ? ' · 지금 ' + ig.run_now : ' · 끝남')));
   box.append(table(['본 화면', '확인한 게시물', '저장', '이전 날짜', '한글 부족', '비패션', '빈 화면', '오류'],
    [[run.pages, run.posts_checked, run.images_saved, run.skipped_old, run.skipped_korean, run.skipped_nonfashion, run.empty_pages, run.errors].map(n)]));
  } else box.append(el('p', 'muted', '다음 인스타 수집부터 실행 중 값이 여기에 보여요.'));
  if (ig.lines.length) box.append(el('pre', '', ig.lines.join('\n')));
 }

 function renderCycle(data) {
  const c = data.cycle;
  if (!c || !changed('cycle', c)) return;
  const box = $('cycle-detail'); box.replaceChildren();
  const line = el('p', '', '지금 상태: ' + c.state); line.style.fontWeight = '600'; box.append(line);
  if (c.auto) box.append(el('p', 'muted', '자동 정제 ' + c.auto.checked + ' 확인 · ' + c.auto.reason + ' (대기 ' + Object.entries(c.auto.counts || {}).map(([k, v]) => k + ' ' + n(v)).join(', ') + ')'));
  box.append(el('p', 'muted', '순서: 수집 → 정제 → 특징 추출(SNS·쇼핑)과 텍스트 특징(동시에). 결과는 제품 선정 데이터 파일 하나에 쌓입니다. 사이클은 "전체 병렬 시작"으로 돌리면 이어서 진행됩니다. 예약 작업은 수집·정제까지만 합니다.'));
  if (c.selection) {
   const rows = c.selection['줄 수'] || {};
   box.append(el('p', 'muted', '제품 선정 데이터 ' + (c.selection['만든 때'] || '').replace('T', ' ') + ' · ' + Object.keys(rows).map(k => k + ' ' + n(rows[k])).join(' · ')));
  } else box.append(el('p', 'muted', '제품 선정 데이터 아직 없음'));
  if (c.last) {
   const l = c.last;
   box.append(el('p', 'muted', '마지막 사이클 ' + (l['시작'] || '').replace('T', ' ') + ' · ' + (l['점검'] ? '점검(모델 호출 없음) · ' : '') + (l['성공'] ? '성공' : '일부 실패') + ' · ' + n(l['초']) + '초'));
   box.append(table(['단계', '결과', '걸린 시간'], l['단계'].map(s => [s['이름'], s['결과'], s['초'] === undefined || s['초'] === null ? '-' : s['초'] + '초'])));
  } else box.append(el('p', 'muted', '아직 완료된 사이클이 없어요'));
 }

 function renderAuto(data) {
  const a = data.automation;
  if (!changed('auto', a)) return;
  const box = $('auto-detail'); box.replaceChildren();
  if (!a) { box.append(el('p', 'muted', '예약 작업을 읽지 못했어요.')); return; }
  const tasks = a['예약 작업'] || [];
  if (tasks.length) box.append(table(['작업', '마지막 실행', '다음 실행', '상태'], tasks.map(t => [t['이름'], t['마지막 실행'] || '기록 없음', t['다음 실행'] || '-', { text: t['판정'], cls: t['수준'] === 'bad' ? 'bad-text' : t['수준'] === 'ok' ? 'ok-text' : '' }])));
  else box.append(el('p', 'muted', '등록된 예약 작업이 없어요.'));
  const run = a['마지막 수집 에이전트 실행'];
  if (run) {
   const made = run['새로 정제'] || {};
   box.append(el('p', 'muted', '마지막 수집·정제 ' + run['시작'] + ' · ' + (run['종료'] || '-') + ((run['이유'] || []).length ? ' (' + run['이유'].join(', ') + ')' : '') + ' · 새로 정제 SNS ' + n(made.sns || 0) + ' · 쇼핑 ' + n(made.shop || 0) + ' · 검색어 ' + n(made.search || 0)));
   if ((run['실패 단계'] || []).length) box.append(el('p', 'muted', '실패한 단계: ' + run['실패 단계'].join(' / ')));
  }
  const pend = a['밀린 일'] || {}, wait = pend['특징 추출 대기'] || {};
  box.append(el('p', 'muted', '정제 대기 ' + n(pend['정제 대기'] || 0) + '건 · 특징 추출 대기 SNS ' + n(wait.sns || 0) + ' · 쇼핑 ' + n(wait.shop || 0) + '건 · 특징 파일 마지막 갱신 ' + (pend['특징 파일 갱신'] || '-')));
  box.append(el('p', 'muted', a['참고']));
 }

 function renderLogs(data) {
  if (!changed('logs', data.logs.map(l => [l.name, l.last]))) { return; }
  const box = $('log-detail'); box.replaceChildren(el('h2', '', '최근 로그'), table(['로그', '갱신', '마지막 줄'], data.logs.map(l => [l.name, l.ago, l.last])));
 }

 function render(data) {
  setText($('updated'), data.updatedAt + ' 기준 · 10초마다 갱신');
  renderKpis(data); renderAlerts(data);
  $('cards').querySelectorAll('.sk-col').forEach(node => node.remove());
  data.cards.forEach(updateCard);
  if (!$('cols-note') && data.cards.some(c => c.data.some(d => d.today !== undefined))) {
   const note = el('p', 'cols-note', '오늘 = 오늘 모은 자료(여러 번 돌려도 합쳐서 한 번씩) · 새 것 = 그중 처음 본 자료 · 누적 = 지금까지 모은 서로 다른 자료. 이미지는 정제를 통과한 수예요.');
   note.id = 'cols-note'; $('cards').before(note);
   document.querySelector('.data-heading').textContent = '누적 수집 데이터';
  }
  applyFilter();
  renderAuto(data); renderCycle(data); renderInstagram(data); renderLogs(data);
 }

 async function load() {
  if (loading) return; loading = true;
  const version = statusVersion;
  try {
   const r = await fetch('/collect/api/status', { cache: 'no-store' });
   if (!r.ok) throw Error('status');
   const data = await r.json();
   if (version === statusVersion) render(data);
  } catch { setText($('updated'), '연결을 확인해주세요. 마지막 화면은 그대로예요'); }
  finally {
   loading = false; const boot = $('boot'); if (boot) boot.classList.add('off');
   if (version !== statusVersion) load();
  }
 }
 // 날짜별 수집 현황: 신규를 맨 앞에. 자주 바뀌지 않아 처음과 5분마다만 읽는다
 async function loadDaily() {
  const box = $('daily-detail');
  try {
   const r = await fetch('/collect/api/daily', { cache: 'no-store' });
   if (!r.ok) throw Error('daily');
   const d = await r.json();
   if (!changed('daily', [d.rows, d.platforms])) return;
   calRows = d.platforms || []; drawCal();
   box.replaceChildren(el('h2', '', '날짜별 수집 현황'));
   if (!d.rows.length) { box.append(el('p', 'muted', '집계할 자료가 아직 없어요.')); return; }
   const wrap = el('div', 'daily-scroll'); const t = el('table', 'daily');
   const head = el('tr');
   ['날짜', '종류', '신규', '중복', '정제 완료', '유효', '보류', '제외', '미정제'].forEach((c, i) => head.append(el('th', i > 1 ? 'r' : '', c)));
   const thead = el('thead'); thead.append(head); t.append(thead);
   const body = el('tbody'); let last = '';
   d.rows.forEach(row => {
    const tr = el('tr', row['날짜'] === last ? '' : 'first');
    tr.append(el('td', 'date', row['날짜'] === last ? '' : row['날짜']), el('td', '', row['종류']));
    ['신규', '중복', '정제 완료', '유효', '보류', '제외', '미정제'].forEach(k => tr.append(el('td', 'r' + (k === '신규' ? ' new' : '') + (k === '미정제' && row[k] > 0 ? ' warn' : ''), n(row[k]))));
    last = row['날짜']; body.append(tr);
   });
   t.append(body); wrap.append(t); box.append(wrap);
   box.append(el('p', 'muted daily-note', '신규=그 자료를 처음 수집한 날 / 중복=다시 수집된 행(순위 자료는 매일 같은 상품이 잡혀 크게 나오는 게 정상)'));
  } catch { if (!box.firstChild) box.append(el('h2', '', '날짜별 수집 현황'), el('p', 'muted', '집계를 불러오지 못했어요.')); }
 }
 // 신규 수집 달력: 칸마다 그날 신규 합계, 많을수록 진하게. 날짜를 누르면 플랫폼별 표
 const CAL_PLATFORMS = [['instagram', '인스타그램', '게시물'], ['youtube', '유튜브', '영상'], ['musinsa', '무신사', '상품'], ['29cm', '29CM', '상품'], ['zigzag', '지그재그', '상품'], ['ably', '에이블리', '상품'], ['naver', '네이버', '검색어'], ['google_trends', '구글 트렌드', '검색어']];
 const NUM_KEYS = ['수집', '신규', '중복', '정제 완료', '유효', '보류', '제외', '미정제'];
 const pad = v => String(v).padStart(2, '0');
 const dateKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
 const nowDate = new Date();
 const todayKey = dateKey(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
 let calRows = [], calY = nowDate.getFullYear(), calM = nowDate.getMonth();
 function byDate() {
  const map = new Map();
  for (const row of calRows) { if (!map.has(row['날짜'])) map.set(row['날짜'], []); map.get(row['날짜']).push(row); }
  return map;
 }
 function drawCal() {
  const box = $('cal'); const map = byDate();
  const totals = new Map(); let max = 0;
  for (const [day, rows] of map) { const sum = rows.reduce((a, r) => a + Number(r['유효'] || 0), 0); totals.set(day, sum); if (sum > max) max = sum; }
  const head = el('div', 'cal-head');
  const prev = el('button', 'cal-nav', '이전'); prev.type = 'button'; prev.setAttribute('aria-label', '이전 달');
  const next = el('button', 'cal-nav', '다음'); next.type = 'button'; next.setAttribute('aria-label', '다음 달');
  prev.onclick = () => { calM--; if (calM < 0) { calM = 11; calY--; } drawCal(); };
  next.onclick = () => { calM++; if (calM > 11) { calM = 0; calY++; } drawCal(); };
  head.append(el('h2', '', '신규 수집 달력'), prev, el('b', 'cal-month', `${calY}년 ${calM + 1}월`), next);
  const grid = el('div', 'cal-grid');
  ['일', '월', '화', '수', '목', '금', '토'].forEach(w => grid.append(el('span', 'cal-week', w)));
  const first = new Date(calY, calM, 1).getDay(), last = new Date(calY, calM + 1, 0).getDate();
  for (let i = 0; i < first; i++) grid.append(el('span', 'cal-blank'));
  for (let day = 1; day <= last; day++) {
   const key = dateKey(calY, calM, day), sum = totals.get(key) || 0, has = map.has(key);
   const cell = el(has ? 'button' : 'span', 'cal-day' + (key === todayKey ? ' today' : '') + (has ? ' has' : ''));
   cell.append(el('i', 'cal-no', String(day)));
   if (sum > 0) {
    cell.append(el('b', 'cal-sum', n(sum)));
    const t = Math.sqrt(sum / max);
    cell.style.background = `rgba(20,20,20,${(0.08 + 0.78 * t).toFixed(2)})`;
    if (t > 0.5) cell.classList.add('dark');
   }
   if (has) { cell.type = 'button'; cell.setAttribute('aria-label', `${calM + 1}월 ${day}일 정제 통과 ${n(sum)}건, 플랫폼별 보기`); cell.onclick = () => openDay(key, cell); }
   grid.append(cell);
  }
  box.replaceChildren(head, grid, el('p', 'muted cal-note', '칸의 숫자 = 그날 신규 중 정제를 통과한 합계(착장·상품·검색어). 진할수록 많은 날. 날짜를 누르면 플랫폼별 표'));
 }
 let modalOpener = null;
 function closeDay() {
  const m = $('day-modal'); if (!m) return;
  m.remove(); document.removeEventListener('keydown', onModalKey);
  if (modalOpener && modalOpener.isConnected) modalOpener.focus();
  modalOpener = null;
 }
 function onModalKey(e) { if (e.key === 'Escape') closeDay(); }
 function openDay(key, opener) {
  closeDay(); modalOpener = opener;
  const rows = byDate().get(key) || [];
  const back = el('div', 'modal-back'); back.id = 'day-modal';
  back.addEventListener('mousedown', e => { if (e.target === back) closeDay(); });
  const dlg = el('div', 'modal'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', `${key} 플랫폼별 수집`);
  const top = el('div', 'modal-top'); const close = el('button', 'modal-close', '닫기'); close.type = 'button'; close.onclick = closeDay;
  top.append(el('h2', '', `${key} 플랫폼별 수집`), close);
  const wrap = el('div', 'daily-scroll'); const t = el('table', 'daily modal-table');
  const tr0 = el('tr'); ['플랫폼', '자료', ...NUM_KEYS].forEach((c, i) => tr0.append(el('th', i > 1 ? 'r' : '', c)));
  const th = el('thead'); th.append(tr0); t.append(th);
  const body = el('tbody'); const sum = Object.fromEntries(NUM_KEYS.map(k => [k, 0]));
  for (const [id, name, kind] of CAL_PLATFORMS) {
   const row = rows.find(r => r['플랫폼'] === id);
   const tr = el('tr', row ? '' : 'none');
   tr.append(el('td', 'date', name), el('td', '', row ? row['자료'] : kind));
   NUM_KEYS.forEach(k => {
    const v = row ? Number(row[k] || 0) : 0; sum[k] += v;
    tr.append(el('td', 'r' + (k === '신규' ? ' new' : '') + (k === '미정제' && v > 0 ? ' warn' : ''), row ? n(v) : '-'));
   });
   body.append(tr);
  }
  const total = el('tr', 'total'); total.append(el('td', 'date', '합계'), el('td', '', ''));
  NUM_KEYS.forEach(k => total.append(el('td', 'r' + (k === '신규' ? ' new' : ''), n(sum[k]))));
  body.append(total); t.append(body); wrap.append(t);
  dlg.append(top, wrap, el('p', 'muted daily-note', '정제 완료 = 유효 + 보류 + 제외. 미정제 = 아직 정제하지 않은 신규. - = 그날 수집 기록 없음'));
  back.append(dlg); document.body.append(back);
  document.addEventListener('keydown', onModalKey); close.focus();
 }
 $('start-all').onclick = () => act({ action: 'start_all' }, '대기 중인 플랫폼을 모두 동시에 시작할까요?');
 $('stop-all').onclick = () => act({ action: 'stop_all' }, '실행 중인 수집을 모두 중단할까요?\n이미 저장된 자료는 그대로 남아요.');
 load(); setInterval(load, 10000);
 // 인스타그램 진행·날짜별 현황·최근 로그: 제목을 눌러 여닫고, 닫은 상태는 기억한다
 document.querySelectorAll('.acc-btn').forEach(btn => {
  const body = $(btn.getAttribute('aria-controls')), key = 'acc-' + body.id;
  let saved = '1'; try { saved = localStorage.getItem(key) || '1'; } catch {}
  btn.setAttribute('aria-expanded', String(saved === '1')); body.hidden = saved !== '1';
  btn.onclick = () => {
   const open = body.hidden; body.hidden = !open; btn.setAttribute('aria-expanded', String(open));
   try { localStorage.setItem(key, open ? '1' : '0'); } catch {}
  };
 });
 drawCal(); loadDaily(); setInterval(loadDaily, 300000);
})();
