/* A guided tour of saved dashboard screenshots, explicitly not a live video. */
(()=>{
const frame=document.querySelector('.frame[data-origin="17"]');
const image=frame.querySelector('#tour-image'),caption=frame.querySelector('#tour-caption');
const screens=[['scr_home.jpg','홈','순위 상승 상품과 조사 자료를 확인합니다.'],['scr_magazine.jpg','트렌드 매거진','생성된 트렌드와 근거를 검토합니다.'],['scr_new.jpg','상품 선택','제작에 사용할 상품을 확인합니다. 목록은 화면 점검용 고정값입니다.'],['scr_trace.jpg','실행 추적','제작 단계와 검수 지적을 확인합니다.'],['scr_review.jpg','확인·승인','결과 미리보기와 지적 사항을 검토합니다.']];
const buttons=[...frame.querySelectorAll('[data-screen]')],play=frame.querySelector('#tour-play');
let current=0,timer=null;
function show(i){current=(i+screens.length)%screens.length;const [src,name,text]=screens[current];image.src='assets/'+src;image.alt=name+' 대시보드 화면';caption.textContent=text;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===current)))}
function stop(){clearInterval(timer);timer=null;play.textContent='화면 자동 넘김 ▶';play.setAttribute('aria-pressed','false')}
buttons.forEach(b=>b.addEventListener('click',()=>{stop();show(Number(b.dataset.screen))}));
play.addEventListener('click',()=>{if(timer){stop();return}play.textContent='자동 넘김 정지 ■';play.setAttribute('aria-pressed','true');timer=setInterval(()=>{if(!frame.closest('.slide').classList.contains('on')){stop();return}show(current+1)},7000)});
const observer=new MutationObserver(()=>{if(!frame.closest('.slide').classList.contains('on'))stop()});observer.observe(frame.closest('.slide'),{attributes:true,attributeFilter:['class']});
show(0);
})();
