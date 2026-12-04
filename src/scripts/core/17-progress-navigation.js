// ========================================
// ALTERNÂNCIA ENTRE PROGRESSO DIÁRIO E SEMANAL
// ========================================

(function setupProgressSwipe(){
  const carousel=document.getElementById('progressCarousel');
  const track=document.getElementById('progressTrack');
  const prev=document.getElementById('progressPrev'),next=document.getElementById('progressNext');
  if(!carousel || !track) return;

  let activeSlide=0;
  let startX=0;
  let startY=0;

  function showSlide(index){
    activeSlide=Math.max(0,Math.min(1,index));
    track.style.transform=`translateX(-${activeSlide*50}%)`;
    prev.disabled=activeSlide===0;next.disabled=activeSlide===1;
  }

  carousel.addEventListener('touchstart',event=>{
    if(!event.touches || !event.touches.length) return;
    startX=event.touches[0].clientX;
    startY=event.touches[0].clientY;
  },{passive:true});

  carousel.addEventListener('touchend',event=>{
    if(!event.changedTouches || !event.changedTouches.length) return;
    const dx=event.changedTouches[0].clientX-startX;
    const dy=event.changedTouches[0].clientY-startY;
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)) showSlide(activeSlide+(dx<0?1:-1));
  },{passive:true});

  carousel.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft') showSlide(activeSlide-1);
    if(event.key==='ArrowRight') showSlide(activeSlide+1);
  });
  prev.onclick=()=>showSlide(0);next.onclick=()=>showSlide(1);
  carousel.tabIndex=0;
  showSlide(0);
})();


