// 공개 체험판: 서버 요청을 저장해 둔 자료 파일로 대신 답한다. 보드만 방문자 브라우저에 저장하고, 나머지 실행·저장은 막는다.
(() => {
 const root = new URL('.', document.currentScript.src);
 const real = window.fetch.bind(window);
 const OFF = '공개 체험판에서는 실행·저장이 꺼져 있어요. 저장된 결과만 볼 수 있어요.';
 const NONE = '공개 체험판에는 표본 자료만 담았어요.';
 let manifest = null;

 const reply = (obj, status = 200) => new Response(JSON.stringify(obj), {status, headers: {'Content-Type': 'application/json'}});
 const index = () => manifest || (manifest = real(new URL('data/manifest.json', root)).then(r => r.json()));
 async function stored(key) {
  const entry = (await index()).keys[key];
  if (!entry) return null;
  const text = await (await real(new URL('data/api/' + entry[0], root))).text();
  return {obj: JSON.parse(text.replaceAll('@img/', new URL('data/img/', root).href)), status: entry[1]};
 }
 const page = (rows, params, limit) => {
  const offset = Math.max(0, Number(params.get('offset')) || 0);
  const size = Number(params.get('limit')) || limit;
  return {offset, rows: rows.slice(offset, offset + size)};
 };

 async function references(params) {
  const data = (await stored('sample:references')).obj;
  const platform = params.get('platform') || '', words = (params.get('q') || '').toLowerCase().split(/\s+/).map(w => w.replace(/^#+/, '')).filter(Boolean);
  let items = data.items;
  if (platform) items = items.filter(i => i.platform === platform);
  if (words.length) items = items.filter(i => { const text = (i.title + ' ' + i.account + ' ' + (i.tags || []).join(' ')).toLowerCase(); return words.every(w => text.includes(w)); });
  const cut = page(items, params, 60);
  // 첫 화면의 요약 요청(limit=12)은 전체 수집 건수를, 목록 화면은 담아 둔 표본 수를 알려준다
  const total = !platform && !words.length && params.get('limit') === '12' ? data.total : items.length;
  return reply({total, offset: cut.offset, items: cut.rows, platforms: data.platforms, chips: data.chips});
 }

 const FIELDS = ['item', 'subtype', 'color', 'fit', 'length', 'pattern', 'texture'];
 async function features(params) {
  const family = params.get('family') === 'shop' ? 'shop' : 'sns';
  const data = (await stored('sample:features-' + family)).obj;
  const platform = params.get('platform'), state = params.get('state'), word = (params.get('q') || '').toLowerCase();
  const keep = (group, entry) => (!platform || group.platform === platform)
   && (state !== 'done' || entry.extracted) && (state !== 'todo' || !entry.extracted)
   && (!word || JSON.stringify([entry.item, entry.detail, entry.subtype]).toLowerCase().includes(word));
  const scoped = data.rows.map(g => ({...g, items: g.items.filter(e => keep(g, e))})).filter(g => g.items.length);
  const all = scoped.flatMap(g => g.items);
  const facets = {};
  for (const name of FIELDS) {
   const count = new Map();
   for (const entry of all) for (const value of entry.tags[name] || []) count.set(value, (count.get(value) || 0) + 1);
   facets[name] = [...count].sort((a, b) => b[1] - a[1]).slice(0, 80).map(([value, n]) => ({value, count: n}));
  }
  const wants = FIELDS.map(name => [name, (params.get(name) || '').split(',').filter(Boolean)]).filter(([, v]) => v.length);
  let groups = scoped.map(g => ({...g, items: g.items.filter(e => wants.every(([name, values]) => values.some(v => (e.tags[name] || []).includes(v))))})).filter(g => g.items.length);
  const sort = params.get('sort');
  if (['item', 'subtype', 'color', 'platform'].includes(sort)) {
   const first = g => sort === 'platform' ? g.platform : (g.items[0].tags[sort] || [''])[0];
   groups = [...groups].sort((a, b) => (!first(a)) - (!first(b)) || String(first(a)).localeCompare(String(first(b)), 'ko'));
  }
  const cut = page(groups, params, 30);
  return reply({total: groups.length, item_total: groups.reduce((t, g) => t + g.items.length, 0), offset: cut.offset, rows: cut.rows,
   scope_total: all.length, scope_done: all.filter(e => e.extracted).length, facets, sorts: data.sorts});
 }

 async function failures(params) {
  const data = (await stored('sample:failures')).obj;
  const kind = params.get('kind'), platform = params.get('platform');
  const rows = data.rows.filter(r => (kind ? r.kind === kind : r.kind !== 'excluded') && (!platform || r.platform === platform));
  const cut = page(rows, params, 30);
  return reply({kinds: data.kinds, platforms: data.platforms, total: rows.length, offset: cut.offset, rows: cut.rows});
 }

 async function dataset(params) {
  const found = await stored('sample:set-' + params.get('set'));
  if (!found) return reply({error: NONE}, 404);
  const data = found.obj, word = (params.get('q') || '').toLowerCase(), platform = params.get('platform'), status = params.get('status');
  const rows = data.rows.filter(r => (!word || JSON.stringify(r).toLowerCase().includes(word))
   && (!platform || r.row?.platform === platform) && (!status || r.row?.status === status));
  const cut = page(rows, params, 30);
  return reply({...data, total: rows.length, offset: cut.offset, rows: cut.rows});
 }

 async function products(params) {
  const data = (await stored('sample:products')).obj;
  const word = (params.get('q') || '').trim().toLowerCase(), platform = params.get('platform');
  const kinds = (params.get('kind') || '').split('|').filter(Boolean);
  const rows = data.products.filter(p => (!platform || p.platform === platform)
   && (!word || (p.title + ' ' + p.brand).toLowerCase().includes(word)) && (!kinds.length || kinds.some(k => p.title.includes(k))));
  return reply({products: rows.slice(0, 120)});
 }

 const BOARD_KEY = 'mono-public-boards';
 let memory = null;
 function readBoards() {
  try { const saved = JSON.parse(localStorage.getItem(BOARD_KEY)); if (saved?.boards) return saved; } catch {}
  return memory || {boards: [{id: 'inbox', name: '기본 보드', items: []}]};
 }
 function boards(body) {
  const data = readBoards();
  if (!body) return reply(data);
  const find = id => data.boards.find(b => b.id === id);
  if (body.action === 'create') {
   const name = String(body.name || '').trim().slice(0, 40);
   if (!name) return reply({error: '보드 이름을 적어 주세요'}, 400);
   data.boards.push({id: Math.random().toString(16).slice(2, 10), name, items: []});
  } else if (body.action === 'rename') {
   const board = find(body.board);
   if (!board) return reply({error: '보드를 찾지 못했어요'}, 400);
   board.name = String(body.name || '').trim().slice(0, 40) || board.name;
  } else if (body.action === 'delete') {
   if (body.board === 'inbox') return reply({error: '기본 보드는 지울 수 없어요'}, 400);
   data.boards = data.boards.filter(b => b.id !== body.board);
  } else if (body.action === 'add') {
   const board = find(body.board || 'inbox'), item = body.item || {};
   if (!board || !item.key) return reply({error: '저장할 항목을 확인해 주세요'}, 400);
   if (!board.items.some(i => i.key === item.key)) {
    const kept = Object.fromEntries(['key', 'platform', 'image', 'title', 'account', 'date', 'url', 'meta'].map(k => [k, String(item[k] ?? '').slice(0, 300)]));
    board.items.unshift({...kept, saved_at: new Date().toISOString().slice(0, 16), memo: ''});
   }
  } else if (body.action === 'remove') {
   const board = find(body.board);
   if (board) board.items = board.items.filter(i => i.key !== body.key);
  } else if (body.action === 'memo') {
   for (const item of find(body.board)?.items || []) if (item.key === body.key) item.memo = String(body.memo || '').slice(0, 500);
  } else return reply({error: '알 수 없는 동작이에요'}, 400);
  memory = data;
  try { localStorage.setItem(BOARD_KEY, JSON.stringify(data)); } catch {}
  return reply(data);
 }

 async function answer(url, init) {
  const path = url.pathname, params = url.searchParams;
  const body = init.body ? JSON.parse(init.body) : null;
  if (path === '/api/boards') return boards(body);
  if (init.method === 'POST') {
   if (path === '/api/campaign-draft' && body?.action === 'read') {
    const found = await stored(`draft:${body.report_id}:${body.proposal}`);
    return found ? reply(found.obj, found.status) : reply({error: NONE}, 404);
   }
   return reply({error: OFF}, 403);
  }
  if (path === '/api/job-completions') return reply({at: Date.now() / 1000, events: []});
  if (path === '/api/references') return references(params);
  if (path === '/api/campaign/products') return products(params);
  if (path === '/api/raw-data') {
   if (params.get('view') === 'features') return features(params);
   if (params.get('view') === 'failures') return failures(params);
   if (params.get('set')) return dataset(params);
  }
  const pairs = [...params].filter(([, v]) => v !== '').sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const key = path + (pairs.length ? '?' + pairs.map(([k, v]) => k + '=' + v).join('&') : '');
  const found = await stored(key);
  return found ? reply(found.obj, found.status) : reply({error: NONE}, 404);
 }

 window.fetch = (input, init = {}) => {
  const raw = typeof input === 'string' ? input : input.url;
  if (!raw.startsWith('/') || raw.startsWith('//')) return real(input, init);
  const url = new URL(raw, 'http://local');
  if (/^\/(api|collect\/api)\//.test(url.pathname)) return answer(url, init);
  return real(new URL(raw.slice(1), root), init);
 };
})();
