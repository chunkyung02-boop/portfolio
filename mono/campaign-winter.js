'use strict';
const make = (tag, text, cls) => {
 const node = document.createElement(tag);
 if (text) node.textContent = text;
 if (cls) node.className = cls;
 return node;
};
const safeLink = value => {
 try { const u = new URL(value); return u.protocol === 'https:' ? u.href : ''; }
 catch { return ''; }
};
const catalog = document.querySelector('#catalog');
const imageData = (data, type) => 'data:image/' + type + ';base64,' + data;
function productCard(product) {
 const url = safeLink(product.url);
 const link = make(url ? 'a' : 'article', '', 'product');
 if (url) { link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
 const photo = make('div', '', 'photo');
 const src = safeLink(product.image_url);
 const fallback = () => photo.replaceChildren(make('span', '이미지 미확인', 'meta'));
 if (src) {
  const image = make('img');
  image.loading = 'lazy'; image.alt = product.title; image.src = src;
  image.onerror = fallback;
  photo.append(image);
 } else fallback();
 const price = product.sale_price ?? product.price;
 link.append(photo, make('span', [product.platform, product.brand].filter(Boolean).join(' · '), 'meta'),
  make('strong', product.title), make('span', price == null ? '가격 미확인' : price.toLocaleString('ko-KR') + '원', 'price'));
 if (product.observed_at) link.append(make('span', product.observed_at.slice(0,10) + ' 관찰', 'meta'));
 return link;
}
async function render() {
 const query = new URLSearchParams(location.search);
 const ident = query.get('id') || '';
 // 확인 화면 안에 띄울 때는 상단·하단과 제작 자료를 숨긴다
 document.body.classList.toggle('embed', query.has('embed'));
 const response = await fetch('/api/campaign/preview?id=' + encodeURIComponent(ident), {cache: 'no-store'});
 const data = await response.json();
 if (!response.ok) throw Error(data.error || '제작 결과를 불러오지 못했습니다.');
 const hero = document.querySelector('.hero');
 if (data.banner) {
  const wide = make('img', '', 'wide');
  wide.src = imageData(data.banner, 'png');
  wide.alt = data.banner_text.join(' · ') || data.copy.title;
  hero.append(wide);
  if (data.cover) {
   // 좁은 화면에서는 배너의 글자가 읽히지 않아 글자 없는 사진과 글을 따로 보여준다
   const small = make('img', '', 'narrow');
   small.src = imageData(data.cover, data.cover.startsWith('iVBOR') ? 'png' : 'jpeg');
   small.alt = '';
   const caption = make('figcaption', '', 'narrow');
   caption.append(make('strong', data.banner_text[0] || data.copy.title), make('span', data.banner_text[1] || ''));
   hero.append(small);
   // 배너 문구가 바로 아래 제목과 같으면 한 번만 보여준다
   if ((data.banner_text[0] || data.copy.title) !== data.copy.title) hero.append(caption);
   hero.classList.add('has-cover');
  }
 }
 document.title = (data.copy.title || '기획전') + ' | MONO';
 const intro = document.querySelector('.intro');
 intro.querySelector('h1').textContent = data.copy.title || '';
 intro.querySelector('.dek').textContent = data.copy.subtitle || '';
 intro.querySelector('.body').textContent = data.copy.intro || '';
 const edit = document.querySelector('#edit');
 edit.href = './#/campaign-workspace/' + encodeURIComponent(data.report_id) + '?proposal=' + data.proposal;
 edit.hidden = !data.current;
 document.querySelector('.note').textContent = (data.seasonal ? '시즌 기획전 시안 · 가격은 수집일 관찰가입니다. 현재 판매가와 재고는 상품 원문에서 확인할 수 있습니다. '
   : data.demo ? '연습용 기획전 · 원가·재고·행사 조건은 검토용 값입니다. ' : '승인 전 기획전 초안 · 가격은 승인 때 입력한 판매가입니다. ') + (data.styling.some(entry => entry.products?.length) ? '코디 상품의 관찰가는 수집일 가격이며 현재 가격·재고는 상품 원문에서 확인할 수 있습니다. ' : '')
  + '인물 사진은 상품 사진을 참조해 생성한 이미지입니다.';
 const nav = document.querySelector('#sections');
 catalog.replaceChildren();
 function addLead(section) {
  const lead = make('header', '', 'split');
  const body = make('div');
  body.append(make('p', section.lead_description));
  lead.append(make('h2', section.lead_title), body);
  catalog.append(lead);
 }
 // 코디마다 전신 사진, 설명, 연결 상품
 function addLooks() {
  const styling = make('section', '', 'looks');
  styling.id = 'styling';
  styling.append(make('h2', '스타일링 가이드'));
  const row = make('div', '', 'look-row');
  for (const look of data.styling) {
   const column = make('article', '', 'look');
   if (look.image) {
    const art = make('img', '', 'look-photo');
    art.src = imageData(look.image, 'jpeg');
    art.alt = look.title + ' 전신 착장 사진';
    column.append(art);
   }
   column.append(make('h4', look.title), make('p', look.description));
   if (look.products?.length) {
    const list = make('ul', '', 'look-items');
    for (const product of look.products) {
     const url = safeLink(product.url), src = safeLink(product.image_url);
     const link = make(url ? 'a' : 'div');
     if (url) { link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
     const thumb = make(src ? 'img' : 'span', '', 'look-thumb');
     if (src) { thumb.src = src; thumb.alt = ''; thumb.loading = 'lazy'; thumb.onerror = () => thumb.removeAttribute('src'); }
     const text = make('span', '', 'look-text');
     text.append(make('span', [product.label, product.brand].filter(Boolean).join(' · '), 'meta'), make('strong', product.title),
      make('span', product.price == null ? '가격 미확인' : product.price_note + ' ' + product.price.toLocaleString('ko-KR') + '원', 'price'));
     link.append(thumb, text);
     const item = make('li'); item.append(link); list.append(item);
    }
    column.append(make('h5', '코디 상품'), list);
   }
   row.append(column);
  }
  styling.append(row);
  catalog.append(styling);
 }
 function addStyling() {
  if (data.styling.some(entry => entry.products?.length)) return addLooks();
  const styling = make('section', '', 'styling');
  styling.id = 'styling';
  const art = data.editorial ? make('img') : make('div');
  if (data.editorial) { art.src = imageData(data.editorial, 'jpeg'); art.alt = '스타일링 가이드 착장 사진'; }
  const body = make('div', '', 'styling-copy');
  body.append(make('h2', '스타일링 가이드'));
  data.styling.forEach(entry => body.append(make('h4', entry.title), make('p', entry.description)));
  styling.append(art, body);
  catalog.append(styling);
 }
 const stylingAfter = Math.max(0, Math.min(data.styling_after ?? 3, data.sections.length));
 const guided = data.styling.length > 0;
 if (guided && stylingAfter === 0) addStyling();
 data.sections.forEach((section, index) => {
  if (section.lead_title) addLead(section);
  const lane = make('section', '', 'group ' + section.layout);
  lane.id = 'products-' + index;
  const anchor = make('a', section.title);
  anchor.href = '#' + lane.id;
  nav.append(anchor);
  // 중간 화보는 섹션 머리에 전체 폭으로 놓는다
  if (section.image) {
   const picture = make('img', '', 'chapter-image');
   picture.src = imageData(section.image, 'jpeg');
   picture.alt = section.title;
   picture.loading = 'lazy';
   lane.append(picture);
  }
  const description = make('header', '', 'chapter');
  description.append(make('h3', section.title), make('p', section.description));
  const row = make('div', '', 'products');
  row.append(...section.products.map(productCard));
  lane.append(description, row);
  catalog.append(lane);
  if (guided && index + 1 === stylingAfter) addStyling();
 });
 if (guided) {
  const styleLink = make('a', '스타일링 가이드');
  styleLink.href = '#styling';
  nav.append(styleLink);
 }
 if (data.products.length) {
   const lane = make('section', '', 'group ' + (data.products.length === 1 ? 'single' : data.products.length === 2 ? 'duo' : 'grid'));
   lane.id = 'products-list';
   const jump = make('a', '기획전 상품 ' + data.products.length + '개');
   jump.href = '#products-list';
   nav.append(jump);
  const header = make('header', '', 'chapter');
  header.append(make('h3', '기획전 상품'));
  const row = make('div', '', 'products');
  row.append(...data.products.map(productCard));
  lane.append(header, row);
  catalog.append(lane);
  if (data.editorial) {
   const art = make('img', '', 'chapter-image');
   art.src = imageData(data.editorial, 'jpeg');
   art.alt = '기획전 착장 사진';
   catalog.append(art);
  }
 }
 document.querySelector('#banner').href = imageData(data.banner, 'png');
 if (data.thumbnail) document.querySelector('#thumb').href = imageData(data.thumbnail, 'png');
 const trace = document.querySelector('#trace');
 for (const step of data.trace) trace.append(make('li', step.stage + ' · ' + step.model));
 document.querySelectorAll('body [hidden]').forEach(node => { node.hidden = false; });
}
render().catch(error => { catalog.textContent = error.message; });
