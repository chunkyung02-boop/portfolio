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
   const picks = el('div', 'md-picks');
   const imageButton = el('button', 'md-attach-btn', '이미지'), fileButton = el('button', 'md-attach-btn', '파일');
   const imageInput = el('input'), fileInput = el('input');
   for (const field of [imageInput, fileInput]) { field.type = 'file'; field.hidden = true; field.multiple = true; }
   imageInput.accept = 'image/png,image/jpeg,image/webp';
   fileInput.accept = '.txt,.md,.csv,.json,.pdf,.docx,.xlsx';
   imageButton.type = fileButton.type = 'button';
   imageButton.onclick = () => imageInput.click(); fileButton.onclick = () => fileInput.click();
   const send = el('button', 'btn dark', '보내기'), cancelReply = el('button', 'btn md-cancel', '취소하기');
   send.type = 'submit'; cancelReply.type = 'button'; cancelReply.hidden = true;
   const actions = el('div', 'md-actions'); actions.append(imageButton, fileButton, imageInput, fileInput, cancelReply, send);
   form.append(input, picks, actions);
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
   let selected = [], requestId = '', inflightFiles = [];

   function fileNames(files) {
    const line = el('div', 'md-files');
    for (const file of files || []) line.append(el('span', '', (file.kind === 'image' ? '이미지 · ' : '파일 · ') + file.name));
    return line;
   }
   function showPicks() {
    picks.textContent = '';
    for (const file of selected) {
     const chip = el('div', 'md-pick');
     if (file.type.startsWith('image/')) { const preview = el('img'); preview.src = file.preview; preview.alt = ''; chip.append(preview); }
     chip.append(el('span', '', file.name));
     const remove = el('button', '', '×'); remove.type = 'button'; remove.setAttribute('aria-label', file.name + ' 첨부 삭제');
     remove.onclick = () => { URL.revokeObjectURL(file.preview); selected = selected.filter(item => item !== file); showPicks(); };
     chip.append(remove); picks.append(chip);
    }
   }
   function choose(files) {
    for (const file of files) {
     if (selected.length >= 2) { MONO.toast('첨부는 2개까지 가능해요'); break; }
     if (file.size > 4_000_000) { MONO.toast('파일당 4MB 이하만 첨부할 수 있어요'); continue; }
     selected.push({ file, name: file.name, type: file.type, preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : '' });
    }
    showPicks();
   }
   imageInput.onchange = () => { choose(imageInput.files); imageInput.value = ''; };
   fileInput.onchange = () => { choose(fileInput.files); fileInput.value = ''; };
   function encode(file) {
    return new Promise((resolve, reject) => {
     const reader = new FileReader(); reader.onload = () => resolve({ name: file.name, data: reader.result });
     reader.onerror = () => reject(Error('첨부 파일을 읽지 못했어요')); reader.readAsDataURL(file.file);
    });
   }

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
     if (message.attachments?.length) row.append(fileNames(message.attachments));
     for (const key of message.links || []) { const a = el('a', 'md-link', (data.screens?.[key] || key) + ' 화면 열기'); a.href = '#/' + key; row.append(a); }
     const meta = [];
     if (message.tools?.length) meta.push('실행: ' + message.tools.join(', '));
     if (message.meta) meta.push(`${message.meta.seconds}초 · 약 $${Number(message.meta.usd).toFixed(4)}`);
     if (meta.length) row.append(el('div', 'md-meta', meta.join(' · ')));
     log.append(row);
    }
    if (waiting) { const row = el('div', 'md-row user'); row.append(el('div', 'md-text', waiting)); if (inflightFiles.length) row.append(fileNames(inflightFiles)); log.append(row, el('p', 'md-wait', '처리 중')); }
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
    if (busy || (!text.trim() && !selected.length)) return;
    busy = true; send.disabled = true; imageButton.disabled = fileButton.disabled = true; cancelReply.hidden = false;
    requestId = crypto.randomUUID().replaceAll('-', ''); inflightFiles = selected.map(file => ({ name: file.name, kind: file.type.startsWith('image/') ? 'image' : 'document' }));
    input.value = ''; draw(current, text || '첨부 파일을 확인해 주세요.');
    try {
     const attachments = await Promise.all(selected.map(encode));
     current = await api('/api/md', { action: 'send', text, attachments, request_id: requestId });
     selected.forEach(file => { if (file.preview) URL.revokeObjectURL(file.preview); }); selected = []; showPicks(); draw(current);
    } catch (error) { MONO.toast(error.message); input.value = text; draw(current); }
    finally { busy = false; requestId = ''; inflightFiles = []; send.disabled = imageButton.disabled = fileButton.disabled = false; cancelReply.hidden = true; cancelReply.disabled = false; cancelReply.textContent = '취소하기'; input.focus(); }
   }
   cancelReply.onclick = async () => {
    if (!requestId || cancelReply.disabled) return;
    cancelReply.disabled = true; cancelReply.textContent = '취소 중';
    try { await api('/api/md', { action: 'cancel_response', request_id: requestId }); }
    catch (error) { MONO.toast(error.message); cancelReply.disabled = false; cancelReply.textContent = '취소하기'; }
   };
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
