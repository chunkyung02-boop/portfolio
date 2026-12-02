(() => {const style=document.createElement('style');style.textContent='[data-public-generator]{display:none!important}';document.head.append(style);
 const hide=()=>{for(const b of document.querySelectorAll('button'))if(/^(?:매거진 생성|새 기획전 만들기|기획전 만들기|자동 제작 시작|제작 시작|다시 제작|전체 다시 만들기)$/.test(b.innerText.replace(/\s+/g,' ').trim()))b.dataset.publicGenerator='true';};
 new MutationObserver(hide).observe(document.body,{childList:true,subtree:true});hide();})();
// 공개 체험판 표시(위 오른쪽 링크)와 의견 요청 알림
(() => {
 const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdMM5AMmLo887z35du4X2_xp1FId2mJ-vAGFZ8-FmhJ4u62pA/viewform?usp=pp_url&entry.113500373=MONO+-+%ED%8C%A8%EC%85%98+MD+%EB%8C%80%EC%8B%9C%EB%B3%B4%EB%93%9C';
 const style = document.createElement('style');
 style.textContent = `
.pub-links{position:fixed;z-index:50;right:16px;top:10px;display:flex;align-items:center;gap:14px;padding:5px 10px;background:#fff;font-size:12px}
.pub-links span{color:#55554f}
.pub-links a{color:var(--ink,#141414);font-weight:600}
.fb-toast{position:fixed;z-index:200;left:50%;bottom:24px;transform:translateX(-50%);display:flex;align-items:center;gap:18px;width:max-content;max-width:calc(100% - 32px);padding:13px 18px;border-radius:11px;background:var(--ink,#141414);color:#fff;font-size:13px;line-height:1.5}
.fb-toast a{flex:none;color:#fff;font-weight:700;text-decoration:underline;text-underline-offset:3px}
@media(max-width:700px){.pub-links span{display:none}.fb-toast{bottom:84px;flex-direction:column;align-items:flex-start;gap:6px}}
@media print{.pub-links,.fb-toast{display:none}}`;
 document.head.append(style);

 const make = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; };
 const link = (text, href, blank) => { const a = make('a', text); a.href = href; if (blank) { a.target = '_blank'; a.rel = 'noopener'; } return a; };

 const nav = make('nav'); nav.className = 'pub-links'; nav.setAttribute('aria-label', '공개 체험 링크');
 const note = make('span', '공개 체험판');
 nav.append(note, link('포트폴리오', '../#index'), link('의견 남기기', FORM, true));
 document.body.append(nav);
 fetch(new URL('data/manifest.json', document.baseURI).href).then(r => r.json())
  .then(m => { note.textContent = '공개 체험판 · ' + m.built + ' 저장 자료'; }).catch(() => {});

 // 알림: 화면을 3번 옮기거나 40초를 쓰면 한 번 띄움. 저절로 사라지지 않고, 아무 곳이나 누르거나 폼 링크를 누르면 닫힘
 const SEEN = 'mono-feedback-toast';
 try { if (sessionStorage.getItem(SEEN)) return; } catch {}
 let moves = 0, shown = false;
 const count = () => { if (++moves >= 3) setTimeout(show, 800); };
 const timer = setTimeout(show, 40000);
 addEventListener('hashchange', count);

 function show() {
  if (shown) return;
  shown = true;
  clearTimeout(timer);
  removeEventListener('hashchange', count);
  const box = make('div'); box.className = 'fb-toast'; box.setAttribute('role', 'status');
  box.append(make('span', '써 보신 의견을 알려 주세요. 좋았던 점과 불편한 점이면 충분해요.'), link('의견 폼 작성', FORM, true));
  document.body.append(box);
  const key = event => { if (event.key === 'Escape') close(); };
  // 링크를 누른 경우에도 새 창이 열린 뒤에 지워지도록 한 박자 늦춤
  const click = () => setTimeout(close, 0);
  // 화면 안의 별도 틀(데이터 수집)을 누르면 클릭이 여기까지 오지 않아 포커스 이동으로 알아챔
  const blur = () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME') close(); }, 0);
  function close() {
   box.remove();
   removeEventListener('click', click, true); removeEventListener('keydown', key); removeEventListener('blur', blur);
   try { sessionStorage.setItem(SEEN, '1'); } catch {}
  }
  addEventListener('click', click, true); addEventListener('keydown', key); addEventListener('blur', blur);
 }
})();
