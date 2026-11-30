(() => {
 const $ = id => document.getElementById(id);
 const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; };
 const n = v => Number(v || 0).toLocaleString('ko-KR');
 const size = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1073741824).toFixed(2) + ' GB';
 const when = ts => { const d = new Date(ts * 1000), p = x => String(x).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
 const letter = i => { let s = ''; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
 const api = async (url, body) => {
  const r = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(data.error || '요청을 처리하지 못했어요');
  return data;
 };

 let cwd = '', entries = [], current = null, loaded = false;
 const pv = { sheet: '', offset: 0, q: '' };

 function crumbs(path) {
  const nav = $('crumbs'); nav.replaceChildren();
  const part = (label, target) => { const b = el('button', 'crumb', label); b.onclick = () => go(target); return b; };
  nav.append(part('데이터', ''));
  let acc = '';
  path.split('/').filter(Boolean).forEach(seg => { acc += (acc ? '/' : '') + seg; nav.append(el('span', 'sep', '›'), part(seg, acc)); });
 }

 function renderList() {
  const q = $('fx-filter').value.trim().toLowerCase();
  const body = $('fx-table').querySelector('tbody'); body.replaceChildren();
  const rows = entries.filter(e => !q || e.name.toLowerCase().includes(q));
  rows.forEach(e => {
   const tr = el('tr', (e.type === 'dir' ? 'dir' : 'file') + (current && current.path === e.path ? ' sel' : ''));
   const name = el('td', 'name'); name.append(el('span', 'tag ' + (e.type === 'dir' ? 'tag-dir' : ''), e.type === 'dir' ? '폴더' : (e.ext || '').replace('.', '') || '파일'), document.createTextNode(' ' + e.name));
   if (e.type === 'dir' && e.count !== null && e.count !== undefined) name.append(el('span', 'muted sub', ' ' + n(e.count) + '개'));
   tr.append(name, el('td', 'r', e.type === 'dir' ? '' : size(e.size)), el('td', '', when(e.mtime)));
   tr.onclick = () => e.type === 'dir' ? go(e.path) : openPreview(e);
   body.append(tr);
  });
  $('fx-count').textContent = rows.length === entries.length ? `항목 ${n(entries.length)}개` : `${n(rows.length)} / ${n(entries.length)}개`;
 }

 async function go(path) {
  try {
   const data = await api('/collect/api/fs?path=' + encodeURIComponent(path));
   cwd = data.path; entries = data.items; $('fx-filter').value = '';
   $('fx-up').disabled = !cwd; crumbs(cwd); renderList();
  } catch (error) { $('fx-count').textContent = error.message; }
 }

 function button(label, cls, fn) { const b = el('button', cls || '', label); b.onclick = fn; return b; }

 async function openPreview(entry, resetPage = true) {
  current = entry; renderList();
  if (resetPage) { pv.sheet = ''; pv.offset = 0; pv.q = ''; }
  const box = $('pv'); $('pv-empty').hidden = true; box.hidden = false; const wait = el('div', 'sk-col'); wait.setAttribute('role', 'status'); wait.setAttribute('aria-label', '불러오는 중'); for (let i = 0; i < 6; i++) wait.append(el('i')); box.replaceChildren(wait);
  try {
   const url = `/collect/api/preview?path=${encodeURIComponent(entry.path)}&offset=${pv.offset}&limit=200&q=${encodeURIComponent(pv.q)}&sheet=${encodeURIComponent(pv.sheet)}`;
   renderPreview(await api(url));
  } catch (error) { box.replaceChildren(el('p', 'bad-text', error.message)); }
 }

 function header(info) {
  const head = el('div', 'pv-head');
  const title = el('div'); title.append(el('h2', '', info.name), el('p', 'muted', `${size(info.size)} · 수정 ${when(info.mtime)} · ${info.path}`));
  const actions = el('div', 'pv-actions');
  actions.append(
   button('외부 프로그램으로 열기', '', () => api('/collect/api/open', { path: info.path }).catch(e => alert(e.message))),
   button('폴더에서 보기', '', () => api('/collect/api/open', { path: info.path, reveal: true }).catch(e => alert(e.message))));
  if (info.deletable) actions.append(button('삭제', 'danger', async () => {
   if (!confirm(`'${info.name}' 파일을 휴지통으로 보낼까요?\n다른 기록이 이 파일을 참조할 수 있어요. 휴지통에서 되돌릴 수 있어요.`)) return;
   try { await api('/collect/api/delete', { path: info.path }); current = null; $('pv').hidden = true; $('pv-empty').hidden = false; await go(cwd); }
   catch (error) { alert(error.message); }
  }));
  else actions.append(el('span', 'muted', '삭제 불가(보호된 기록)'));
  head.append(title, actions); return head;
 }

 function pager(info) {
  const bar = el('div', 'pv-bar');
  const q = el('input'); q.type = 'search'; q.placeholder = '이 표에서 찾기'; q.value = pv.q; q.setAttribute('aria-label', '표에서 찾기');
  q.onkeydown = e => { if (e.key === 'Enter') { pv.q = q.value.trim(); pv.offset = 0; openPreview(current, false); } };
  const from = info.total ? info.offset + 1 : 0, to = Math.min(info.offset + 200, info.total);
  const label = el('span', 'muted', `${n(from)}–${n(to)} / ${n(info.total)}행`);
  const prev = button('이전', '', () => { pv.offset = Math.max(0, pv.offset - 200); openPreview(current, false); }); prev.disabled = info.offset <= 0;
  const next = button('다음', '', () => { pv.offset += 200; openPreview(current, false); }); next.disabled = info.offset + 200 >= info.total;
  bar.append(q, label, prev, next); return bar;
 }

 function renderPreview(info) {
  const box = $('pv'); box.replaceChildren(header(info));
  if (info.kind === 'table') {
   box.append(pager(info));
   const wrap = el('div', 'sheet'); const t = el('table');
   const letters = el('tr', 'letters'); letters.append(el('th', 'corner'));
   info.columns.forEach((_, i) => letters.append(el('th', '', letter(i))));
   const head = el('tr', 'heads'); head.append(el('th', 'rn', '1'));
   info.columns.forEach(c => { const th = el('th', '', c); th.title = c; head.append(th); });
   const thead = el('thead'); thead.append(letters, head); t.append(thead);
   const tb = el('tbody');
   info.rows.forEach((row, r) => {
    const tr = el('tr'); tr.append(el('th', 'rn', String(info.offset + r + 2)));
    row.forEach(c => { const td = el('td', '', c); if (c.length > 40) td.title = c; tr.append(td); });
    tb.append(tr);
   });
   t.append(tb); wrap.append(t); box.append(wrap);
   if (!info.rows.length) box.append(el('p', 'empty', pv.q ? '찾는 내용이 없어요' : '표시할 행이 없어요'));
   if (info.sheets) {
    const tabs = el('div', 'sheet-tabs');
    info.sheets.forEach(s => { const b = el('button', '', s); b.setAttribute('aria-pressed', String(s === info.sheet)); b.onclick = () => { pv.sheet = s; pv.offset = 0; pv.q = ''; openPreview(current, false); }; tabs.append(b); });
    box.append(tabs);
   }
  } else if (info.kind === 'image') {
   const img = el('img', 'pv-img'); img.src = '/collect/api/raw?path=' + encodeURIComponent(info.path); img.alt = info.name; box.append(img);
  } else if (info.kind === 'text') {
   box.append(el('pre', 'pv-text', info.text)); if (info.truncated) box.append(el('p', 'muted', '앞부분 200KB만 보여줘요. 전체는 외부 프로그램으로 열어 주세요.'));
  } else box.append(el('p', 'empty', '이 형식은 여기서 미리볼 수 없어요. 외부 프로그램으로 열어 주세요.'));
 }

 const VIEWS = { status: ['tab-status', 'view-status'], files: ['tab-files', 'view-files'], settings: ['tab-settings', 'view-settings'] };
 function show(name) {
  Object.entries(VIEWS).forEach(([key, [tab, view]]) => {
   $(tab).setAttribute('aria-pressed', String(key === name));
   const node = $(view);
   if (key === name) { node.hidden = false; node.classList.remove('enter'); void node.offsetWidth; node.classList.add('enter'); } else node.hidden = true;
  });
  if (name === 'files' && !loaded) { loaded = true; go(''); }
  if (name === 'settings' && window.collectSettingsOpen) window.collectSettingsOpen();
 }
 Object.keys(VIEWS).forEach(name => { $(VIEWS[name][0]).onclick = () => show(name); });
 // MONO 대시보드 안에 들어갈 때(embed): 바깥 메뉴가 #status·#files·#settings 로 화면을 고른다
 if (new URLSearchParams(location.search).has('embed')) document.documentElement.classList.add('embed');
 const fromHash = () => { const h = location.hash.replace('#', '').replace('data', 'status'); if (VIEWS[h]) show(h); };
 addEventListener('hashchange', fromHash); fromHash();
 $('fx-filter').oninput = renderList; $('fx-reload').onclick = () => go(cwd); $('fx-up').onclick = () => { const p = cwd.split('/').slice(0, -1).join('/'); go(p); };
 window.collectOpenFolder = path => { show('files'); loaded = true; go(path); };
})();
