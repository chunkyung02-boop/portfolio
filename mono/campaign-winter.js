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
 const ident = new URLSearchParams(location.search).get('id') || '';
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
   hero.append(small, caption);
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
 document.querySelector('.note').textContent = (data.sections.length ? '시즌 기획전 시안 · 가격은 수집일 관찰가입니다. 현재 판매가와 재고는 상품 원문에서 확인할 수 있습니다. '
  : data.demo ? '연습용 기획전 · 상품과 조건은 가상입니다. ' : '승인 전 기획전 초안 · 가격은 승인 때 입력한 판매가입니다. ') + '인물 사진은 상품 사진을 참조해 생성한 이미지입니다.';
 const nav = document.querySelector('#sections');
 catalog.replaceChildren();
 function addLead(section) {
  const lead = make('header', '', 'split');
  const body = make('div');
  body.append(make('p', section.lead_description));
  lead.append(make('h2', section.lead_title), body);
  catalog.append(lead);
 }
 function addStyling() {
  const styling = make('section', '', 'styling');
  styling.id = 'styling';
  const art = make('img');
  art.src = imageData(data.editorial, 'jpeg');
  art.alt = '스타일링 가이드 착장 사진';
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
  const description = make('header', '', 'chapter');
  description.append(make('h3', section.title), make('p', section.description));
  if (section.image) {
   const picture = make('img', '', 'chapter-image');
   picture.src = imageData(section.image, 'jpeg');
   picture.alt = section.title;
   description.append(picture);
  }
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
  const lane = make('section', '', 'group grid');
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
