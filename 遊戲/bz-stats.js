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
