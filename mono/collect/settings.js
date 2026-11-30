(() => {
 const $ = id => document.getElementById(id);
 const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; };
 const call = async (url, body) => {
  const r = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(data.error || '요청을 처리하지 못했어요');
  return data;
 };
 let state = null, current = 'instagram', loaded = false;
 const controls = {};

 function field(f, value) {
  const row = el('div', 'st-row');
  const label = el('label', 'st-label', f.label); label.htmlFor = 'st-' + f.key;
  let input;
  if (f.type === 'lines') { input = el('textarea'); input.rows = Math.min(10, Math.max(3, value.length + 1)); input.value = value.join('\n'); input.spellcheck = false; }
  else if (f.type === 'bool') { input = el('input'); input.type = 'checkbox'; input.checked = !!value; }
  else if (f.type === 'date') { input = el('input'); input.type = 'date'; input.value = value; }
  else if (f.type === 'text') { input = el('input'); input.type = 'text'; input.value = value; }
  else { input = el('input'); input.type = 'number'; input.value = value; if (f.min !== null) input.min = f.min; if (f.max !== null) input.max = f.max; input.step = f.type === 'float' ? '0.05' : '1'; }
  input.id = 'st-' + f.key; controls[f.key] = { f, input };
  const body = el('div', 'st-ctl'); body.append(input);
  if (f.type === 'bool') { const sw = el('span', 'muted', value ? '켜짐' : '꺼짐'); input.onchange = () => { sw.textContent = input.checked ? '켜짐' : '꺼짐'; }; body.append(sw); }
  if (f.help) body.append(el('p', 'st-help', f.help));
  row.append(label, body); return row;
 }

 function values() {
  const out = {};
  Object.entries(controls).forEach(([key, { f, input }]) => { out[key] = f.type === 'bool' ? input.checked : f.type === 'lines' ? input.value : input.value; });
  return out;
 }

 function render() {
  const wrap = $('st-wrap'); wrap.replaceChildren(); Object.keys(controls).forEach(k => delete controls[k]);
  const tabs = el('div', 'st-tabs');
  state.schema.forEach(p => { const b = el('button', '', p.name); b.setAttribute('aria-pressed', String(p.id === current)); b.onclick = () => { current = p.id; render(); }; tabs.append(b); });
  wrap.append(tabs);
  const spec = state.schema.find(p => p.id === current);
  const form = el('div', 'st-form');
  spec.fields.forEach(f => form.append(field(f, state.values[current][f.key])));
  const msg = el('span', 'st-msg muted', '저장하면 다음 실행부터 적용돼요. 이미 돌고 있는 작업은 그대로예요.');
  const actions = el('div', 'st-actions');
  const save = el('button', 'primary', '저장');
  save.onclick = async () => {
   try { state = await call('/collect/api/config', { values: { [current]: values() } }); msg.textContent = '저장했어요 · 다음 실행부터 적용돼요'; msg.className = 'st-msg ok-text'; render(); $('st-wrap').querySelector('.st-msg').textContent = '저장했어요 · 다음 실행부터 적용돼요'; $('st-wrap').querySelector('.st-msg').className = 'st-msg ok-text'; }
   catch (error) { msg.textContent = error.message; msg.className = 'st-msg bad-text'; }
  };
  const restart = el('button', '', '저장하고 지금 다시 시작');
  restart.onclick = async () => {
   if (!confirm(`${spec.name} 수집을 멈추고 바뀐 조건으로 다시 시작할까요?\n이미 저장된 자료는 그대로 남아요.`)) return;
   try {
    state = await call('/collect/api/config', { values: { [current]: values() } });
    const job = current;
    await call('/collect/api/job', { action: 'stop', job }); await call('/collect/api/job', { action: 'start', job });
    render(); const m = $('st-wrap').querySelector('.st-msg'); m.textContent = '저장하고 다시 시작했어요'; m.className = 'st-msg ok-text';
   } catch (error) { msg.textContent = error.message; msg.className = 'st-msg bad-text'; }
  };
  const reset = el('button', 'danger', '기본값으로');
  reset.onclick = async () => {
   if (!confirm(`${spec.name} 조건을 기본값으로 되돌릴까요?`)) return;
   try { state = await call('/collect/api/config_reset', { platform: current }); render(); } catch (error) { msg.textContent = error.message; msg.className = 'st-msg bad-text'; }
  };
  actions.append(save, restart, reset, msg);
  wrap.append(form, actions);
 }

 async function open() {
  if (loaded) return; loaded = true;
  try { state = await call('/collect/api/config'); render(); }
  catch (error) { loaded = false; $('st-wrap').replaceChildren(el('p', 'bad-text', error.message)); }
 }
 window.collectSettingsOpen = open;
})();
