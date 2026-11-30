// 프롬프트 관리: 에이전트별 프롬프트 파일(개발/프롬프트/*.md)을 보고 고치고, 이전 글로 되돌린다
(() => {
 const { el, api, go, toast } = MONO;
 const endpoint = '/api/prompts';
 const wide = matchMedia('(min-width:901px)');
 const when = text => (text || '').slice(0, 16).replace('T', ' ');

 function button(label, cls, onclick) {
  const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label);
  b.type = 'button'; if (onclick) b.onclick = onclick;
  return b;
 }

 MONO.register('prompts', {
  label: '프롬프트 관리', railLabel: '개발자 · 프롬프트 관리', icon: 'prompts', hidden: true,  // 개발자용 화면은 왼쪽 레일 아래쪽 별도 구역에 둔다
  async render(box, ctx) {
   let list = [], doc = null, notice = '';
   const root = el('div', 'rp');
   const listWrap = el('details', 'rp-list');
   const listBody = el('div', 'rp-items');
   const docWrap = el('section', 'rp-doc');
   listWrap.append(el('summary', '', '프롬프트 목록'), listBody);
   root.append(listWrap, docWrap); box.replaceChildren(root);
   listWrap.open = wide.matches || !ctx.sub;

   let dirty = false;
   const confirmLeave = () => !dirty || confirm('저장하지 않은 수정이 있어요. 이 프롬프트를 떠날까요?');

   function drawList() {
    listBody.replaceChildren();
    let agent = '';
    const order = [...new Set(list.map(x => x.agent))];  // 같은 에이전트는 한 묶음으로(목록 순서가 섞여도 제목이 반복되지 않게)
    for (const item of [...list].sort((a, b) => order.indexOf(a.agent) - order.indexOf(b.agent))) {
     if (item.agent !== agent) { agent = item.agent; listBody.append(el('h2', 'pm-agent', agent)); }
     const row = el('button', 'rp-item' + (item.name === ctx.sub ? ' on' : '')); row.type = 'button';
     if (item.name === ctx.sub) row.setAttribute('aria-current', 'true');
     row.append(el('b', '', item.label));
     row.append(el('span', 'rp-meta', item.model + ' · ' + item.chars.toLocaleString('ko-KR') + '자' + (item.versions ? ' · 이력 ' + item.versions : '')));
     row.onclick = () => { if (item.name !== ctx.sub && confirmLeave()) go('prompts', item.name); };
     listBody.append(row);
    }
   }

   function drawDoc() {
    docWrap.replaceChildren();
    if (!doc) {
     if (notice) { const p = el('p', 'rp-error', notice); p.setAttribute('role', 'alert'); docWrap.append(p); }
     else docWrap.append(el('p', 'rp-empty', '왼쪽에서 프롬프트를 선택해 주세요.'));
     return;
    }
    const head = el('header', 'rp-head');
    head.append(el('h1', '', doc.agent + ' · ' + doc.label));
    head.append(el('p', 'rp-sub', doc.model + ' · 파일 ' + doc.dir + '/' + doc.name + '.md · 마지막 수정 ' + when(doc.updated_at)));
    docWrap.append(head, el('p', 'pm-what', doc.what));

    const rules = [];
    if (doc.holes.length) rules.push('코드가 채우는 자리 ' + doc.holes.map(h => '{' + h + '}').join(', ') + ' 는 그대로 두어야 해요.');
    if (doc.keys.length) rules.push('코드가 읽는 출력 항목(' + doc.keys.join(', ') + ')이 글에 있어야 저장돼요. 출력 형식을 바꾸려면 코드도 같이 바꿔야 해요.');
    rules.push('저장하면 다음 호출부터 바로 적용돼요. 이전 글은 이력에 남아요.');
    const hint = el('ul', 'pm-rules'); rules.forEach(r => hint.append(el('li', '', r)));
    docWrap.append(hint);

    const area = el('textarea', 'pm-text'); area.id = 'pm-text'; area.value = doc.text; area.spellcheck = false;
    area.setAttribute('aria-label', doc.label + ' 프롬프트');
    const note = el('p', 'rp-notice'); note.setAttribute('role', 'status');
    const state = el('span', 'rp-dirty');
    const grow = () => { area.style.height = 'auto'; area.style.height = Math.max(320, area.scrollHeight + 4) + 'px'; };
    const sync = () => { dirty = area.value.trim() !== doc.text.trim(); state.textContent = dirty ? '저장 전 수정' : ''; save.disabled = !dirty; cancel.disabled = !dirty; count.textContent = area.value.length.toLocaleString('ko-KR') + '자'; };
    const count = el('span', 'pm-count');
    const save = button('저장', 'dark', async () => {
     save.disabled = true; note.textContent = ''; note.className = 'rp-notice';
     try {
      const saved = await api(endpoint, { action: 'save', name: doc.name, text: area.value, revision: doc.revision });
      doc = { ...saved, dir: doc.dir }; dirty = false; await loadList(); drawList(); drawDoc(); toast('저장했어요. 다음 호출부터 적용돼요.');
     } catch (error) { note.textContent = error.message; note.className = 'rp-notice rp-error'; sync(); }
    });
    const cancel = button('변경 취소', '', () => { area.value = doc.text; grow(); sync(); note.textContent = ''; });
    const actions = el('div', 'rp-actions'); actions.append(save, cancel, state, count);
    area.addEventListener('input', () => { grow(); sync(); });
    docWrap.append(actions, note, area);
    if (doc.appendix) {
     const tail = el('details', 'pm-tail'); tail.append(el('summary', '', '뒤에 자동으로 붙는 공통 규칙 보기'), el('pre', '', doc.appendix));
     docWrap.append(tail);
    }

    const history = el('details', 'rp-log pm-history'); history.append(el('summary', '', '이력 ' + doc.history.length + '건'));
    if (!doc.history.length) history.append(el('p', 'rp-note', '아직 바꾼 적이 없어요.'));
    for (const h of doc.history) {
     const row = el('div', 'pm-version');
     row.append(el('span', '', h.replaced_at + ' 에 바뀌기 전 글 · ' + h.chars.toLocaleString('ko-KR') + '자'));
     row.append(button('불러오기', 'sm', async () => {
      try { const v = await api(endpoint + '?name=' + encodeURIComponent(doc.name) + '&version=' + encodeURIComponent(h.version)); area.value = v.text; grow(); sync(); note.textContent = '이전 글을 불러왔어요. 저장해야 적용돼요.'; note.className = 'rp-notice'; }
      catch (error) { note.textContent = error.message; note.className = 'rp-notice rp-error'; }
     }));
     history.append(row);
    }
    docWrap.append(history);
    requestAnimationFrame(() => { grow(); sync(); });
   }

   async function loadList() { list = (await api(endpoint)).prompts || []; }
   try { await loadList(); } catch (error) { notice = error.message; }
   if (!ctx.sub && list.length) ctx = { ...ctx, sub: list[0].name };
   if (ctx.sub) {
    try { doc = { ...(await api(endpoint + '?name=' + encodeURIComponent(ctx.sub))), dir: '개발/프롬프트' }; } catch (error) { notice = error.message; }
   }
   drawList(); drawDoc();
  },
 });
})();
