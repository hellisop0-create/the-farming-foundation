
// Shared site JS
document.addEventListener('DOMContentLoaded',()=>{
  const toggle = document.querySelector('.navbar-toggle');
  if(toggle){
    toggle.addEventListener('click',()=>{
      document.querySelector('.navbar-menu').classList.toggle('show');
    });
  }
  // Activate current page
  const path = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.navbar-menu a').forEach(a=>{
    if(a.getAttribute('href')===path) a.classList.add('active');
  });
  // WhatsApp floating
  const wa = document.querySelector('.float-whatsapp');
  if(wa){
    wa.addEventListener('click',()=>{
      window.open('https://wa.me/923453675089','_blank');
    });
  }
});
