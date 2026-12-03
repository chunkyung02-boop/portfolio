// Keep the existing GitHub Pages URL; use the actual live UI when reachable.
(async () => {
 let frame,config,started=false,checking=false;
 function updateAnalyticsScreen(){
  const screen=location.hash.match(/^#\/([a-z0-9_-]+)(?:[/?]|$)/i)?.[1]||'home';
  document.body.dataset.analyticsScreen=screen;
  window.siteAnalytics?.screen(screen);
 }
 updateAnalyticsScreen();
 async function getConfig() {
  const result=await fetch('live.json?t='+Date.now(),{cache:'no-store'});
  if(!result.ok)throw Error('config');
  const value=await result.json();
  if(!/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(value.origin) && !(location.hostname==='127.0.0.1'&&value.origin==='http://127.0.0.1:8782'))throw Error('origin');
  return value;
 }
 function fallback(){
  if(frame){frame.remove();frame=null;}
  if(!started&&window.MONO){started=true;MONO.start();const script=document.createElement('script');script.src='public.js';document.body.append(script);}
  document.querySelectorAll('.app,.pub-links').forEach(n=>n.style.visibility='');
 }
 async function connect(){
  if(checking)return;checking=true;
  try{
   const next=await getConfig();
   const response=await fetch(next.origin+'/public/health',{cache:'no-store',signal:AbortSignal.timeout(5000)});
   if(!response.ok||!(await response.json()).live)throw Error('offline');
   if(!frame||config?.origin!==next.origin){
    frame?.remove();config=next;
    frame=document.createElement('iframe');frame.title='MONO 실시간 공개 대시보드';frame.id='mono-live-frame';
    frame.style='position:fixed;inset:0;width:100%;height:100%;border:0;background:white;z-index:1000';
    const target=/campaign-winter\.html$/.test(location.pathname)?'campaign-winter.html'+location.search+location.hash:(location.hash||'#/home');
    frame.src=config.origin+'/'+target;
    document.body.append(frame);
    const waiting=frame;setTimeout(()=>{if(frame===waiting&&frame.dataset.ready!=='true')fallback();},30000);
    document.querySelectorAll('.app,.pub-links').forEach(n=>n.style.visibility='hidden');
   }
  }catch{fallback();}finally{checking=false;setTimeout(connect,15000);}
 }
 addEventListener('message',event=>{
  if(event.source!==frame?.contentWindow||event.origin!==config?.origin)return;
  if(event.data?.type==='mono-live-ready')frame.dataset.ready='true';
  if(event.data?.type==='mono-live-route'&&typeof event.data.hash==='string'&&event.data.hash.startsWith('#/')){
   history.replaceState(null,'',event.data.hash);
   updateAnalyticsScreen();
  }
  if(event.data?.type==='mono-live-analytics-click')window.siteAnalytics?.click?.(event.data.key);
 });
 await connect();
})();
