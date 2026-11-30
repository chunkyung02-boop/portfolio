// MD 에이전트: 대화로 수집·리포트·자료 조회를 움직이는 화면
(() => {
 const { el, api } = MONO;
 const EXAMPLES = [
  ['수집 현황', '오늘 수집한 자료와 실패한 출처를 정리해 줘'],
  ['레퍼런스', '최근 수집한 남성 아우터 자료를 찾아 줘'],
  ['트렌드 리포트', '최근 트렌드 리포트에서 추천 후보와 근거를 알려 줘'],
 ];
 let busy = false, timer = 0;

 MONO.register('agent', {
  label: 'MD 에이전트', icon: 'agent',
  async render(box) {
   clearInterval(timer);
   const head = el('div', 'head'); const title = el('div'); const sub = el('p', '', '');
   title.append(el('h1', '', 'MD 에이전트'), sub);
   const reset = el('button', 'btn', '새 대화'); head.append(title, reset);
   const log = el('div', 'md-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite');
   const pending = el('div', 'md-pending');
   const form = el('form', 'prompt md-input'); const input = el('textarea');
   input.placeholder = '찾고 싶은 착장이나 확인할 수집 상태를 입력하세요'; input.setAttribute('aria-label', 'MD 에이전트에게 요청'); input.rows = 2;
   const send = el('button', 'btn dark', '보내기'); send.type = 'submit'; form.append(input, send);
   const root = el('div', 'md-chat');
   const intro = el('section', 'md-intro');
   intro.append(el('h2', '', '패션 자료 탐색과 트렌드 조사'),
     el('p', '', '수집 상태부터 착장 자료, 최신 리포트까지 한곳에서 확인하세요.'));
   const examples = el('ul', 'md-examples');
   for (const [label, prompt] of EXAMPLES) {
    const item = el('li');
    const suggestion = el('button', '', label);
    suggestion.type = 'button';
    suggestion.append(el('span', '', prompt), el('span', 'md-example-arrow', '↗'));
    suggestion.onclick = () => { input.value = prompt; input.focus(); };
    item.append(suggestion); examples.append(item);
   }
   root.append(intro, log, pending, form, examples); box.append(head, root);
   let shown = '';

   const draw = (data, waiting) => {
    sub.textContent = '대화 모델 ' + data.model;
    log.textContent = '';
    const empty = !data.messages.length && !waiting && !data.pending?.length;
    root.classList.toggle('is-empty', empty);
    intro.hidden = examples.hidden = !empty;
    log.hidden = empty;
    for (const message of data.messages) {
     const row = el('div', 'md-row ' + message.role);
     row.append(el('div', 'md-text', message.text));
     for (const key of message.links || []) { const a = el('a', 'md-link', (data.screens?.[key] || key) + ' 화면 열기'); a.href = '#/' + key; row.append(a); }
     const meta = [];
     if (message.tools?.length) meta.push('실행: ' + message.tools.join(', '));
     if (message.meta) meta.push(`${message.meta.seconds}초 · 약 $${Number(message.meta.usd).toFixed(4)}`);
     if (meta.length) row.append(el('div', 'md-meta', meta.join(' · ')));
     log.append(row);
    }
    if (waiting) { const row = el('div', 'md-row user'); row.append(el('div', 'md-text', waiting)); log.append(row, el('p', 'md-wait', '처리 중')); }
    pending.textContent = '';
    for (const item of data.pending) {
     const row = el('div', 'md-confirm'); const text = el('div');
     text.append(el('b', '', item.summary), el('span', 'md-meta', item.path + ' ' + JSON.stringify(item.body).slice(0, 300)));
     const run = el('button', 'btn dark sm', '실행'), cancel = el('button', 'btn sm', '취소');
     for (const [b, verb] of [[run, 'confirm'], [cancel, 'cancel']]) b.onclick = async () => {
      run.disabled = cancel.disabled = true;
      try { current = await api('/api/md', { action: verb, id: item.id }); draw(current); } catch (error) { MONO.toast(error.message); run.disabled = cancel.disabled = false; }
     };
     row.append(text, run, cancel); pending.append(row);
    }
    const mark = data.messages.length + ':' + (data.messages.at(-1)?.at || '') + (waiting || '');
    if (mark !== shown) { shown = mark; log.scrollTop = log.scrollHeight; }
   };

   let current = await api('/api/md'); draw(current);

   async function submit(text) {
    if (busy || !text.trim()) return;
    busy = true; send.disabled = true; input.value = ''; draw(current, text);
    try { current = await api('/api/md', { action: 'send', text }); draw(current); }
    catch (error) { MONO.toast(error.message); input.value = text; draw(current); }
    finally { busy = false; send.disabled = false; input.focus(); }
   }
   form.onsubmit = event => { event.preventDefault(); submit(input.value); };
   input.onkeydown = event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); submit(input.value); } };
   reset.onclick = async () => { if (busy) return; current = await api('/api/md', { action: 'clear' }); draw(current); };
   // 뒤에서 끝난 작업의 알림을 받는다. 화면을 벗어나면 멈춘다.
   timer = setInterval(async () => {
    if (!log.isConnected) return clearInterval(timer);
    if (busy || document.hidden) return;
    try { const next = await api('/api/md'); if (next.messages.length !== current.messages.length) { current = next; draw(current); } } catch {}
   }, 15000);
  },
 });
})();
