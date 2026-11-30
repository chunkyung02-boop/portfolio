// 승인 리포트에서 제안을 선택해 검토용 기획전 초안을 만든다.
(() => {
 const { el, api, go } = MONO;
 const when = text => (text || '').slice(0, 16).replace('T', ' ');

 function block(title, rows) {
  const box = el('section', 'st-block');
  box.append(el('h3', 'st-title', title));
  if (!rows.length) { box.append(el('p', 'rp-empty', '비어 있어요.')); return box; }
  const ul = el('ul', 'st-list');
  for (const row of rows) { const li = el('li'); li.append(el('b', '', row[0])); if (row[1]) li.append(el('span', '', row[1])); ul.append(li); }
  box.append(ul);
  return box;
 }

 // 승인된 리포트의 종류별로 기획전 시작 자료(핵심 문장, 키워드, 활용 요소 또는 예상 아이템·방향)를 뽑는다
 function material(row) {
  const r = row.report, out = [];
  if (row.kind === 'forecast') {
   out.push(el('p', 'st-lead', r.headline));
   out.push(block('예상 아이템', (r.items || []).map(i => [i.name, '근거 강도 ' + i.signal])));
   out.push(block('기획 방향', (r.directions || []).map(d => [d.name, d.idea])));
   return out;
  }
  out.push(el('p', 'st-lead', r.executive.headline));
  out.push(block('트렌드 키워드', (r.trends || []).map(t => [t.term || t.name || '', t.stage || ''])));
  out.push(block('기획전 활용 요소', (r.proposals || []).map(p => [p.theme, p.concept])));
  return out;
 }

 function button(label, action, style = 'btn') {
  const control = el('button', style, label);
  control.type = 'button';
  control.onclick = action;
  return control;
 }

 function field(label, input) {
  const node = el('label', '', label);
  node.append(input);
  return node;
 }

 function pageEditor(doc, state) {
  const root = el('div', 'cra-page-editor');
  const keyOf = product => product.platform + ':' + product.product_id;
  const products = new Map(doc.brief.products.map(product => [keyOf(product), product]));
  const notice = el('p', 'rp-error');
  const text = (row, prop, label, maxLength) => {
   const input = el(prop === 'description' ? 'textarea' : 'input');
   input.maxLength = maxLength;
   input.value = row[prop];
   input.oninput = () => { row[prop] = input.value; };
   return field(label, input);
  };
  const updown = (list, index, items) => {
   const move = (position) => {
    [list[index], list[position]] = [list[position], list[index]];
    draw();
   };
   const up = button('위로', () => move(index - 1));
   const down = button('아래로', () => move(index + 1));
   up.disabled = index === 0; down.disabled = index === list.length - 1;
   items.append(up, down);
  };
 function chooseImage(value, fallback, label, change, size = [1200, 600], fallbackType = 'jpeg') {
   const wrap = el('div', 'cra-page-image');
   const data = value || fallback;
   if (data) {
    const image = el('img');
    image.src = 'data:image/' + (value ? 'jpeg' : fallbackType) + ';base64,' + data;
    if (size[0] === 900) image.style.aspectRatio = '3 / 2';
    image.alt = label;
    wrap.append(image);
   }
   const input = el('input'); input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp';
   input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
     const bitmap = await createImageBitmap(file);
     const canvas = document.createElement('canvas');
     [canvas.width, canvas.height] = size;
     const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height);
     const width = bitmap.width * scale, height = bitmap.height * scale;
     canvas.getContext('2d').drawImage(bitmap, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
     bitmap.close();
     change(canvas.toDataURL('image/jpeg', .85).split(',')[1]);
     notice.textContent = '';
     draw();
    } catch {
     notice.textContent = 'JPG, PNG, WebP 이미지를 열 수 없습니다.';
    }
   };
   wrap.append(field(label, input));
   return wrap;
  }
  function draw() {
   root.replaceChildren(el('h2', '', '기획전 페이지'), notice);
   state.sections.forEach((section, index) => {
    const group = el('section', 'cra-page-section');
    const heading = el('div', 'cra-page-section-head');
    const actions = el('div', 'cra-page-actions');
    updown(state.sections, index, actions);
    actions.append(button('섹션 삭제', () => {
     state.sections.splice(index, 1);
     state.styling_after = Math.min(state.styling_after, state.sections.length);
     draw();
    }));
    heading.append(el('h3', '', '상품 섹션 ' + (index + 1)), actions);
    const layout = el('select');
    for (const [key, label] of [['grid', '상품 그리드'], ['editorial', '설명 옆 상품'], ['feature', '큰 상품 이미지']]) {
     const option = el('option', '', label); option.value = key; layout.append(option);
    }
    layout.value = section.layout;
    layout.onchange = () => { section.layout = layout.value; draw(); };
    const add = el('select');
    const prompt = el('option', '', '검증 상품 선택'); prompt.value = ''; add.append(prompt);
    const used = new Set(state.sections.flatMap(row => row.product_ids));
    for (const [id, candidate] of products) {
     if (used.has(id)) continue;
     const option = el('option', '', candidate.title + ' · ' + candidate.platform);
     option.value = id; add.append(option);
    }
    add.onchange = () => {
     if (!add.value || section.product_ids.length >= 12) return;
     section.product_ids.push(add.value); draw();
    };
    const productGrid = el('div', 'cra-page-products ' + section.layout);
    section.product_ids.forEach((id, number) => {
     const product = products.get(id);
     const tile = el('div', 'cra-page-product');
     if (product?.image_url?.startsWith('https://')) {
      const image = el('img'); image.src = product.image_url; image.alt = ''; image.loading = 'lazy';
      tile.append(image);
     }
     const buttons = el('div', 'cra-page-actions');
     updown(section.product_ids, number, buttons);
     buttons.append(button('상품 빼기', () => { section.product_ids.splice(number, 1); draw(); }));
     tile.append(el('strong', '', product?.title || id), el('p', 'rp-note', product?.audience_evidence || '수집 근거 확인 필요'), buttons);
     productGrid.append(tile);
    });
    const picture = chooseImage(section.image, '', '섹션 이미지', value => { section.image = value; });
    if (section.image) picture.append(button('섹션 이미지 삭제', () => { section.image = ''; draw(); }));
    group.append(heading, text(section, 'title', '섹션 제목', 32), text(section, 'description', '섹션 설명', 200),
     field('상품 배치', layout), picture, productGrid, field('상품 추가', add));
    root.append(group);
   });
   root.append(button('상품 섹션 추가', () => {
    if (state.sections.length < 12) { state.sections.push({title: '', description: '', layout: 'grid', product_ids: [], image: ''}); draw(); }
   }));
   const styling = el('section', 'cra-page-section');
   const after = el('select');
   for (let i = 0; i <= state.sections.length; i++) {
    const item = el('option', '', i === 0 ? '상품 섹션 앞' : '상품 섹션 ' + i + ' 뒤');
    item.value = i; after.append(item);
   }
   after.value = state.styling_after;
   after.onchange = () => { state.styling_after = Number(after.value); };
   styling.append(el('h3', '', '스타일링 가이드'), field('가이드 위치', after),
    chooseImage(state.editorial, doc.draft.editorial, '에디토리얼 이미지 교체', value => { state.editorial = value; }));
   state.styling.forEach((entry, index) => {
    const row = el('div', 'cra-form');
    const buttons = el('div', 'cra-page-actions');
    updown(state.styling, index, buttons);
    buttons.append(button('가이드 삭제', () => { state.styling.splice(index, 1); draw(); }));
    row.append(text(entry, 'title', '가이드 제목', 32), text(entry, 'description', '가이드 설명', 200), buttons);
    styling.append(row);
   });
   styling.append(button('가이드 추가', () => {
    if (state.styling.length < 6) { state.styling.push({title: '', description: ''}); draw(); }
   }));
   root.append(styling, chooseImage(state.thumbnail, doc.draft.thumbnail,
    '썸네일 이미지 교체', value => { state.thumbnail = value; }, [900, 600], 'png'));
  }
  draw();
  root.redraw = draw;
  return root;
 }

 const editorState = {tab: 'products'};

 function editor(doc, mutate, leave, tab) {
  const draft = doc.draft;
  const layers = structuredClone(draft.layers);
  const copy = {...draft.copy};
  const page = draft.sections ? {
   sections: draft.sections.map(({products, ...section}) => ({
    ...section, product_ids: products.map(product => product.platform + ':' + product.product_id),
   })),
   styling: structuredClone(draft.styling), styling_after: draft.styling_after ?? 3,
   editorial: '', thumbnail: '',
  } : null;
  const list = page ? null : structuredClone(draft.products || []);
  const original = JSON.stringify([layers, copy, page, list]);
  const root = el('div', 'cra-editor');
  const board = el('div', 'cra-board');
  const controls = el('div', 'cra-form');
  const layerList = el('div', 'cra-layer-list');
  const inspector = el('div', 'cra-form');
  const properties = el('aside', 'cra-pane cra-form');
  const warning = el('p', 'rp-error');
  let selected = layers.length - 1;
  const locked = Boolean(doc.approved_at);
  const limit = (n, low, high) => Math.max(low, Math.min(high, n));

  function draw() {
   board.replaceChildren();
   layerList.replaceChildren();
   layers.forEach((layer, index) => {
    const node = el(layer.kind === 'text' ? 'div' : 'img', 'cra-layer' + (selected === index && !locked ? ' on' : ''));
    if (layer.kind === 'text') {
     node.textContent = layer.text;
     node.style.fontSize = (layer.size / 12) + 'cqw';
     node.style.color = layer.color;
     node.style.fontFamily = layer.weight === 'bold' ? "'MONO Banner', sans-serif" : "'Noto Sans KR', 'Malgun Gothic', sans-serif";
     node.style.fontWeight = layer.weight === 'bold' ? '700' : '400';
    } else { node.src = layer.src; node.alt = ''; node.draggable = false; }
    Object.assign(node.style, {left: layer.x / 12 + '%', top: layer.y / 6 + '%',
     width: layer.w / 12 + '%', height: layer.h / 6 + '%'});
    if (!locked) node.onpointerdown = event => {
     if (event.button !== 0) return;
     event.preventDefault();
     selected = index;
     inspect();
     const bounds = board.getBoundingClientRect();
     const start = [event.clientX, event.clientY, layer.x, layer.y];
     board.setPointerCapture(event.pointerId);
     board.onpointermove = move => {
      layer.x = limit(Math.round(start[2] + (move.clientX - start[0]) * 1200 / bounds.width), 0, 1200 - layer.w);
      layer.y = limit(Math.round(start[3] + (move.clientY - start[1]) * 600 / bounds.height), 0, 600 - layer.h);
      draw();
     };
     board.onlostpointercapture = () => { board.onpointermove = null; inspect(); };
     draw();
    };
    board.append(node);
    if (!locked) layerList.prepend(button(layer.kind === 'text' ? layer.text.slice(0, 25) || '빈 텍스트' : '이미지 ' + (index + 1),
     () => { selected = index; draw(); inspect(); }, selected === index ? 'btn dark' : 'btn'));
   });
  }

  function inspect() {
   inspector.replaceChildren();
   const layer = layers[selected];
   if (!layer || locked) return;
   for (const [key, label, min, max] of [
    ['x', '가로 위치', 0, 1200 - layer.w], ['y', '세로 위치', 0, 600 - layer.h],
    ['w', '너비', 1, 1200 - layer.x], ['h', '높이', 1, 600 - layer.y],
    ...(layer.kind === 'text' ? [['size', '글자 크기', 12, 100]] : []),
   ]) {
    const input = el('input'); input.type = 'number'; input.value = layer[key]; input.min = min; input.max = max;
    input.onchange = () => { layer[key] = limit(Math.round(input.valueAsNumber || min), min, max); input.value = layer[key]; draw(); };
    inspector.append(field(label, input));
   }
   if (layer.kind === 'text') {
    const text = el('textarea'); text.value = layer.text; text.maxLength = 240;
    text.oninput = () => { layer.text = text.value; draw(); };
    const color = el('input'); color.type = 'color'; color.value = layer.color;
    color.oninput = () => { layer.color = color.value; draw(); };
    inspector.append(field('텍스트', text), field('글자색', color));
   }
   const move = direction => {
    const next = selected + direction;
    if (next < 0 || next >= layers.length) return;
    [layers[selected], layers[next]] = [layers[next], layers[selected]];
    selected = next; draw(); inspect();
   };
   if (layer.kind === 'image') inspector.append(button('이미지 바꾸기', () => { replacing = selected; file.click(); }));
   inspector.append(button('앞으로', () => move(1)), button('뒤로', () => move(-1)), button('레이어 삭제', () => {
    layers.splice(selected, 1); selected = Math.min(selected, layers.length - 1); draw(); inspect();
   }));
  }

  const addLayer = layer => {
   if (layers.length >= 12) { warning.textContent = '레이어는 최대 12개입니다.'; return; }
   layers.push(layer); selected = layers.length - 1; warning.textContent = ''; draw(); inspect();
  };
  let replacing = -1;
  const file = el('input'); file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp'; file.hidden = true;
  file.onchange = async () => {
   const image = file.files[0];
   file.value = '';
   const index = replacing;
   replacing = -1;
   if (!image) return;
   if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 1500000) {
    warning.textContent = '1.5MB 이하의 JPG, PNG, WebP 파일을 선택해 주세요.'; return;
   }
   const reader = new FileReader();
   reader.onload = () => {
    if (index < 0) addLayer({kind: 'image', src: reader.result, x: 100, y: 100, w: 360, h: 240});
    else if (layers[index]?.kind === 'image') { layers[index].src = reader.result; draw(); }
   };
   reader.onerror = () => { warning.textContent = '이미지 파일을 읽지 못했습니다.'; };
   reader.readAsDataURL(image);
  };
  if (!locked) {
   controls.append(el('h2', 'st-title', '레이어'), layerList,
    button('텍스트 추가', () => addLayer({kind: 'text', text: '새 문구', x: 80, y: 80, w: 420, h: 110, size: 34, color: '#111111'})),
    button('이미지 추가', () => { replacing = -1; file.click(); }), file, warning);
  }
  const stage = el('section', 'cra-stage');
  stage.setAttribute('aria-label', '배너 캔버스');
  stage.append(board, el('p', 'rp-note', '1200 × 600 px'));
  root.append(controls, stage, properties);
  const panel = el('div', 'cra-form');
  if (!locked) {
   for (const [key, label] of [['title', '기획전 제목'], ['subtitle', '부제'], ['intro', '소개']]) {
    const input = el('textarea');
    input.value = copy[key];
    input.oninput = () => { copy[key] = input.value; };
    panel.append(field(label, input));
   }
  } else {
   panel.append(el('h3', '', copy.title), el('p', '', copy.subtitle), el('p', '', copy.intro));
  }
  const exportLink = el('a', 'btn', '저장된 배너 PNG');
  exportLink.href = 'data:image/png;base64,' + draft.banner;
  exportLink.download = 'MONO-' + doc.id + '-v' + doc.version + '.png';
  const toolbar = el('div', 'cra-workspace-actions');
  toolbar.append(button('미리보기로 돌아가기', () => {
   if (JSON.stringify([layers, copy, page, list]) === original ||
    window.confirm('저장하지 않은 변경사항을 버릴까요?')) leave();
  }));
  if (draft.banner) toolbar.append(exportLink);
  if (page) {
   const preview = el('a', 'btn', '저장된 전체 페이지 보기');
   preview.href = 'campaign-winter.html?id=' + doc.id;
   preview.target = '_blank'; preview.rel = 'noopener';
   toolbar.append(preview);
  } else {
   const preview = el('a', 'btn', '저장된 고객 화면 보기');
   preview.href = 'campaign-winter.html?id=' + doc.id;
   preview.target = '_blank'; preview.rel = 'noopener';
   toolbar.append(preview);
  }
  if (!locked) toolbar.append(button('수정본 검수 및 저장', () => mutate('edit',
   {layers, copy, ...(page ? {page} : {products: list.map(({manual, ...product}) => product)})}), 'btn dark'));
  properties.append(el('h2', 'st-title', '레이어 속성'), inspector, el('h2', 'st-title', '기획전 문구'), panel);
  draw();
  inspect();
  const workspace = el('div', 'cra-full-editor');
  const tabs = el('nav', 'cra-page-actions cra-workspace-tabs');
  tabs.setAttribute('aria-label', '편집 영역');
  const picker = MONO.productPicker(page ? {sections: page.sections, candidates: doc.brief.products, locked} : {list, locked});
  const pagePanel = page ? pageEditor(doc, page) : null;
  const panels = [['products', '상품 선정', picker], ...(page ? [['page', '페이지 문구·구성', pagePanel]] : []), ['banner', '배너·메인 문구', root]];
  const choices = panels.map(([key, label]) => button(label, () => choose(key)));
  function choose(key) {
   panels.forEach(([name, , panel], index) => {
    panel.hidden = name !== key;
    choices[index].setAttribute('aria-pressed', String(name === key));
   });
   if (key === 'products') picker.redraw();
   if (key === 'page') pagePanel.redraw();
   editorState.tab = key;
  }
  tabs.append(...choices);
  workspace.append(tabs, ...panels.map(([, , panel]) => panel));
  choose(panels.some(([key]) => key === tab) ? tab : 'products');
  return [toolbar, workspace];
 }

 function campaignAction(detail, index, action, version = 0, extras = {}) {
  return api('/api/campaign-draft', {action, report_id: detail.id, updated_at: detail.updated_at,
   proposal: index, version, ...extras});
 }

 function composer(detail, proposals, initial) {
  const form = el('section', 'cra-form st-block');
  const select = el('select');
  proposals.forEach(({proposal, index}) => {
   const option = el('option', '', proposal.theme); option.value = index; select.append(option);
  });
  if (proposals.some(({index}) => index === initial)) select.value = initial;
  const output = el('div', 'cra-form');
  const notice = el('p', 'rp-note');
  notice.setAttribute('role', 'status');
  let busy = false, version = 0;
  async function mutate(action, extras = {}) {
   if (busy) return;
   busy = select.disabled = true;
   notice.textContent = action === 'read' ? '인계 자료 확인 중' : '처리 중입니다. 제작과 검수에는 시간이 걸릴 수 있습니다.';
   try {
    const doc = await campaignAction(detail, Number(select.value), action, version, extras);
    version = doc.version;
    if (action === 'manual') {
     go('campaign-workspace', detail.id, {proposal: select.value});
     return;
    }
    show(doc);
    notice.textContent = doc.approved_at ? '최종 승인 및 DB 저장 완료' :
     doc.draft?.checks ? '검수 완료 · 버전 ' + version : doc.draft ? '편집 중 · 검수 전' : '제작 대기';
   } catch (error) {
    notice.textContent = error.message;
   } finally {
    busy = select.disabled = false;
   }
  }
  function show(doc) {
   const brief = doc.brief;
   const items = doc.draft?.products || brief.products;
   const rows = items.map(product => [product.title, doc.design_only ?
    [product.platform, product.price == null ? '가격 미확인' : '관찰가 ' + product.price.toLocaleString('ko-KR') + '원'].join(' · ') :
    '판매가 ' + product.sale_price.toLocaleString('ko-KR') + '원 · 재고 ' + product.stock +
    (product.margin === undefined ? '' : '개 · 단위 마진 ' + product.margin.toLocaleString('ko-KR') + '원 · 할인액 ' + product.discount.toLocaleString('ko-KR') + '원')]);
   output.replaceChildren(block('제작 조건', [[brief.target, brief.conditions], ['브랜드 가이드', brief.guide]]),
    block((doc.draft ? '선정 상품 ' : doc.design_only ? '수집 상품 후보 ' : '확정 상품 ') + rows.length + '개', rows));
   if (brief.observations.length) output.append(block('기획 근거', brief.observations.map(text => [text])));
   if (!doc.draft) {
    api('/api/campaigns').then(({campaigns}) => {
     const job = campaigns.find(row => row.id === doc.id);
     if (job && job.status !== '실패') notice.textContent = '승인 후 자동 제작 ' + job.status + ' · 목록에서 진행 상태를 확인하세요.';
     if (job?.error) notice.textContent = '자동 제작 실패 · ' + job.error;
    }).catch(() => {});
    output.append(button(doc.design_only ? 'CRA 시즌 기획전 제작' : '문구·배너 제작',
     () => mutate('generate'), 'btn dark'));
    if (!doc.design_only) output.append(button('빈 작업대에서 시작', () => mutate('manual')));
    return;
   }
   const preview = el('section', 'cra-preview');
   preview.append(el('h3', 'st-title', '배너 미리보기'));
   if (doc.draft.banner) {
    const image = el('img');
    image.alt = doc.draft.copy.title || '저장된 기획전 배너';
    image.src = 'data:image/png;base64,' + doc.draft.banner;
    preview.append(image);
   } else {
    preview.append(el('p', 'rp-note', '작업대에서 배너를 저장하면 여기에 표시됩니다.'));
   }
   if (doc.draft.copy.intro) preview.append(el('p', 'rp-note', doc.draft.copy.intro));
   if (!doc.approved_at) {
    const actions = el('div', 'cra-page-actions');
    for (const [tab, label] of [['products', '상품 선정 수정'], ...(doc.draft.sections ? [['page', '페이지 문구 수정']] : []), ['banner', '배너 수정']]) {
     actions.append(button(label, () => go('campaign-workspace', detail.id, {proposal: select.value, tab}), 'btn dark'));
    }
    preview.prepend(actions);
   }
   output.prepend(preview);
   if (doc.draft.trace?.length) {
    const trace = el('details', 'cra-form');
    trace.append(el('summary', '', 'CRA 실행 기록'),
     block('제작 단계', doc.draft.trace.map(step => [step.stage, step.model])));
    output.append(trace);
   }
   const live = el('a', 'btn', '고객 화면 미리보기');
   live.href = 'campaign-winter.html?id=' + doc.id;
   output.append(live);
   if (doc.approved_at) return;
   const reason = el('textarea'); reason.maxLength = 500;
   const approve = button('저장된 버전 최종 승인', () => {
    if (window.confirm('검수를 통과한 저장본을 최종 승인할까요?')) mutate('approve');
   }, 'btn dark');
   if (doc.design_only) {
    const live = el('a', 'btn dark', '시즌 기획전 전체 미리보기');
    live.href = 'campaign-winter.html?id=' + doc.id;
    output.append(live);
    const regenerate = el('details', 'cra-form');
    regenerate.append(el('summary', '', 'CRA로 다시 제작'));
    const feedback = el('textarea');
    feedback.maxLength = 500;
    regenerate.append(field('재제작 방향', feedback),
     button('배너·사진만 다시 제작', () => mutate('refresh_art', {reason: feedback.value})),
     button('스타일링 가이드만 다시 쓰기', () => mutate('refresh_styling', {reason: feedback.value})),
     button('상품 구성부터 새로 제작', () => mutate('regenerate', {reason: feedback.value})));
    output.append(regenerate);
    return;
   }
   if (doc.demo) output.append(el('p', 'rp-note', '연습용 기획전 · 더미 상품과 가상의 조건을 사용합니다.'));
   else if (doc.draft.checks) output.append(approve);
   if (!doc.demo && doc.draft.checks && doc.rejections.length < 2) output.append(field('반려 이유', reason), button('반려 후 재제작', () => mutate('reject', {reason: reason.value})));
  }
  select.onchange = () => { output.replaceChildren(); mutate('read'); };
  form.append(field('제작할 트렌드', select), notice, output);
  mutate('read');
  return form;
 }

 MONO.register('studio', {
  label: '기획전 초안', icon: 'studio', beta: true,
  async render(box, ctx) {
   const head = el('div', 'head'); const t = el('div');
   t.append(el('h1', '', '기획전 초안'), el('p', '', '승인 리포트의 제안을 골라 검토용 초안을 만듭니다.'));
   head.append(t);
   if (!ctx.sub) {
    t.querySelector('p').textContent = '매거진에서 승인한 트렌드의 기획전이 여기에 쌓입니다. 타일을 우클릭하면 고정·삭제 메뉴가 열립니다.';
    box.replaceChildren(head);
    await MONO.campaignBoard(box);
    return;
   }
   const back = button('기획전 목록', () => go('studio'));
   head.append(back);
   const root = el('div', 'rp'), listBox = el('div', 'rp-list'), docBox = el('section', 'rp-doc');
   root.append(listBox, docBox); box.replaceChildren(head, root);

   let rows = [];
   try { rows = (await api('/api/approved-reports')).approved || []; }
   catch (error) { docBox.append(el('p', 'rp-error', error.message)); return; }

   listBox.append(el('h2', 'rp-part-title', '승인된 리포트 ' + rows.length));
   if (!rows.length) {
    docBox.append(el('p', 'rp-empty', '승인된 리포트가 없어요.'));
    const open = el('button', 'btn dark', '매거진 열기'); open.type = 'button'; open.onclick = () => go('magazine'); docBox.append(open);
    return;
   }
   const items = el('div', 'rp-items');
   for (const row of rows) {
    const b = el('button', 'rp-item' + (row.id === ctx.sub ? ' on' : '')); b.type = 'button';
    b.append(el('b', '', (row.kind === 'forecast' ? '[예측] ' : '') + row.title),
     el('span', 'rp-meta', row.approved_at ? '승인 ' + when(row.approved_at).slice(5) : '디자인 검토'));
    b.onclick = () => { if (row.id !== ctx.sub) go('studio', row.id); };
    items.append(b);
   }
   listBox.append(items);

   let detail = null;
   try { detail = await api('/api/approved-reports?id=' + encodeURIComponent(ctx.sub)); }
   catch (error) { docBox.append(el('p', 'rp-error', error.message)); return; }
   const bar = el('div', 'rp-bar'); bar.append(el('h2', 'rp-part-title', detail.title));
   docBox.append(bar, el('p', 'rp-note', detail.approved_at ? '시작 자료 · 승인 ' + when(detail.approved_at) : '디자인 검토용'),
    ...material(detail));
   const confirmed = (detail.report.proposals || []).map((proposal, index) => ({proposal, index}))
    .filter(({proposal}) => proposal.handoff || proposal.seasonal_catalog);
   if (detail.kind === 'trend' && confirmed.length) {
    docBox.append(composer(detail, confirmed, Number(ctx.params.proposal)));
   } else {
    docBox.append(el('p', 'rp-note', '매거진에서 상품과 협력사 조건을 확정하고 기획전용으로 승인해 주세요.'),
     button('매거진 열기', () => go('magazine')));
   }
  },
 });

 MONO.register('campaign-workspace', {
  label: '기획전 작업대', hidden: true, workspace: true, flush: true,
  async render(box, ctx) {
   const shell = el('div', 'cra-workspace');
   const header = el('header', 'cra-workspace-header');
   const title = el('div', 'cra-workspace-title');
   const status = el('p', 'rp-note');
   status.setAttribute('role', 'status');
   const content = el('div', 'cra-workspace-content');
   header.append(title);
   shell.append(header, status, content);
   box.replaceChildren(shell);
   const index = Number(ctx.params.proposal);
   const back = () => go('studio', ctx.sub, {proposal: index});
   let saving = false;
   try {
    if (!ctx.sub || !Number.isInteger(index) || index < 0) throw Error('기획전 미리보기에서 수정하기를 눌러 주세요.');
    const detail = await api('/api/approved-reports?id=' + encodeURIComponent(ctx.sub));
    let doc = await campaignAction(detail, index, 'read');
    if (!doc.draft || doc.approved_at) throw Error('편집할 수 있는 초안이 없습니다.');
    title.append(el('h1', '', '기획전 작업대'), el('p', 'rp-note', detail.report.proposals[index].theme));
    editorState.tab = ctx.params.tab || 'products';
    const drawWorkspace = () => {
     const [toolbar, editing] = editor(doc, async (action, extras) => {
      if (saving) return;
      saving = true;
      shell.setAttribute('aria-busy', 'true');
      content.inert = true; toolbar.inert = true;
      status.textContent = '수정본을 검수하는 중입니다.';
      try {
       doc = await campaignAction(detail, index, action, doc.version, extras);
       drawWorkspace();
       status.textContent = '버전 ' + doc.version + ' 저장 완료';
      } catch (error) {
       status.textContent = error.message;
      } finally {
       saving = false;
       shell.removeAttribute('aria-busy');
       content.inert = false; toolbar.inert = false;
      }
     }, back, editorState.tab);
     header.replaceChildren(title, toolbar);
     content.replaceChildren(editing);
    };
    drawWorkspace();
    status.textContent = '저장된 버전 ' + doc.version;
   } catch (error) {
    title.append(el('h1', '', '기획전 작업대'));
    status.textContent = error.message;
    header.append(button('기획전으로 돌아가기', back));
   }
  },
 });
})();
