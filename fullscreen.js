// Toggle the whole document so the map, garage and both HUDs stay visible.
(function(){
 'use strict';
 const page=document.documentElement;
 const buttons=document.querySelectorAll('[data-fullscreen]');
 const notice=document.getElementById('displayNotice');
 const pause=document.getElementById('pause');
 let pending=false,noticeTimer,hideTimer;
 const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 function help(){
  notice.hidden=false;
  notice.textContent='Fullscreen unavailable here. Try F11 in Chrome on your computer.';
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.hidden=true,4000);
 }
 function wake(){
  document.body.classList.remove('idleCursor');
  clearTimeout(hideTimer);
  if(active())hideTimer=setTimeout(()=>document.body.classList.add('idleCursor'),2100);
 }
 function update(){
  const full=active();
  const label=full?'Exit fullscreen':'Enter fullscreen';
  for(const button of buttons){
   button.title=label+' (Alt + Enter)';
   button.setAttribute('aria-label',label);
   button.setAttribute('aria-keyshortcuts','Alt+Enter');
   button.querySelector('use')?.setAttribute('href',full?'#i-restore':'#i-full');
   const caption=button.querySelector('span');
   if(caption)caption.textContent=label;
  }
  // Browsers reserve Escape to leave fullscreen. Keep game controls usable.
  for(const el of document.querySelectorAll('kbd')){
   if(el.textContent==='ESC'||el.dataset.pauseKey){
    el.dataset.pauseKey='true';el.textContent=full?'P':'ESC';
   }
  }
  pause.title=full?'Pause (P)':'Pause (Esc)';
  notice.hidden=true;
  wake();
 }
 async function toggle(){
  if(pending)return;
  pending=true;
  try{
   if(active()){
    if(document.exitFullscreen)await document.exitFullscreen();
    else await document.webkitExitFullscreen();
   }else if(page.requestFullscreen){
    await page.requestFullscreen({navigationUI:'hide'});
   }else if(page.webkitRequestFullscreen){
    await page.webkitRequestFullscreen();
   }else help();
  }catch{help()}
  finally{pending=false}
 }
 for(const button of buttons)button.addEventListener('click',()=>{
  button.blur();toggle();
 });
 addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey)return;
  if(event.altKey&&(event.code==='Enter'||event.code==='NumpadEnter')){
   event.preventDefault();
   if(!event.repeat)toggle();
  }else if(event.code==='Escape'&&active()){
   // Leave the default browser action intact and do not close a game menu.
   event.stopImmediatePropagation();
  }
 },true);
 document.addEventListener('fullscreenchange',update);
 document.addEventListener('webkitfullscreenchange',update);
 addEventListener('pointermove',wake,{passive:true});
 addEventListener('pointerdown',wake,{passive:true});
 update();
})();
