// 기획전 목록과 작업대(상품·상세 페이지·배너를 직접 고치는 화면). 제작·확인 화면은 campaign.js.
(() => {
 const { el, api, go } = MONO;

 function block(title, rows) {
  const box = el('section', 'st-block');
  box.append(el('h3', 'st-title', title));
  if (!rows.length) { box.append(el('p', 'rp-empty', '비어 있어요.')); return box; }
  const ul = el('ul', 'st-list');
  for (const row of rows) { const li = el('li'); li.append(el('b', '', row[0])); if (row[1]) li.append(el('span', '', row[1])); ul.append(li); }
  box.append(ul);
  return box;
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

 // 상품 번호가 없는 직접 입력 상품은 링크로 구분한다(서버의 product_key와 같은 규칙)
 const productKey = product => product.platform ? product.platform + ':' + product.product_id : product.url;

 function pageEditor(doc, state) {
  const root = el('div', 'cra-page-editor');
  const products = new Map((doc.design_only ? doc.brief.products : doc.draft.products).map(product => [productKey(product), product]));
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
     field('상품 배치', layout), picture,
     ...(doc.design_only ? [productGrid, field('상품 추가', add)] : [el('p', 'rp-note', '상품은 상품 선정 탭에서 넣고 뺍니다.')]));
    root.append(group);
   });
   if (doc.design_only) root.append(button('상품 섹션 추가', () => {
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
    ...section, product_ids: products.map(productKey),
   })),
   styling: structuredClone(draft.styling), styling_after: draft.styling_after ?? 3,
   editorial: '', thumbnail: '',
  } : null;
  const list = page && doc.design_only ? null : structuredClone(draft.products || []);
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
   if (layer.kind === 'text') {
    const text = el('textarea'); text.value = layer.text; text.maxLength = 240;
    text.oninput = () => { layer.text = text.value; draw(); };
    const color = el('input'); color.type = 'color'; color.value = layer.color;
    color.oninput = () => { layer.color = color.value; draw(); };
    inspector.append(field('글', text), field('글자색', color));
   }
   const numbers = el('details', 'cra-form');
   numbers.append(el('summary', '', '위치·크기 숫자로 맞추기'));
   for (const [key, label, min, max] of [
    ...(layer.kind === 'text' ? [['size', '글자 크기', 12, 100]] : []),
    ['x', '가로 위치', 0, 1200 - layer.w], ['y', '세로 위치', 0, 600 - layer.h],
    ['w', '너비', 1, 1200 - layer.x], ['h', '높이', 1, 600 - layer.y],
   ]) {
    const input = el('input'); input.type = 'number'; input.value = layer[key]; input.min = min; input.max = max;
    input.onchange = () => { layer[key] = limit(Math.round(input.valueAsNumber || min), min, max); input.value = layer[key]; draw(); };
    (key === 'size' ? inspector : numbers).append(field(label, input));
   }
   inspector.append(numbers);
   const move = direction => {
    const next = selected + direction;
    if (next < 0 || next >= layers.length) return;
    [layers[selected], layers[next]] = [layers[next], layers[selected]];
    selected = next; draw(); inspect();
   };
   if (layer.kind === 'image') inspector.append(button('이미지 바꾸기', () => { replacing = selected; file.click(); }));
   inspector.append(button('앞으로', () => move(1)), button('뒤로', () => move(-1)), button('항목 삭제', () => {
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
   controls.append(el('h2', 'st-title', '배너 항목'), el('p', 'rp-note', '배너 위에서 끌어 옮길 수 있습니다.'), layerList,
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
  const toolbar = el('div', 'cra-workspace-actions');
  toolbar.append(button('확인 화면으로', () => {
   if (JSON.stringify([layers, copy, page, list]) === original ||
    window.confirm('저장하지 않은 변경사항을 버릴까요?')) leave();
  }));
  if (!locked) toolbar.append(button('저장하기', () => mutate('edit',
   {layers, copy, ...(page ? {page} : {}), ...(list ? {products: list.map(({manual, ...product}) => product)} : {})}), 'btn dark cx-main'));
  properties.append(el('h2', 'st-title', '선택한 항목'), inspector, el('h2', 'st-title', '기획전 문구'), panel);
  draw();
  inspect();
  const workspace = el('div', 'cra-full-editor');
  const tabs = el('nav', 'cra-page-actions cra-workspace-tabs');
  tabs.setAttribute('aria-label', '편집 영역');
  const picker = MONO.productPicker(list ? {list, locked} : {sections: page.sections, candidates: doc.brief.products, locked});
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

 MONO.register('studio', {
  label: '기획전',
  icon: 'studio', beta: true,
  async render(box, ctx) {
   if (ctx.sub === 'new') return MONO.campaignNew(box, ctx);
   if (ctx.sub) return MONO.campaignReview(box, ctx);
   const root = el('div', 'cx');
   const head = el('header', 'cx-head cx-home');
   const words = el('div');
   words.append(el('h1', '', '기획전'), el('p', 'cx-note', '트렌드를 고르면 상품 선정부터 상세 페이지까지 이어서 만듭니다.'));
   head.append(words, button('새 기획전 만들기', () => go('studio', 'new'), 'btn dark cx-main'));
   root.append(head); box.replaceChildren(root);
   await MONO.campaignBoard(root);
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
    let doc = await MONO.campaignAction(detail, index, 'read');
    if (!doc.draft || doc.approved_at) throw Error('편집할 수 있는 초안이 없습니다.');
    title.append(el('h1', '', '기획전 작업대'), el('p', 'rp-note', detail.report.proposals[index].theme));
    editorState.tab = ctx.params.tab || 'products';
    const drawWorkspace = () => {
     const [toolbar, editing] = editor(doc, async (action, extras) => {
      if (saving) return;
      saving = true;
      shell.setAttribute('aria-busy', 'true');
      content.inert = true; toolbar.inert = true;
      status.textContent = '수정사항을 저장하는 중입니다.';
      try {
       doc = await MONO.campaignAction(detail, index, action, doc.version, extras);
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
    status.textContent = '고친 뒤 "저장하기"를 누르면 수정사항이 저장됩니다.';
   } catch (error) {
    title.append(el('h1', '', '기획전 작업대'));
    status.textContent = error.message;
    header.append(button('확인 화면으로', back));
   }
  },
 });
})();
