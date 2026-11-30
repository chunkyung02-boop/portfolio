// 작업대의 상품 선정: 왼쪽은 선정한 상품(빼기·순서·섹션 이동), 오른쪽은 상품 검색과 추가.
(() => {
 const { el, api } = MONO;
 const KINDS = [['전체', ''], ['아우터', '재킷|자켓|코트|패딩|파카|무스탕|블루종|점퍼'], ['니트·상의', '니트|스웨터|가디건|후드|셔츠|티셔츠|맨투맨|플리스'],
  ['하의', '팬츠|데님|진|슬랙스|치노|쇼츠'], ['신발·소품', '부츠|슈즈|스니커즈|머플러|비니|장갑|모자|가방']];
 const MONEY = [['list_price', '정상가'], ['sale_price', '판매가'], ['cost', '원가'], ['stock', '재고']];
 const keyOf = product => product.platform ? product.platform + ':' + product.product_id : product.url;
 const won = value => value == null ? '가격 미확인' : value.toLocaleString('ko-KR') + '원';

 const press = (label, run, style = 'btn') => {
  const node = el('button', style, label); node.type = 'button'; node.onclick = run; return node;
 };

 function line(product, id) {
  const row = el('li', 'pk-row');
  const shot = el('span', 'pk-shot');
  if (product?.image_url?.startsWith('https://')) {
   const image = el('img'); image.src = product.image_url; image.alt = ''; image.loading = 'lazy'; shot.append(image);
  }
  const text = el('div', 'pk-info');
  text.append(el('span', 'pk-brand', [product?.platform, product?.brand].filter(Boolean).join(' · ')),
   el('strong', '', product?.title || id));
  if (product?.url?.startsWith('https://')) {
   const link = el('a', 'pk-link', won(product.sale_price ?? product.price) + ' · 원문');
   link.href = product.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; text.append(link);
  }
  row.append(shot, text);
  return {row, text};
 }

 // options.sections: 시즌 기획전의 섹션 상태(product_ids) / options.list: 매거진 승인 기획전의 상품 배열
 MONO.productPicker = options => {
  const {sections, list, candidates, locked} = options;
  const root = el('div', 'pk');
  const chosen = el('section', 'pk-col');
  const add = el('section', 'pk-col');
  root.append(chosen, add);
  const known = new Map((candidates || []).map(product => [keyOf(product), product]));
  let target = 0, results = [], kind = '', query = '', platform = '', ticket = 0;
  const used = () => new Set(sections ? sections.flatMap(section => section.product_ids) : list.map(keyOf));

  function move(array, index, step) {
   [array[index], array[index + step]] = [array[index + step], array[index]];
   redraw();
  }

  function controls(array, index) {
   const box = el('div', 'pk-actions');
   const up = press('↑', () => move(array, index, -1)), down = press('↓', () => move(array, index, 1));
   up.setAttribute('aria-label', '위로'); down.setAttribute('aria-label', '아래로');
   up.disabled = index === 0; down.disabled = index === array.length - 1;
   box.append(up, down);
   return box;
  }

  function drawChosen() {
   chosen.replaceChildren();
   const total = sections ? sections.reduce((sum, section) => sum + section.product_ids.length, 0) : list.length;
   chosen.append(el('h2', '', '선정 상품 ' + total + '개'));
   if (sections) {
    sections.forEach((section, at) => {
     chosen.append(el('h3', '', (at + 1) + '. ' + (section.title || '제목 없는 섹션') + ' · ' + section.product_ids.length + '개'));
     const rows = el('ul', 'pk-list');
     section.product_ids.forEach((id, index) => {
      const {row} = line(known.get(id), id);
      if (!locked) {
       const box = controls(section.product_ids, index);
       const to = el('select'); to.setAttribute('aria-label', '다른 섹션으로 옮기기');
       sections.forEach((other, number) => { const o = el('option', '', (number + 1) + '번 섹션'); o.value = number; to.append(o); });
       to.value = at;
       to.onchange = () => {
        const next = sections[Number(to.value)];
        if (next.product_ids.length >= 12) { MONO.toast('섹션에는 상품을 12개까지 넣을 수 있습니다.'); to.value = at; return; }
        section.product_ids.splice(index, 1); next.product_ids.push(id); redraw();
       };
       box.append(to, press('빼기', () => { section.product_ids.splice(index, 1); redraw(); }, 'btn pk-remove'));
       row.append(box);
      }
      rows.append(row);
     });
     if (!section.product_ids.length) rows.append(el('li', 'rp-error', '상품을 1개 이상 넣거나, 페이지 구성에서 이 섹션을 삭제해 주세요.'));
     chosen.append(rows);
    });
    return;
   }
   const rows = el('ul', 'pk-list');
   list.forEach((product, index) => {
    const {row, text} = line(product, product.url);
    if (!locked) {
     if (product.manual) {
      for (const [key, label] of [['title', '상품명'], ['url', '상품 링크']]) {
       const input = el('input'); input.value = product[key]; input.placeholder = label; input.setAttribute('aria-label', label);
       input.oninput = () => { product[key] = input.value; };
       text.append(input);
      }
     }
     const money = el('div', 'pk-money');
     for (const [key, label] of MONEY) {
      const input = el('input'); input.type = 'number'; input.min = 0; input.step = 1; input.value = product[key] ?? '';
      input.oninput = () => { product[key] = Number.isInteger(input.valueAsNumber) ? input.valueAsNumber : null; };
      const wrap = el('label', '', label); wrap.append(input); money.append(wrap);
     }
     text.append(money);
     const box = controls(list, index);
     box.append(press('빼기', () => { list.splice(index, 1); redraw(); }, 'btn pk-remove'));
     row.append(box);
    }
    rows.append(row);
   });
   if (!list.length) rows.append(el('li', 'rp-error', '상품을 1개 이상 넣어 주세요.'));
   chosen.append(rows);
  }

  const search = el('input'); search.type = 'search'; search.placeholder = '상품명·브랜드 검색'; search.setAttribute('aria-label', '추가할 상품 검색');
  const mall = el('select'); mall.setAttribute('aria-label', '쇼핑몰');
  const names = sections ? [...new Set(candidates.map(p => p.platform))] : ['무신사', '29CM', '지그재그', '에이블리'];
  for (const name of ['', ...names]) { const o = el('option', '', name || '모든 쇼핑몰'); o.value = name; mall.append(o); }
  const chips = el('div', 'pk-chips');
  const into = el('select');
  const found = el('div');

  function put(product) {
   const id = keyOf(product);
   if (sections) {
    if (!sections[target]) return;
    if (sections[target].product_ids.length >= 12) { MONO.toast('섹션에는 상품을 12개까지 넣을 수 있습니다.'); return; }
    sections[target].product_ids.push(id);
   } else {
    if (list.length >= 15) { MONO.toast('상품은 15개까지 넣을 수 있습니다.'); return; }
    list.push({title: product.title.slice(0, 150), url: product.url, brand: product.brand || '', platform: product.platform,
     product_id: product.product_id, image_url: product.image_url || '', list_price: product.price, sale_price: product.price, cost: null, stock: null});
   }
   redraw();
  }

  function drawResults() {
   const taken = used();
   const words = query.trim().toLowerCase();
   const rows = results.filter(product => !taken.has(keyOf(product)) && (!platform || product.platform === platform)
    && (!kind || new RegExp(kind).test(product.title))
    && (!sections || !words || [product.title, product.brand].join(' ').toLowerCase().includes(words)));
   const ul = el('ul', 'pk-list');
   for (const product of rows.slice(0, 40)) {
    const {row} = line(product, keyOf(product));
    const box = el('div', 'pk-actions'); box.append(press('추가', () => put(product), 'btn dark')); row.append(box); ul.append(row);
   }
   found.replaceChildren(el('p', 'rp-note', rows.length > 40 ? rows.length + '개 중 40개 · 검색어로 좁혀 주세요' : rows.length + '개'), ul);
  }

  async function fetchResults() {
   if (sections) { results = candidates; drawResults(); return; }
   const mine = ++ticket;
   try {
    const data = await api('/api/campaign/products?' + new URLSearchParams({q: query.trim(), platform, kind}));
    if (mine !== ticket) return;
    results = data.products; drawResults();
   } catch (error) { found.replaceChildren(el('p', 'rp-error', error.message)); }
  }

  let wait = 0;
  search.oninput = () => { query = search.value; clearTimeout(wait); wait = setTimeout(fetchResults, 250); };
  mall.onchange = () => { platform = mall.value; fetchResults(); };
  into.onchange = () => { target = Number(into.value); };

  function drawChips() {
   chips.replaceChildren(...KINDS.map(([label, pattern]) => {
    const chip = press(label, () => { kind = pattern; drawChips(); fetchResults(); });
    chip.setAttribute('aria-pressed', String(kind === pattern));
    return chip;
   }));
  }

  function redraw() {
   if (sections) {
    target = Math.min(target, sections.length - 1);
    into.replaceChildren(...sections.map((section, number) => {
     const o = el('option', '', (number + 1) + '. ' + (section.title || '제목 없는 섹션')); o.value = number; return o;
    }));
    into.value = Math.max(target, 0);
   }
   drawChosen();
   drawResults();
  }

  if (!locked) {
   add.append(el('h2', '', '상품 추가'), search, mall, chips);
   if (sections) {
    const wrap = el('label', '', '추가할 섹션'); wrap.append(into); add.append(wrap,
     el('p', 'rp-note', '남성 분류가 확인된 수집 상품만 검색됩니다.'));
   } else {
    add.append(press('목록에 없는 상품 직접 입력', () => {
     if (list.length >= 15) { MONO.toast('상품은 15개까지 넣을 수 있습니다.'); return; }
     list.push({manual: true, title: '', url: '', list_price: null, sale_price: null, cost: null, stock: null}); redraw();
    }), el('p', 'rp-note', '가격은 수집 당시 관찰가로 채워집니다. 판매가·원가·재고를 확인해 입력해 주세요.'));
   }
   add.append(found);
  }
  drawChips();
  redraw();
  if (!locked) fetchResults();
  root.redraw = redraw;
  return root;
 };
})();
