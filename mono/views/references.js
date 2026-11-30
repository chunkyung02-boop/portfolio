// 레퍼런스 탐색: 인스타 사진·유튜브 썸네일·쇼핑몰 상품을 한 격자에서 검색하고 보드에 저장
(() => {
 const { el, api, sideItem, refCard, go, n, img, toast, saveToBoard, PLATFORM } = MONO;
 const SOURCES = [['', '전체'], ['instagram', '인스타그램'], ['youtube', '유튜브'], ['musinsa', '무신사'], ['29cm', '29CM'], ['zigzag', '지그재그'], ['ably', '에이블리']];
 let counts = {};

 function preview(item) {
  const dialog = el('dialog', 'reference-dialog');
  dialog.setAttribute('aria-labelledby', 'preview-title');
  const close = el('button', 'btn sm preview-close', '닫기');
  close.onclick = () => dialog.close();
  const detail = el('div', 'preview-detail');
  const title = el('h2', '', item.title || '레퍼런스'); title.id = 'preview-title';
  detail.append(close, title);
  const source = [PLATFORM[item.platform]?.[0], item.account, item.date, item.meta].filter(Boolean).join(' · ');
  if (source) detail.append(el('p', 'preview-source', source));
  const tags = el('div', 'filter-row');
  for (const tag of (item.tags || [])) {
   const chip = el('button', 'chip', '#' + tag);
   chip.onclick = () => { dialog.close(); go('references', '', { q: tag }); };
   tags.append(chip);
  }
  if (tags.childElementCount) detail.append(tags);
  const actions = el('div', 'filter-row preview-actions');
  if (/^https?:\/\//i.test(item.url || '')) {
   const original = el('a', 'btn', '원문 열기');
   original.href = item.url; original.target = '_blank'; original.rel = 'noopener noreferrer';
   actions.append(original);
  }
  const save = el('button', 'btn dark', '보드에 저장');
  save.onclick = async () => {
   save.disabled = true;
   try { await saveToBoard(item); save.textContent = '저장됨'; }
   catch (error) { save.disabled = false; toast(error.message); }
  };
  actions.append(save); detail.append(actions);
  const visual = el('div', 'preview-visual');
  const empty = () => visual.replaceChildren(el('span', '', '이미지 없음'));
  if (item.image) {
   const image = el('img'); image.src = img(item.image); image.alt = item.title || '레퍼런스 이미지';
   image.onerror = empty; visual.append(image);
  } else { empty(); }
  const layout = el('div', 'preview-layout'); layout.append(visual, detail); dialog.append(layout);
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
 }

 MONO.register('references', {
  label: '레퍼런스 탐색', icon: 'references',
  async render(box, ctx) {
   const q = ctx.params.q || '', platform = ctx.params.platform || '';
   const head = el('div', 'head'); const t = el('div'); t.append(el('h1', '', '레퍼런스 검색'), el('p', '', ''));
   head.append(t); box.append(head);
   const bar = el('form', 'searchbar reference-search');
   const input = el('input'); input.type = 'search'; input.placeholder = '예: 숏패딩, 데일리룩, 어그부츠, 브랜드명'; input.value = q; input.setAttribute('aria-label', '레퍼런스 검색');
   const btn = el('button', 'search-submit'); btn.type = 'submit'; btn.setAttribute('aria-label', '검색');
   btn.append(MONO.svg('references'));
   bar.append(input, btn); bar.onsubmit = e => { e.preventDefault(); go('references', '', { platform, q: input.value.trim() }); };
   box.append(bar);
   const sourceBar = el('nav', 'filter-row source-filter');
   sourceBar.setAttribute('aria-label', '레퍼런스 출처 필터');
   const data = await api(`/api/references?q=${encodeURIComponent(q)}&platform=${encodeURIComponent(platform)}&limit=60`);
   counts = data.platforms;
   const totalSources = Object.values(counts).reduce((sum, value) => sum + value, 0);
   for (const [id, label] of SOURCES) {
    const button = el('button', 'chip');
    button.append(document.createTextNode(label), el('span', 'filter-count', n(id ? counts[id] || 0 : totalSources)));
    button.setAttribute('aria-pressed', String(platform === id));
    button.onclick = () => go('references', '', { platform: id, q });
    sourceBar.append(button);
   }
   box.append(sourceBar);
   const chips = el('div', 'chips');
   data.chips.forEach(c => { const b = el('button', 'chip', '#' + c); b.setAttribute('aria-pressed', String(q === c)); b.onclick = () => go('references', '', { platform, q: q === c ? '' : c }); chips.append(b); });
   box.append(chips);
   const meta = el('div', 'meta-line'); const left = el('span'); left.append(el('strong', '', n(data.total)), document.createTextNode('개 레퍼런스' + (q ? ` · '${q}'` : '')));
   const metaActions = el('div', 'filter-row');
   metaActions.append(el('span', '', '최근 날짜 순'));
   if (q || platform) {
    const reset = el('button', 'btn sm', '필터 초기화');
    reset.onclick = () => go('references');
    metaActions.append(reset);
   }
   meta.append(left, metaActions);
   box.append(meta);
   const grid = el('div', 'grid reference-grid'); data.items.forEach(i => grid.append(refCard(i, { preview }))); box.append(grid);
   if (!data.items.length) box.append(el('div', 'empty', '찾는 레퍼런스가 없어요. 다른 검색어나 출처를 골라 보세요.'));
   if (data.total > data.items.length) {
    const more = el('div', 'more'); const b = el('button', 'btn', '더 보기'); more.append(b); box.append(more);
    let offset = data.items.length;
    b.onclick = async () => {
     b.disabled = true;
     try {
      const next = await api(`/api/references?q=${encodeURIComponent(q)}&platform=${encodeURIComponent(platform)}&offset=${offset}&limit=60`);
      next.items.forEach(i => grid.append(refCard(i, { preview })));
      offset += next.items.length;
      if (!next.items.length || offset >= next.total) more.remove();
     } catch (error) { toast(error.message); }
     finally { b.disabled = false; }
    };
   }
  },
 });
})();
