/* ============ TSX Landing — interactions ============ */
(function(){
  const html = document.documentElement;
  html.classList.add('js');

  // ---- Language toggle (persisted) ----
  const saved = localStorage.getItem('tsx_lang');
  if(saved){ setLang(saved); }
  function setLang(l){
    html.setAttribute('lang', l);
    html.setAttribute('data-lang', l);
    document.querySelectorAll('[data-setlang]').forEach(b=>{
      b.classList.toggle('active', b.dataset.setlang===l);
    });
    localStorage.setItem('tsx_lang', l);
  }
  document.querySelectorAll('[data-setlang]').forEach(b=>{
    b.addEventListener('click', ()=>setLang(b.dataset.setlang));
  });

  // ---- Header shadow on scroll ----
  const header = document.querySelector('.site-header');
  const onScroll = ()=> header.classList.toggle('scrolled', window.scrollY>8);
  onScroll(); window.addEventListener('scroll', onScroll, {passive:true});

  // ---- Scroll reveal (rAF-driven, reliable across iframes) ----
  function revealInView(){
    const vh = window.innerHeight || document.documentElement.clientHeight;
    document.querySelectorAll('.reveal:not(.in)').forEach(el=>{
      const r = el.getBoundingClientRect();
      if(r.top < vh - 60 && r.bottom > 0){ el.classList.add('in'); }
    });
  }
  let ticking=false;
  function onScrollReveal(){ if(ticking) return; ticking=true; requestAnimationFrame(()=>{ revealInView(); ticking=false; }); }
  window.addEventListener('scroll', onScrollReveal, {passive:true});
  window.addEventListener('resize', onScrollReveal, {passive:true});
  window.addEventListener('load', revealInView);
  revealInView();
  // safety net: never leave content hidden
  setTimeout(()=>document.querySelectorAll('.reveal:not(.in)').forEach(el=>{ if(el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); }), 300);
  const tagReveal = revealInView;

  // ---- Contact form ----
  const form = document.getElementById('demo-form');
  if(form){
    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      let ok = true;
      form.querySelectorAll('[required]').forEach(f=>{
        const field = f.closest('.field');
        const bad = !f.value.trim() || (f.type==='email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.value));
        field.classList.toggle('invalid', bad);
        if(bad) ok=false;
      });
      if(!ok){ form.querySelector('.invalid input,.invalid select,.invalid textarea')?.focus(); return; }
      form.style.display='none';
      document.getElementById('form-ok').classList.add('show');
    });
    form.querySelectorAll('input,select,textarea').forEach(f=>{
      f.addEventListener('input', ()=> f.closest('.field')?.classList.remove('invalid'));
    });
  }

  // expose for late-added nodes
  window.__tsxTagReveal = tagReveal;
})();
