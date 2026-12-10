/* 遊戲書房：加到手機主畫面後的小工具（只在大廳用）
   1. 主畫面打開時沒有瀏覽器的下拉重新整理 → 自己做一個
   2. 網站有更新時，回到 App 就自動載入新版 */
(function(){
  var standalone = window.navigator.standalone === true ||
    (window.matchMedia && matchMedia('(display-mode: standalone)').matches);

  /* ---- 有新版就自動重新載入 ---- */
  function sig(t){ var h = 0; for(var i = 0; i < t.length; i++){ h = (h * 31 + t.charCodeAt(i)) | 0; } return h; }
  var base = null;
  function check(){
    return fetch(location.pathname, { cache: 'no-store' }).then(function(r){ return r.ok ? r.text() : null; })
      .then(function(t){ if(t == null) return; var s = sig(t);
        if(base === null){ base = s; return; }
        if(s !== base && !busy()) location.reload();
      }).catch(function(){});
  }
  /* 正在輸入代碼／名字、或開著上鎖密碼框時先不要重新載入 */
  function busy(){ var a = document.activeElement; return !!(a && a.tagName === 'INPUT'); }
  check();
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) check(); });

  if(!standalone) return;

  /* ---- 下拉重新整理 ---- */
  var css = document.createElement('style');
  css.textContent = '.ptr{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) - 46px);z-index:50;width:40px;height:40px;margin-left:-20px;border-radius:50%;'
    + 'background:#fff;box-shadow:0 6px 16px -6px rgba(43,42,74,.45);display:grid;place-items:center;transition:opacity .2s;opacity:0;pointer-events:none}'
    + '.ptr svg{width:22px;height:22px;fill:none;stroke:#6C5CE7;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}'
    + '.ptr.spin svg{animation:ptrspin .8s linear infinite}@keyframes ptrspin{to{transform:rotate(360deg)}}';
  document.head.appendChild(css);
  var el = document.createElement('div'); el.className = 'ptr'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5"/></svg>';
  document.body.appendChild(el);
  var y0 = null, dy = 0, MAX = 120, GO = 80;
  function modalOpen(){ return Array.prototype.some.call(document.querySelectorAll('.gate'), function(g){ return !g.hidden; }); }
  document.addEventListener('touchstart', function(e){
    if(window.scrollY > 0 || e.touches.length !== 1 || modalOpen()){ y0 = null; return; }
    y0 = e.touches[0].clientY; dy = 0; el.style.transition = 'none';
  }, { passive: true });
  document.addEventListener('touchmove', function(e){
    if(y0 === null) return;
    dy = Math.min(MAX, Math.max(0, e.touches[0].clientY - y0) * .55);
    el.style.opacity = dy > 8 ? Math.min(1, dy / GO) : 0;
    el.style.transform = 'translateY(' + (dy + 10) + 'px) rotate(' + (dy * 3) + 'deg)';
  }, { passive: true });
  document.addEventListener('touchend', function(){
    if(y0 === null) return; y0 = null;
    el.style.transition = 'transform .2s, opacity .2s';
    if(dy >= GO){ el.classList.add('spin'); el.style.transform = 'translateY(' + (GO * .8) + 'px)'; setTimeout(function(){ location.reload(); }, 250); }
    else { el.style.opacity = 0; el.style.transform = ''; }
  });
})();
