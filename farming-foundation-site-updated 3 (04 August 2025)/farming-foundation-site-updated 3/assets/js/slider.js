
// Simple auto-rotating slider
export function initBannerSlider(){
  const track=document.querySelector('.banner-track');
  if(!track) return;
  const slides=Array.from(track.children);
  const dotsC=document.querySelector('.banner-dots');
  let idx=0;
  function go(i){
    idx=i%slides.length;
    track.style.transform=`translateX(-${idx*100}%)`;
    dotsC.querySelectorAll('button').forEach((b,n)=>b.classList.toggle('active',n===idx));
  }
  slides.forEach((s,i)=>{
    const b=document.createElement('button');if(i===0)b.classList.add('active');
    b.addEventListener('click',()=>go(i));dotsC.appendChild(b);
  });
  setInterval(()=>go(idx+1),10000);
}
document.addEventListener('DOMContentLoaded',initBannerSlider);
