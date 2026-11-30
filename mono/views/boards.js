// 보드: 고른 사진·상품을 보드별로 모으고 메모를 남긴다(데이터/기록/보드.json)
(() => {
 const { el, api, sideItem, refCard, go, n, toast } = MONO;

 MONO.register('boards', {
  label: '보드', icon: 'boards',
  async subnav(ctx) {
   const data = await api('/api/boards');
   const current = ctx.sub || data.boards[0].id;
   return [...data.boards.map(b => ({ label: b.name, count: n(b.items.length), active: b.id === current, onClick: () => go('boards', b.id) })),
    { label: '+ 새 보드', onClick: async () => { const name = prompt('새 보드 이름'); if (!name) return; try { const d = await api('/api/boards', { action: 'create', name }); go('boards', d.boards[d.boards.length - 1].id); } catch (err) { toast(err.message); } } }];
  },
  async render(box, ctx) {
   const data = await api('/api/boards');
   const board = data.boards.find(b => b.id === ctx.sub) || data.boards[0];
   try { localStorage.setItem('mono.board', board.id); } catch { }
   const head = el('div', 'head'); const t = el('div'); t.append(el('h1', '', board.name), el('p', '', `레퍼런스 ${n(board.items.length)}개 · 저장할 때 이 보드에 담겨요`));
   const acts = el('div'); acts.style.cssText = 'display:flex;gap:8px';
   const rename = el('button', 'btn', '이름 바꾸기'); rename.onclick = async () => { const name = prompt('보드 이름', board.name); if (name) { await api('/api/boards', { action: 'rename', board: board.id, name }); MONO.rerender(); } };
   acts.append(rename);
   if (board.id !== 'inbox') { const del = el('button', 'btn', '보드 지우기'); del.onclick = async () => { if (confirm(`'${board.name}' 보드를 지울까요? 원본 자료는 그대로예요.`)) { await api('/api/boards', { action: 'delete', board: board.id }); go('boards'); } }; acts.append(del); }
   head.append(t, acts); box.append(head);
   if (!board.items.length) return box.append(el('div', 'empty', '아직 저장한 레퍼런스가 없어요.\n레퍼런스 탐색이나 쇼핑몰 랭킹에서 "보드에 저장"을 눌러 보세요.'));
   const grid = el('div', 'grid');
   board.items.forEach(it => {
    const card = refCard(it, { remove: async () => { await api('/api/boards', { action: 'remove', board: board.id, key: it.key }); card.remove(); toast('보드에서 뺐어요'); } });
    const memo = el('textarea', 'memo'); memo.placeholder = '메모'; memo.value = it.memo || ''; memo.rows = 2;
    memo.onchange = () => api('/api/boards', { action: 'memo', board: board.id, key: it.key, memo: memo.value }).then(() => toast('메모를 저장했어요'));
    card.querySelector('.body').append(memo); grid.append(card);
   });
   box.append(grid);
  },
 });
})();
