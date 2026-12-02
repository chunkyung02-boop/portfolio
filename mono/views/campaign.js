// 기획전 3단계: 상품 고르기 → 자동 제작 → 확인·승인. 화면마다 큰 버튼은 하나.
(() => {
 const {el, api, go} = MONO;
 const STORE = 'mono-campaign-defaults';
 const FALLBACK = {target: '20~30대 남성', conditions: '별도 조건 없음', guide: '확인되지 않은 소재·기능·가격 혜택은 쓰지 않기', rate: '', stock: ''};
 const STAGES = ['문구', '배너 사진', '상세 페이지 글', '스타일링 코디', '스타일링 사진', '중간 화보'];
 const ACTIVE = ['대기', '제작 중'];

 const button = (label, run, style = 'btn') => {
  const node = el('button', style, label); node.type = 'button'; node.onclick = run; return node;
 };
 const field = (label, input) => { const node = el('label', 'cx-field', label); node.append(input); return node; };
 const note = text => el('p', 'cx-note', text);

 // 촬영 지시 세 칸. 모델 얼굴은 사진을 참조하고, 배경·자세·제품 착용법은 여기 적은 글로 정한다
 const SHOOT = [['background', '배경', '예: 비 온 뒤의 을지로 골목, 네온 반사'],
  ['pose', '모델 자세', '예: 계단에 걸터앉아 옆을 보기 (스타일링 사진은 고정 자세)'],
  ['product', '제품', '예: 지퍼를 반쯤 열고 안에 회색 니트']];
 function shootFields(values = {}) {
  const node = el('div', 'cx-shoot');
  const inputs = SHOOT.map(([name, label, example]) => {
   const input = el('textarea'); input.maxLength = 300; input.rows = 3; input.placeholder = example; input.value = values[name] || '';
   node.append(field(label, input));
   return [name, input];
  });
  return {node, value: () => Object.fromEntries(inputs.map(([name, input]) => [name, input.value.trim()]))};
 }

 MONO.campaignAction = (detail, index, action, version = 0, extras = {}) =>
  api('/api/campaign-draft', {action, report_id: detail.id, updated_at: detail.updated_at, proposal: index, version, ...extras});

 function header(title, current) {
  const head = el('header', 'cx-head');
  const back = el('a', 'cx-back', '기획전 목록'); back.href = '#/studio';
  const steps = el('ol', 'cx-steps');
  steps.setAttribute('aria-label', '제작 단계');
  ['상품 고르기', '자동 제작', '확인·승인'].forEach((name, index) => {
   const item = el('li', index + 1 < current ? 'done' : '', (index + 1) + ' ' + name);
   if (index + 1 === current) item.setAttribute('aria-current', 'step');
   steps.append(item);
  });
  head.append(back, el('h1', '', title), steps);
  return head;
 }

 function remembered() {
  try { return {...FALLBACK, ...JSON.parse(localStorage.getItem(STORE) || '{}')}; } catch { return {...FALLBACK}; }
 }

 // ① 상품 고르기
 MONO.campaignNew = async (box, ctx) => {
  const root = el('form', 'cx');
  root.noValidate = true;
  const saved = remembered();
  const edition = el('select'); edition.setAttribute('aria-label', '매거진');
  const trends = el('div', 'cx-trends');
  trends.setAttribute('role', 'group'); trends.setAttribute('aria-label', '트렌드');
  const message = el('p', 'cx-error'); message.setAttribute('role', 'alert');
  const input = (value, type = 'text') => { const node = el('input'); node.type = type; node.value = value; return node; };
  const target = input(saved.target), conditions = input(saved.conditions), guide = input(saved.guide);
  target.maxLength = 120; conditions.maxLength = 1200; guide.maxLength = 500;
  const shoot = shootFields();
  const rate = input(saved.rate, 'number'), stock = input(saved.stock, 'number');
  rate.min = 0; rate.max = 100; stock.min = 1; rate.placeholder = '50'; stock.placeholder = '10';
  const total = el('strong', 'cx-total', '선택한 상품 0개');
  const submit = el('button', 'btn dark cx-main', '기획전 만들기'); submit.type = 'submit';
  let magazine = null, theme = '', turn = 0;

  const chooser = MONO.productChooser(() => ({edition: magazine?.edition, theme, target: target.value.trim()}),
   count => { total.textContent = '선택한 상품 ' + count + '개'; message.textContent = ''; });

  function pickTrend(name) {
   theme = name;
   for (const node of trends.children) node.setAttribute('aria-pressed', String(node.dataset.name === name));
   chooser.reset();
   chooser.suggest();
  }

  async function load(value, wanted) {
   const mine = ++turn;
   magazine = null; theme = '';
   trends.replaceChildren(note('매거진을 불러오는 중입니다.'));
   chooser.reset();
   try {
    const loaded = await api('/api/magazine?edition=' + encodeURIComponent(value));
    if (mine !== turn) return;
    magazine = loaded;
    const rows = loaded.report.trends.filter(trend => trend.sourcing);
    trends.replaceChildren(...rows.map(trend => {
     const node = button('', () => { if (theme !== trend.name) pickTrend(trend.name); }, 'cx-trend');
     node.dataset.name = trend.name;
     node.append(el('strong', '', trend.name), el('span', '', trend.formula || trend.category || ''));
     return node;
    }));
    if (!rows.length) { trends.replaceChildren(note('이 매거진에는 기획전으로 만들 트렌드가 없습니다.')); return; }
    pickTrend((rows.find(trend => trend.name === wanted) || rows[0]).name);
   } catch (error) { if (mine === turn) trends.replaceChildren(el('p', 'cx-error', error.message)); }
  }

  const first = el('section', 'cx-part');
  const bar = el('div', 'cx-part-head'); bar.append(el('h2', '', '트렌드'), edition);
  first.append(bar, trends);
  const more = el('details', 'cx-more');
  const fields = el('div', 'cx-fields');
  fields.append(field('대상 고객', target), field('협력사 조건', conditions), field('금지 문구·브랜드 가이드', guide));
  more.append(el('summary', '', '대상 고객·조건'), fields);
  const scene = el('section', 'cx-part');
  scene.append(el('h2', '', '촬영 연출'), note('비워 두면 배경과 자세를 매번 새로 정합니다. 모델 얼굴과 상품은 사진을 따릅니다.'), shoot.node);
  const foot = el('div', 'cx-bar');
  const money = el('div', 'cx-money');
  money.append(field('원가율 %', rate), field('상품당 재고', stock));
  foot.append(total, money, submit, message);
  root.append(header('상품 고르기', 1), first, chooser, scene, more, foot);
  box.replaceChildren(root);

  root.onsubmit = async event => {
   event.preventDefault();
   message.textContent = '';
   if (!magazine || !theme) { message.textContent = '트렌드를 선택해 주세요.'; return; }
   if (chooser.busy()) { message.textContent = '상품을 고르는 중입니다. 끝난 뒤 눌러 주세요.'; return; }
   if (!target.value.trim() || !conditions.value.trim() || !guide.value.trim()) {
    more.open = true; message.textContent = '대상 고객·조건·가이드를 입력해 주세요.'; return;
   }
   let products;
   try { products = chooser.values(rate.valueAsNumber, stock.valueAsNumber); }
   catch (error) { message.textContent = error.message; (Number.isInteger(rate.valueAsNumber) ? stock : rate).focus(); return; }
   submit.disabled = true; submit.textContent = '만들기 시작하는 중';
   try {
    const result = await api('/api/magazine', {action: 'approve', edition: magazine.edition, revision: magazine.revision,
     theme, target: target.value, conditions: conditions.value, guide: guide.value, shoot: shoot.value(), products});
    try {
     localStorage.setItem(STORE, JSON.stringify({target: target.value, conditions: conditions.value, guide: guide.value,
      rate: rate.value, stock: stock.value}));
    } catch {}
    if (result.campaign_error) MONO.toast('저장했지만 제작을 시작하지 못했습니다: ' + result.campaign_error);
    const index = result.report.trends.filter(row => row.sourcing).findIndex(row => row.name === theme);
    go('studio', result.approval_id, {proposal: Math.max(index, 0)});
   } catch (error) { message.textContent = error.message; }
   finally { submit.disabled = false; submit.textContent = '기획전 만들기'; }
  };
  // Enter로 의도치 않게 제작이 시작되지 않게 한다
  root.onkeydown = event => { if (event.key === 'Enter' && event.target.tagName === 'INPUT') event.preventDefault(); };
  edition.onchange = () => load(edition.value);

  try {
   const [latest, history] = await Promise.all([api('/api/magazine'), api('/api/magazine/runs')]);
   const choices = [[latest.edition, '최신 매거진 · ' + latest.report.title],
    ...(history.runs || []).filter(run => run.status === 'completed')
     .map(run => [run.id, run.started_at.slice(0, 10) + ' · ' + (run.title || '제목 없는 매거진')])];
   const wanted = ctx.params.edition || latest.edition;
   if (!choices.some(([id]) => id === wanted)) choices.push([wanted, '선택한 매거진']);
   edition.replaceChildren(...choices.map(([id, label]) => { const o = el('option', '', label); o.value = id; return o; }));
   edition.value = wanted;
   load(wanted, ctx.params.theme);
  } catch (error) { trends.replaceChildren(el('p', 'cx-error', error.message)); }
 };

 // 검수 지적을 처음 보는 사람도 알 수 있는 말로
 const plain = text => String(text)
  .replace(/\(HTTP 401\)\.?/g, '(API 키 거부: .env의 OpenAI 키를 새로 넣어야 합니다)')
  .replace(/옷 일치 점수 \[?(\d+)\]?/, '사진 속 옷이 상품과 다를 수 있음 (점수 $1)')
  .replace(/빈티지·힙 점수 \[?(\d+)\]?/, '분위기가 약함 (점수 $1)');

 function elapsed(since) {
  const seconds = Math.max(0, Math.round((Date.now() - since) / 1000));
  return Math.floor(seconds / 60) + '분 ' + String(seconds % 60).padStart(2, '0') + '초';
 }

 function clock(node, since) {
  const draw = () => { node.textContent = '지난 시간 ' + elapsed(since); };
  draw();
  const timer = setInterval(() => (node.isConnected ? draw() : clearInterval(timer)), 1000);
 }

 // ② 자동 제작과 ③ 확인·승인
 MONO.campaignReview = async (box, ctx) => {
  const root = el('div', 'cx');
  box.replaceChildren(root);
  let detail;
  try { detail = await api('/api/approved-reports?id=' + encodeURIComponent(ctx.sub)); }
  catch (error) { root.append(header('기획전', 1), el('p', 'cx-error', error.message)); return; }
  const proposals = (detail.report.proposals || []).map((proposal, index) => ({proposal, index}))
   .filter(({proposal}) => proposal.handoff || proposal.seasonal_catalog);
  if (!proposals.length) {
   root.append(header('기획전', 1), note('이 매거진에는 아직 고른 상품이 없습니다.'),
    button('상품 고르기', () => go('studio', 'new'), 'btn dark cx-main'));
   return;
  }
  const chosen = proposals.find(row => row.index === Number(ctx.params.proposal)) || proposals[0];
  const index = chosen.index, theme = chosen.proposal.theme;
  const body = el('div', 'cx-body');
  let doc, job, busy = false;

  const jobOf = async () => (await api('/api/campaigns')).campaigns.find(row => row.id === doc.id);

  async function refresh() {
   doc = await MONO.campaignAction(detail, index, 'read');
   job = await jobOf();
   show();
  }

  function paint(step, ...nodes) {
   const head = header(theme, step);
   if (proposals.length > 1) {
    const tabs = el('nav', 'cx-themes'); tabs.setAttribute('aria-label', '같은 매거진의 다른 트렌드');
    for (const row of proposals) {
     const link = el('a', '', row.proposal.theme);
     link.href = '#/studio/' + encodeURIComponent(detail.id) + '?proposal=' + row.index;
     if (row.index === index) link.setAttribute('aria-current', 'page');
     tabs.append(link);
    }
    head.append(tabs);
   }
   body.replaceChildren(...nodes);
   root.replaceChildren(head, body);
  }

  function show() {
   if (job && ACTIVE.includes(job.status)) progress();
   else if (!doc.draft) waiting();
   else review();
  }

  async function queue(request) {
   try { await api('/api/campaigns', request); job = await jobOf(); show(); }
   catch (error) { MONO.toast(error.message); }
  }

  function waiting() {
   if (job?.status === '실패') {
    paint(2, el('h2', 'cx-title', '제작에 실패했습니다'), el('p', 'cx-error', job.error),
     button('다시 만들기', () => queue({action: 'retry', id: doc.id}), 'btn dark cx-main'));
    return;
   }
   const start = button('자동 제작 시작', async () => {
    start.disabled = true; start.textContent = '만드는 중입니다. 몇 분 걸립니다.';
    try { await MONO.campaignAction(detail, index, 'generate', doc.version); await refresh(); }
    catch (error) { MONO.toast(error.message); start.disabled = false; start.textContent = '자동 제작 시작'; }
   }, 'btn dark cx-main');
   paint(2, el('h2', 'cx-title', '상품 ' + doc.brief.products.length + '개를 확정했습니다'),
    note('문구, 배너, 상세 페이지를 차례로 만듭니다.'), start);
  }

  function progress() {
   const list = el('ol', 'cx-progress');
   const title = el('h2', 'cx-title'), time = el('p', 'cx-note');
   const draw = () => {
    title.textContent = job.status === '대기' ? '앞선 제작이 끝나기를 기다리는 중' : '자동 제작 중';
    const now = STAGES.indexOf(job.step);
    const reached = doc.draft?.banner ? Math.max(now, 2) : now;  // 상세 페이지만 만들 때는 앞 두 단계가 끝난 상태
    list.replaceChildren(...(doc.design_only ? [] : STAGES.map((name, number) => {
     const done = number < reached;
     const item = el('li', done ? 'done' : number === now ? 'now' : '');
     item.append(el('strong', '', name), el('span', '', done ? '완료' : number === now ? '만드는 중' : '대기'));
     return item;
    })));
   };
   draw();
   clock(time, Date.parse(job.started) || Date.now());
   const watch = el('a', 'cx-open', '에이전트가 지금 하는 일 보기'); watch.href = '#/trace?campaign=' + doc.id;
   paint(2, title, note('몇 분 걸립니다. 다른 화면에 다녀와도 계속 만들어집니다.'), list, time, watch);
   const poll = async () => {
    if (!list.isConnected) return;
    try {
     job = await jobOf();
     if (!list.isConnected) return;
     if (job && ACTIVE.includes(job.status)) draw();
     else { await refresh(); return; }
    } catch {}
    setTimeout(poll, 5000);
   };
   setTimeout(poll, 5000);
  }

  function review() {
   const draft = doc.draft, seasonal = doc.design_only, approved = Boolean(doc.approved_at);
   const failed = job?.status === '실패' ? job.error : '';

   const frame = el('iframe', 'cx-frame');
   frame.title = '고객이 보게 될 기획전 페이지';
   const address = 'campaign-winter.html?id=' + doc.id;
   frame.src = address + '&embed=1&v=' + doc.version;
   const views = el('div', 'cx-views');
   const sizes = [['PC 화면', ''], ['모바일 화면', 'phone']].map(([label, name]) => {
    const node = button(label, () => {
     frame.classList.toggle('phone', name === 'phone');
     sizes.forEach(other => other.setAttribute('aria-pressed', String(other === node)));
    }, 'cx-view');
    node.setAttribute('aria-pressed', String(!name));
    return node;
   });
   const open = el('a', 'cx-open', '새 창에서 보기'); open.href = address; open.target = '_blank'; open.rel = 'noopener';
   views.append(...sizes, open);
   const preview = el('section', 'cx-preview'); preview.append(views, frame);

   const side = el('aside', 'cx-side');
   const status = el('p', 'cx-working'); status.setAttribute('role', 'status'); status.hidden = true;

   // 몇 분 걸리는 요청: 끝날 때까지 버튼을 막고 지난 시간을 보여 준다
   async function run(action, extras = {}, label = '처리하는 중입니다.') {
    if (busy) return;
    busy = true;
    const controls = [...side.querySelectorAll('button')].filter(node => !node.disabled);
    controls.forEach(node => { node.disabled = true; });
    const time = el('span');
    status.className = 'cx-working'; status.hidden = false;
    status.replaceChildren(el('strong', '', label), time);
    clock(time, Date.now());
    status.scrollIntoView({block: 'nearest'});
    try { await MONO.campaignAction(detail, index, action, doc.version, extras); await refresh(); }
    catch (error) {
     status.className = 'cx-error'; status.replaceChildren(error.message);
     controls.forEach(node => { node.disabled = false; });
     MONO.toast(error.message);
    } finally { busy = false; }
   }

   const checks = [];
   const check = (state, name, text) => checks.push({state, name, text});
   check('ok', '상품', draft.products.length + '개');
   const banner = draft.banner_review;
   if (!draft.banner) check('todo', '배너', '아직 없습니다');
   else if (banner && !banner.passed) check(draft.checks ? 'ok' : 'warn', '배너', (draft.checks ? '확인함 · ' : '') + banner.problems.map(plain).join(', '));
   else check('ok', '배너', '준비됨');
   const written = draft.page_review;
   if (failed) check('warn', '상세 페이지', '제작 실패 · ' + failed);
   else if (!draft.sections?.length) check('todo', '상세 페이지', '아직 없습니다');
   else if (written && !written.passed) check('warn', '상세 페이지', written.problems.map(plain).join(', '));
   else check('ok', '상세 페이지', '섹션 ' + draft.sections.length + '개');
   const list = el('ul', 'cx-checks');
   list.append(...checks.map(row => {
    const item = el('li', row.state);
    item.append(el('strong', '', row.name), el('span', '', row.text));
    return item;
   }));

   const workbench = tab => go('campaign-workspace', detail.id, {proposal: index, tab});
   const buildPage = () => queue({action: 'build_page', id: doc.id});
   let heading, main = null, hint = '';
   if (approved) {
    heading = '승인 완료';
    hint = doc.approved_at.slice(0, 16).replace('T', ' ') + '에 버전 ' + doc.version + '을 최종본으로 저장했습니다.';
    main = button('기획전 목록으로', () => go('studio'), 'btn dark cx-main');
   } else if (seasonal) {
    heading = '시즌 기획전 시안';
    hint = '판매 조건이 없는 시안이라 승인 단계가 없습니다.';
   } else if (!draft.banner) {
    heading = '배너가 필요합니다';
    main = button('작업대에서 만들기', () => workbench('banner'), 'btn dark cx-main');
   } else if (!draft.sections?.length) {
    heading = '상세 페이지를 만들어 주세요';
    hint = '상품 섹션과 스타일링 코디(연결 상품·전신 사진)를 만듭니다. 몇 분 걸립니다.';
    main = button(failed ? '상세 페이지 다시 만들기' : '상세 페이지 만들기', buildPage, 'btn dark cx-main');
   } else if (!draft.checks) {
    heading = '배너를 확인해 주세요';
    hint = '미리보기의 배너를 보고 괜찮으면 진행하세요. 아니면 "고치기"에서 다시 만들 수 있습니다.';
    main = button('확인했고 이대로 진행', () => {
     if (window.confirm('자동 검수 지적이 있습니다.\n' + (banner?.problems || []).map(plain).join('\n') + '\n\n확인했고 이대로 진행할까요?')) run('confirm');
    }, 'btn dark cx-main');
   } else if (doc.demo) {
    heading = '연습용 기획전';
    hint = '연습용 조건이라 승인할 수 없습니다.';
   } else {
    heading = '승인할 수 있습니다';
    hint = '현재 저장된 버전 ' + doc.version + '을 최종본으로 보관합니다. 승인 후에는 고칠 수 없습니다.';
    main = button('최종 승인', () => {
     if (window.confirm('저장된 버전 ' + doc.version + ' · 상품 ' + draft.products.length + '개를 최종 승인할까요?\n승인 후에는 고칠 수 없습니다.')) run('approve', {}, '최종본을 저장하는 중입니다.');
    }, 'btn dark cx-main');
   }
   side.append(el('h2', '', heading), ...(hint ? [note(hint)] : []), list, ...(main ? [main] : []), status);

   if (!approved) {
    const edits = el('div', 'cx-edits');
    const link = (label, text, action) => {
     const node = button('', action, 'cx-edit');
     node.append(el('strong', '', label), el('span', '', text));
     edits.append(node);
    };
    // 누르면 그 자리에서 펼쳐지는 입력
    const panel = (label, text, ...nodes) => {
     const node = el('details', 'cx-edit');
     const summary = el('summary'); summary.append(el('strong', '', label), el('span', '', text));
     const form = el('div', 'cx-panel'); form.append(...nodes);
     node.append(summary, form);
     edits.append(node);
    };
    const area = (placeholder, max = 500) => {
     const node = el('textarea'); node.maxLength = max; node.placeholder = placeholder; node.setAttribute('aria-label', placeholder); return node;
    };
    const need = (node, action) => () => {
     if (node.value.trim()) action(node.value.trim()); else { MONO.toast('바꿀 내용을 적어 주세요.'); node.focus(); }
    };
    link('상품 바꾸기', '넣고 빼기, 순서, 가격', () => workbench('products'));
    if (draft.sections?.length) link('상세 페이지 고치기', '섹션 제목·설명·배치', () => workbench('page'));
    link('배너 글자 고치기', '문구, 위치, 색', () => workbench('banner'));
    const shots = (draft.products || []).filter(row => row.image_url && row.platform && row.product_id);
    if (!seasonal && draft.banner && shots.length) {
     const product = el('select'); product.setAttribute('aria-label', '배너에 쓸 상품');
     for (const row of shots) { const o = el('option', '', row.title); o.value = row.platform + ':' + row.product_id; product.append(o); }
     if (banner?.product_id) product.value = banner.product_id;
     const shoot = shootFields(draft.shoot);
     panel('배너 사진 다시 만들기', '상품·배경·자세를 정해 새로 촬영', product, shoot.node,
      button('새 배너 만들기', () => run('studio_banner', {product_id: product.value, shoot: shoot.value()},
       '배너를 만드는 중입니다. 몇 분 걸립니다.')));
    }
    if (!seasonal && draft.banner_source) {
     const tone = area('원하는 말투나 강조점 (비워도 됩니다)', 300);
     const options = (draft.studio_copy_candidates || []).map((row, number) => button(row.title + ' · ' + row.dek,
      () => run('studio_copy_select', {candidate: number}, '문구를 바꾸는 중입니다.'), 'cx-copy'));
     panel('배너 문구 새로 받기', '후보 5개 중 고르기', tone,
      button('문구 제안받기', () => run('studio_copy', {copy_direction: tone.value}, '문구를 만드는 중입니다.')), ...options);
     if (options.length) edits.lastChild.open = true;
    }
    if (!seasonal && draft.sections?.length) {
     const cuts = el('div', 'cx-cuts');
     const kinds = ['mood', 'detail', 'still', 'motion'];
     const targets = draft.sections.map((section, section_index) => ({section, section_index}))
      .filter(({section}) => section.image || (section.products || []).some(row => row.image_url && row.platform && row.product_id))
      .slice(0, 4);
     targets.forEach(({section, section_index}, number) => {
      const row = el('details', 'cx-cut');
      const summary = el('summary');
      const preview = el('span', 'cx-cut-preview');
      if (section.image) {
       const image = el('img'); image.alt = '현재 중간 배너 ' + (number + 1);
       image.src = 'data:image/' + (section.image.startsWith('iVBOR') ? 'png' : 'jpeg') + ';base64,' + section.image;
       preview.append(image);
      }
      const caption = el('span', 'cx-cut-caption');
      caption.append(el('strong', '', '중간 배너 ' + (number + 1)), el('small', '', '프롬프트 수정'), el('span', '', section.title));
      summary.append(preview, caption); row.append(summary);
      const form = el('div', 'cx-panel');
      const advice = (doc.cut_suggestions || []).find(item => item.section_index === section_index);
      const presets = advice?.options || [];
      const kind = Math.max(0, section.image_cut ? kinds.indexOf(section.image_cut) : number);
      const initial = presets[[2, 0, 4, 5][kind]];
      const prompt = area('예: 비 온 뒤 골목 배경, 차분한 빛과 자연스러운 자세');
      prompt.value = section.image_direction || initial?.prompt || '';
      const count = el('select'); count.setAttribute('aria-label', '중간 배너 ' + (number + 1) + ' 사진 수');
      for (const [value, label] of [[1, '1장 · 한 장으로 채우기'], [2, '2장 · 좌우로 나란히']]) {
       const option = el('option', '', label); option.value = value; count.append(option);
      }
      count.value = section.image_frames || (/(?:두|2)\s*장|\btwo\s+(?:photos|images|pictures)\b/i.test(prompt.value) ? 2 :
       /(?:한|1)\s*장/i.test(prompt.value) ? 1 : (initial?.frame_count || 1));
      const suggestions = el('select'); suggestions.setAttribute('aria-label', '중간 배너 ' + (number + 1) + ' 추천 프롬프트');
      const placeholder = el('option', '', '추천 구도 고르기'); placeholder.value = ''; suggestions.append(placeholder);
      presets.forEach(({label}, index) => { const option = el('option', '', label); option.value = index; suggestions.append(option); });
      suggestions.disabled = !presets.length;
      suggestions.onchange = () => {
       if (suggestions.value === '') return;
       const preset = presets[Number(suggestions.value)]; count.value = preset.frame_count; prompt.value = preset.prompt; prompt.focus();
      };
      form.append(...(advice ? [note('기준 상품: ' + advice.product.title),
       note(advice.facts.length ? '상품명·기록 기준: ' + advice.facts.join(' / ') : '확인된 특징이 적어 참조 사진의 형태를 유지하는 구도를 추천합니다.')] : []),
       field('상품 맞춤 추천 프롬프트', suggestions), field('사진 수', count),
       note('추천을 고르면 아래 글만 바뀝니다. 자유롭게 수정하세요. 사진 수는 선택값을 따릅니다.'),
       field('중간 배너 ' + (number + 1) + ' 프롬프트', prompt),
       button('중간 배너 ' + (number + 1) + ' 다시 만들기', need(prompt, direction => queue({
        action: 'build_cut', id: doc.id, version: doc.version, section_index, direction, frame_count: Number(count.value)}))));
      row.append(form); cuts.append(row);
     });
     if (targets.length) panel('중간 배너 다시 만들기', '이미지를 눌러 프롬프트 수정 후 해당 배너만 생성', cuts);
     panel('상세 페이지 전부 다시 만들기', '색별 섹션·글·스타일링을 새로 만들기',
      button('상세 페이지 다시 만들기', () => {
       if (window.confirm('고친 섹션 글과 지금 코디를 새로 만듭니다. 이전 버전은 기록에 남습니다. 계속할까요?')) buildPage();
      }));
     const shoot = shootFields(draft.shoot);
     panel('스타일링 코디 다시 만들기', '상품 DB에서 다시 골라 전신 사진 두 장', shoot.node,
      button('새 코디 만들기', () => queue({action: 'build_styling', id: doc.id, shoot: shoot.value()})));
    }
    if (!seasonal) {
     const request = area('예: 제목은 더 짧게, 배너는 차분한 겨울 거리 느낌');
     panel('AI에게 수정 요청', '말로 적으면 처음부터 다시 만듭니다', request,
      button('요청대로 다시 만들기', need(request, reason => run('assistant_revise', {reason}, '다시 만드는 중입니다. 몇 분 걸립니다.'))));
     if (!doc.demo && draft.checks && doc.rejections.length < 2) {
      const reason = area('반려 이유');
      panel('반려', '이유를 남기고 다시 만들기 (두 번까지)', reason,
       button('반려하고 다시 만들기', need(reason, text => run('reject', {reason: text}, '다시 만드는 중입니다. 몇 분 걸립니다.'))));
     }
    } else {
     for (const [action, label, text] of [['refresh_art', '배너·사진 다시 만들기', '사진만 새로 만듭니다'],
      ['refresh_styling', '스타일링 가이드 다시 쓰기', '가이드 글만 새로 씁니다'], ['regenerate', '상품 구성부터 다시 만들기', '전부 새로 만듭니다']]) {
      const request = area('바꿀 방향');
      panel(label, text, request, button('시작', need(request, reason => run(action, {reason}, '만드는 중입니다. 몇 분 걸립니다.'))));
     }
    }
    side.append(el('h3', '', '고치기'), edits);
   }

   const log = el('details', 'cx-log');
   log.append(el('summary', '', '제작 기록·파일'));
   for (const line of draft.studio_dialogue || []) {
    const row = el('p', '', line.text); row.prepend(el('b', '', line.speaker + ' ')); log.append(row);
   }
   for (const step of draft.trace || []) log.append(el('p', 'cx-trace', step.stage + (step.model ? ' · ' + step.model : '')));
   if (draft.banner) {
    const file = el('a', 'cx-open', '배너 PNG 저장');
    file.href = 'data:image/png;base64,' + draft.banner; file.download = 'MONO-' + doc.id + '-v' + doc.version + '.png';
    log.append(file);
   }
   const record = el('a', 'cx-open', '실행 추적에서 보기'); record.href = '#/trace?campaign=' + doc.id;
   log.append(record);
   side.append(log);

   const layout = el('div', 'cx-review'); layout.append(preview, side);
   paint(approved ? 4 : 3, layout);
  }

  try { await refresh(); }
  catch (error) { paint(1, el('p', 'cx-error', error.message), button('상품 다시 고르기', () => go('studio', 'new'), 'btn dark cx-main')); }
 };
})();
