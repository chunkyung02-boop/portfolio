// 기획전 상품 확정: 상품 선정 에이전트가 해당 상품을 모두 고르고, MD는 사진을 보며 빼거나 더 넣는다.
(() => {
 const { el, api } = MONO;
 const MAX = 144, FULL = '상품은 ' + MAX + '개까지 넣을 수 있습니다.';  // 서버(cra_draft.MAX_PRODUCTS)와 같은 값
 const MONEY = [['list_price', '정상가(원)'], ['sale_price', '판매가(원)'], ['cost', '원가(원)'], ['stock', '재고(개)']];
 const CROSS = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
 const press = (label, run, style = 'btn') => {
  const node = el('button', style, label); node.type = 'button'; node.onclick = run; return node;
 };
 const field = (label, input) => { const node = el('label', '', label); node.append(input); return node; };
 const won = value => value == null ? '가격 미확인' : value.toLocaleString('ko-KR') + '원';

 // context(): {edition, theme, target}. onCount(개수). 반환 노드: suggest(), reset(), values(원가율, 재고)
 MONO.productChooser = (context, onCount = () => {}) => {
  const root = el('section', 'cx-part pc');
  const title = el('h2', '', '상품'), status = el('p', 'cx-note'), view = el('div');
  status.setAttribute('role', 'status');
  let list = [], ticket = 0, loading = false, table = false;

  function remove(index) { list.splice(index, 1); draw(); browser.refresh(); }

  function tile(item, index) {
   const node = el('li', 'pc-tile');
   const photo = el('span', 'pk-photo');
   if (item.image_url?.startsWith('https://')) {
    const image = el('img'); image.src = item.image_url; image.alt = ''; image.loading = 'lazy'; photo.append(image);
   }
   const cross = press('', () => remove(index), 'pc-cross');
   cross.innerHTML = CROSS;
   cross.setAttribute('aria-label', (item.title || '직접 입력 상품') + ' 빼기');
   node.append(photo, cross, el('span', 'pk-brand', [item.platform, item.brand].filter(Boolean).join(' · ')),
    el('strong', '', item.title || '직접 입력 상품'), el('span', 'pk-price', won(item.sale_price)));
   if (item.role === 'extra') node.append(el('span', 'pc-tag', '함께 입는 상품'));
   const other = MONO.audienceNote(item);
   if (other) node.append(el('span', 'pk-warn', other));
   if (item.reason) node.title = item.reason;
   return node;
  }

  function line(item, index) {
   const {row, text} = MONO.productLine(item.manual ? null : item, item.manual ? '직접 입력 상품' : item.title);
   if (item.manual) {
    for (const [key, label] of [['title', '상품명'], ['url', '상품 링크']]) {
     const input = el('input'); input.value = item[key]; input.placeholder = label; input.setAttribute('aria-label', label);
     input.oninput = () => { item[key] = input.value; };
     text.append(input);
    }
   }
   if (item.reason) text.append(el('span', 'pc-tag', (item.role === 'extra' ? '함께 입는 상품 · ' : '') + item.reason));
   const money = el('div', 'pk-money');
   for (const [key, label] of MONEY) {
    const input = el('input'); input.type = 'number'; input.min = 0; input.step = 1; input.value = item[key] ?? '';
    if (key === 'cost' || key === 'stock') input.placeholder = '일괄 값';
    input.oninput = () => { item[key] = Number.isInteger(input.valueAsNumber) ? input.valueAsNumber : null; };
    money.append(field(label, input));
   }
   text.append(money);
   const actions = el('div', 'pk-actions');
   actions.append(press('빼기', () => remove(index), 'btn pk-remove'));
   row.append(actions);
   return row;
  }

  function draw() {
   title.textContent = list.length ? '상품 ' + list.length + '개' : '상품';
   const items = el('ul', table ? 'pk-list' : 'pc-grid');
   items.append(...list.map(table ? line : tile));
   if (loading) {
    for (let i = 0; i < (list.length ? 4 : 12); i++) { const wait = el('li', 'pc-skeleton'); wait.setAttribute('aria-hidden', 'true'); items.append(wait); }
   } else if (!list.length) items.append(el('li', 'cx-note pc-empty', '선택한 상품이 없습니다. "상품 더 넣기"로 골라 주세요.'));
   view.replaceChildren(items);
   mode.textContent = table ? '사진으로 보기' : '가격·재고 하나씩 고치기';
   onCount(list.length);
  }

  const entry = (product, extra = {}) => ({title: product.title.slice(0, 150), url: product.url, brand: product.brand || '',
   platform: product.platform, product_id: product.product_id, image_url: product.image_url || '',
   list_price: product.price, sale_price: product.price, cost: null, stock: null, ...extra});

  function toggle(product, on) {
   if (on) {
    if (list.length >= MAX) { MONO.toast(FULL); return false; }
    list.push(entry(product));
   } else list = list.filter(item => item.url !== product.url);
   draw();
   return true;
  }

  async function suggest() {
   const request = context();
   if (!request.edition || !request.theme) return;
   const mine = ++ticket;
   again.disabled = loading = true;
   // 에이전트가 골랐던 상품은 새 후보로 바꾸고, 직접 넣은 상품은 남긴다
   list = list.filter(item => !item.reason);
   status.className = 'cx-note';
   status.textContent = '상품 DB에서 이 트렌드에 해당하는 상품을 모두 찾는 중입니다. 20~40초 걸립니다.';
   draw();
   try {
    const result = await api('/api/campaign/select', request);
    if (mine !== ticket) return;
    const taken = new Set(list.map(item => item.url));
    list = [...result.products.filter(product => !taken.has(product.url))
     .map(product => entry(product, {reason: product.reason || '에이전트 선정', role: product.role})), ...list].slice(0, MAX);
    const extra = result.products.filter(product => product.role === 'extra').length;
    status.textContent = '해당 상품 ' + (result.products.length - extra) + '개와 함께 입는 상품 ' + extra
     + '개를 골랐습니다. 필요 없는 상품은 사진 위 ×로 빼세요.'
     + (result.missing ? ' 상품 DB에서 못 찾은 품목: ' + result.missing : '')
     + (result.left_out ? ' 중심 상품은 겹치지 않게 50개까지만 담습니다(담지 않은 후보 ' + result.left_out + '개).' : '');
   } catch (error) {
    if (mine !== ticket) return;
    status.className = 'cx-error';
    status.textContent = error.message;
   }
   again.disabled = loading = false;
   draw(); browser.refresh();
  }

  const again = press('다시 고르기', suggest);
  const browser = MONO.productBrowser({isChecked: product => list.some(item => item.url === product.url), toggle});
  browser.hidden = true;
  const open = press('상품 더 넣기', () => {
   browser.hidden = !browser.hidden;
   open.textContent = browser.hidden ? '상품 더 넣기' : '상품 찾기 닫기';
   open.setAttribute('aria-expanded', String(!browser.hidden));
  });
  open.setAttribute('aria-expanded', 'false');
  const mode = press('', () => { table = !table; manual.hidden = !table; draw(); });
  const manual = press('목록에 없는 상품 입력', () => {
   if (list.length >= MAX) { MONO.toast(FULL); return; }
   list.unshift({manual: true, title: '', url: '', list_price: null, sale_price: null, cost: null, stock: null}); draw();
  });
  manual.hidden = true;
  const tools = el('div', 'pc-tools');
  tools.append(open, again, mode, manual);
  const head = el('div', 'cx-part-head'); head.append(title, tools);

  root.append(head, status, browser, view);
  root.suggest = suggest;
  root.busy = () => loading;
  // 트렌드를 바꾸면 앞 트렌드의 상품을 비운다
  root.reset = () => { ticket++; list = []; loading = false; again.disabled = false; status.textContent = ''; draw(); browser.refresh(); };
  // 원가·재고는 상품 DB에 없으므로, 비어 있는 상품에는 아래의 일괄 값을 넣는다
  root.values = (rate, stock) => {
   if (!list.length) throw Error('상품을 1개 이상 골라 주세요.');
   return list.map(item => {
    const row = Object.fromEntries(['title', 'url', ...MONEY.map(([key]) => key)].map(key => [key, item[key]]));
    if (row.cost == null && Number.isInteger(rate) && row.sale_price != null) row.cost = Math.round(row.sale_price * rate / 100);
    if (row.stock == null && Number.isInteger(stock)) row.stock = stock;
    if (row.cost == null || row.stock == null) throw Error('아래의 원가율과 재고를 입력해 주세요.');
    return row;
   });
  };
  draw();
  return root;
 };
})();
