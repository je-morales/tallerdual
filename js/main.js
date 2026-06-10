/* Taller Dual — js/main.js */
(function () {
  // menú móvil
  var btn=document.querySelector('.nav-toggle'),menu=document.getElementById('menu');
  btn.addEventListener('click',function(){
    var open=menu.classList.toggle('open');
    btn.setAttribute('aria-expanded',open);
    btn.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');
  });
  menu.querySelectorAll('a').forEach(function(a){
    a.addEventListener('click',function(){menu.classList.remove('open');btn.setAttribute('aria-expanded','false');});
  });
  // reveals
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});
    },{threshold:.15});
    document.querySelectorAll('.reveal').forEach(function(el){io.observe(el)});
  }else{
    document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('in')});
  }
})();
