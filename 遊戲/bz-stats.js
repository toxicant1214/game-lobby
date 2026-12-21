/* 遊玩次數和全破紀錄（所有遊戲共用）
   bzLog(遊戲代號, 關卡, 分數, 是否過關)：每玩完一關呼叫一次
   bzAnswer(遊戲代號, 關卡或 null, 題目, 是否答對, 選的答案)：每答一題呼叫一次（老師查看的錯題）
   bzStats(遊戲代號)：排行榜用，回傳 { 遮過的名字: { plays: 次數, cleared: 是否全破 } }
   bzStatsNow[遊戲代號]：bzStats 讀完之後的同一份資料（給不能等待的程式用） */
(function(){
  var U = "https://wbxpqyrkgdaqvtsmijoe.supabase.co/rest/v1/rpc/";
  var K = "sb_publishable_04ZnsTSBxbREalRf2NWfeA_L1rzM9V4";
  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function rpc(fn, args){
    return fetch(U + fn, { method:"POST", headers:{ apikey:K, "Content-Type":"application/json" }, body: JSON.stringify(args) })
      .then(function(r){ return r.ok ? r.json() : null; });
  }
  var cache = {};
  window.bzStatsNow = {};
  /* 錯題紀錄：每答一題呼叫 bzAnswer(遊戲代號, 關卡, 題目文字, 是否答對, 孩子選的答案)
     先存在這裡，玩完一關（bzLog）或離開頁面時一次送出 */
  var ans = {};
  function txt(v, n){ if(v && typeof v === "object" && "textContent" in v) v = v.textContent; if(Array.isArray(v)) v = v.join("、"); return String(v == null ? "" : v).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, n); }
  /* world 給 null：先放著，等這一關玩完（bzLog）就算在那一關；沒玩完就離開算 "x" */
  function flush(game, world, keepalive, keepPending){
    Object.keys(ans).forEach(function(key){
      var p = key.split("|"), items = ans[key];
      if(game && p[0] !== game) return;
      if(keepPending && p[1] === "?") return;
      if(p[1] === "?") p[1] = world != null ? String(world).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 20) || "x" : "x";
      delete ans[key];
      var code = get("bz_code");
      if(!code || !items.length) return;
      try{
        fetch(U + "log_answers", { method:"POST", keepalive: !!keepalive,
          headers:{ apikey:K, "Content-Type":"application/json" },
          body: JSON.stringify({ p_code: code, p_game: p[0], p_world: p[1], p_items: items.slice(0, 80) }) }).catch(function(){});
      }catch(e){}
    });
  }
  window.bzAnswer = function(game, world, q, ok, pick){
    try{
      var w = world == null ? "?" : String(world).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 20) || "x";
      var t = txt(q, 200);
      if(!t || !get("bz_code")) return;
      var key = game + "|" + w;
      (ans[key] || (ans[key] = [])).push({ q: t, ok: !!ok, a: txt(pick, 80) });
      if(ans[key].length >= 60 && w !== "?") flush(game, w);
    }catch(e){}
  };
  /* 自動記錄：遊戲每次播答對／答錯音效 sfx(true/false) 時，
     抓畫面上最後一個看得到的題目（class="q"）和孩子剛按的按鈕。
     題目後面接上正確答案（答對時按的那個，或答錯後畫面標出來的那個），
     這樣「這張圖是哪個成語？」這種同樣字的題目也分得開。
     遊戲自己呼叫 bzAnswer 的話，同一下就不重複記。 */
  var autoT = null, seen = typeof WeakMap === "function" ? new WeakMap() : null;
  var _bzAnswer = window.bzAnswer;
  window.bzAnswer = function(){ if(autoT){ clearTimeout(autoT); autoT = null; } return _bzAnswer.apply(this, arguments); };
  window.bzWrapped = [];
  function visible(e){ return !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length); }
  function lastVisible(sel){ var qs = document.querySelectorAll(sel); for(var i = qs.length - 1; i >= 0; i--){ if(visible(qs[i])) return qs[i]; } return null; }
  function isPickable(e){ return e && e !== document.body && (/^(BUTTON|A|LABEL)$/.test(e.tagName) || /button|option/.test(e.getAttribute("role") || "")); }
  /* 用法：在遊戲裡 function sfx(){...} 的下一行加
     if(window.bzWrapSfx)sfx=bzWrapSfx(sfx,'遊戲代號'); */
  window.bzWrapSfx = function(orig, game, sel){
    if(typeof orig !== "function" || orig.bzWrapped) return orig;
    window.bzWrapped.push(game);
    var wrapped = function(ok, skip){
      try{
        if(typeof ok === "boolean" && skip !== 1 && get("bz_code")){
          var qe = lastVisible(sel || ".q,.sent"), whole = false;
          if(!qe){ qe = lastVisible(".sub-h,.tag"); whole = !!qe; }   // 拖拉、實驗類：用這一關的標題，後面接按的東西
          var ae = document.activeElement, pick = isPickable(ae) ? txt(ae, 60) : "";
          if(!qe) window.bzNoQ = (window.bzNoQ || 0) + 1;
          if(qe){
            if(autoT) clearTimeout(autoT);
            autoT = setTimeout(function(){
              autoT = null;
              var q = txt(qe, 150), key = game + "|?";
              if(!q) return;
              if(whole){
                var title = q.replace(/第\s*\d+\s*\/\s*\d+\s*(組|題|關)/g, "").replace(/^[\s　]+/, "").split(/[，。！？]/)[0].slice(0, 24);
                var item0 = { q: pick ? title + "：" + pick : title, ok: ok, a: pick };
                (ans[key] || (ans[key] = [])).push(item0);
                return;
              }
              if(q.length < 30){   // 題目太短（例如「這句有沒有用到設問？」），把旁邊的句子一起記
                [qe.nextElementSibling, qe.previousElementSibling].some(function(sib){
                  if(!sib || !visible(sib) || sib.querySelector("button") || /^(BUTTON|IMG|SVG)$/i.test(sib.tagName) || /\b(tag|ctrl|fb|opts)\b/.test(sib.className || "")) return false;
                  var c = txt(sib, 80); if(c.length < 8) return false;
                  q = q + "｜" + c; return true;
                });
              }
              var right = ok ? pick : "";
              if(!ok){
                var oks = document.querySelectorAll("button.ok,[role=button].ok,.opt.ok,.choice.ok,button.right,button.correct");
                for(var i = 0; i < oks.length; i++){ if(visible(oks[i]) && oks[i] !== ae){ right = txt(oks[i], 60); break; } }
              }
              var item = { q: q, ok: ok, a: pick };
              var rec = seen && seen.get(qe);
              if(!rec || rec.q !== q){ rec = { q: q, items: [] }; if(seen) seen.set(qe, rec); }
              rec.items.push(item);
              if(right && right.length <= 40){
                rec.items.forEach(function(it){ if(it.q === q) it.q = q + "（答案：" + right + "）"; });
                rec.items = [];
              }
              (ans[key] || (ans[key] = [])).push(item);
            }, 0);
          }
        }
      }catch(e){}
      return orig.apply(this, arguments);
    };
    wrapped.bzWrapped = true;
    return wrapped;
  };
  window.bzPendingAnswers = function(){ return ans; };
  window.bzFlushAnswers = function(){ flush(null, null, true); };
  addEventListener("pagehide", function(){ flush(null, null, true); });
  document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "hidden") flush(null, null, true, true); });

  window.bzLog = function(game, world, score, passed){
    var code = get("bz_code");
    flush(game, world);
    if(!code) return Promise.resolve(false);
    delete cache[game];
    return rpc("log_play", { p_code: code, p_game: game, p_world: String(world),
      p_score: Math.max(0, Math.round(Number(score) || 0)), p_passed: !!passed })
      .then(function(){ return window.bzStats(game); })
      .catch(function(){ return false; });
  };
  window.bzStats = function(game){
    if(!cache[game]){
      cache[game] = rpc("game_stats", { p_game: game }).then(function(rows){
        var m = {};
        (rows || []).forEach(function(r){
          var x = m[r.name] || (m[r.name] = { plays: 0, cleared: false });
          x.plays += r.plays; x.cleared = x.cleared || r.cleared;
        });
        window.bzStatsNow[game] = m;
        return m;
      }).catch(function(){ delete cache[game]; return window.bzStatsNow[game] || {}; });
    }
    return cache[game];
  };
  /* 名字後面的小標記，例如「王○明 🏆」 */
  window.bzTag = function(game, name){
    var s = (window.bzStatsNow[game] || {})[name];
    return s && s.cleared ? " 🏆" : "";
  };
  window.bzPlays = function(game, name){
    var s = (window.bzStatsNow[game] || {})[name];
    return s ? s.plays : 0;
  };
})();
