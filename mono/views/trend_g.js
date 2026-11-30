// 자유 탐색 G 리포트: 저장 결과 조회 전용. 화면 조회로 모델을 호출하지 않는다.
(() => {
 const {el, api, img, go} = MONO;
 const photoUrl = path => img(String(path || '').replace(/^데이터[\\/]/, ''));
 const labels = {pick:'선정', watch:'관찰', excluded:'제외'};
 const fields = {summary:'핵심 요약', why_selected:'선정 근거', evidence:'확인한 근거', spread:'노출 범위', supply:'상품 노출', competitor_status:'경쟁사 기획전', related_items:'관련 착장', risks:'한계', next_checks:'다음 확인', reason:'판단 근거', fact_link:'관찰 사실', note:'주의 사항'};
 function preview(photo, name) {
  const modal=el('dialog','gr-modal'); const close=el('button','gr-modal-close','닫기 ×'); close.type='button'; close.onclick=()=>modal.close();
  const image=el('img'); image.src=photoUrl(photo.image); image.alt=name+' 참고 착장';
  modal.append(close,image,el('p','',name+' · '+(photo.source_id||'')));
  modal.addEventListener('click',event=>{if(event.target===modal) modal.close();}); modal.addEventListener('close',()=>modal.remove());
  document.body.append(modal); modal.showModal();
 }
 function adjustments(report, listing) {
  const modal=el('dialog','gr-adjust-modal'); const title=el('h2','','후보 조정'); title.id='gr-adjust-title'; modal.setAttribute('aria-labelledby',title.id);
  const close=el('button','gr-modal-close','닫기 ×'); close.type='button'; close.onclick=()=>modal.close();
  modal.append(close,title,el('p','gr-adjust-note','저장한 조건은 다음 리포트 생성부터 적용됩니다. 현재 리포트 내용은 바뀌지 않습니다. 추가 검색어는 근거를 조사한 뒤 추천·관찰·제외 중 하나로 분류됩니다.'));
  const fixed=listing.fixed_exclude||[]; const locked=new Set(fixed.map(x=>x.name));
  if(fixed.length) {
   modal.append(el('h3','','고정 제외 · 읽기 전용'));
   const ul=el('ul'); for(const item of fixed) ul.append(el('li','',item.name+(item.why?' · '+item.why:''))); modal.append(ul);
  }
  const current=listing.adjust||{}; const exclude=new Set(current['제외']||[]); const candidates=report.candidates||[];
  modal.append(el('h3','','다음 리포트에서 제외할 후보')); const options=el('div','gr-adjust-options'); const checks=[];
  for(const c of candidates) {
   const label=el('label'); const input=el('input'); input.type='checkbox'; input.value=c.name; input.checked=exclude.has(c.name)||locked.has(c.name); input.disabled=locked.has(c.name);
   checks.push(input); label.append(input,document.createTextNode(c.name+(locked.has(c.name)?' · 고정 제외':''))); options.append(label);
  }
  modal.append(options);
  function inputField(labelText,value,description) {
   const label=el('label','gr-adjust-field'); label.append(el('strong','',labelText),el('small','',description));
   const input=el('textarea'); input.value=value.join('\n'); input.rows=3; label.append(input); modal.append(label); return input;
  }
  const add=inputField('다음 조사에 추가할 검색어',current['추가']||[],'검색어를 입력하면 다음 실행에서 자료를 찾습니다. 결과에 따라 추천·관찰·제외로 분류됩니다.');
  const names=new Set(candidates.map(x=>x.name));
  const other=inputField('추가 제외 키워드',[...exclude].filter(x=>!names.has(x)&&!locked.has(x)),'후보 목록 밖의 키워드 · 쉼표 또는 줄바꿈으로 구분');
  const state=el('p','gr-adjust-status'); state.setAttribute('role','status'); modal.append(state);
  const actions=el('div','gr-adjust-actions'); const cancel=el('button','btn','취소'); cancel.type='button'; cancel.onclick=()=>modal.close();
  const save=el('button','btn primary','조건 저장'); save.type='button';
  const parse=text=>[...new Set(text.split(/[,\n]/).map(x=>x.trim()).filter(Boolean))];
  save.onclick=async()=>{
   save.disabled=true; state.textContent='저장 중…';
   try {
    const result=await api('/api/trend-g',{add:parse(add.value),exclude:[...new Set([...checks.filter(x=>x.checked&&!x.disabled).map(x=>x.value),...parse(other.value)])]});
    listing.adjust=result; state.textContent='저장했습니다. 다음 리포트 생성부터 적용됩니다.';
   } catch(error) {state.textContent='저장 실패 · '+error.message+' 입력한 내용은 유지됩니다.';}
   finally {save.disabled=false;}
  };
  actions.append(cancel,save); modal.append(actions); modal.addEventListener('close',()=>modal.remove()); document.body.append(modal); modal.showModal();
 }
 function paragraphs(parent, value) {
  if (Array.isArray(value)) { const list=el('ul'); for(const v of value) list.append(el('li','',typeof v==='object'?JSON.stringify(v):v)); parent.append(list); }
  else if(value!=null && value!=='') parent.append(el('p','',typeof value==='object'?JSON.stringify(value):value));
 }
 function detail(parent, row, title) {
  if(!row) return;
  const section=el('section','gr-detail'); section.append(el('h4','',title));
  for(const [key,value] of Object.entries(row)) {
   if(['item','name'].includes(key) || value==null || value==='') continue;
   section.append(el('h5','',fields[key]||key)); paragraphs(section,value);
  }
  parent.append(section);
 }
 MONO.openG3Adjustments = async (id = '') => {
  const listing = await api('/api/trend-g');
  const sourceId = id || listing.reports?.[0]?.id || 'G3';
  const report = await api('/api/trend-g?id=' + encodeURIComponent(sourceId));
  adjustments(report, listing);
 };
})();
