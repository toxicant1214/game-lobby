/* 遊戲書房：把「完成一個故事單元／年代總複習」記到 play_log（game = island），才能拿佔領旗、老師查看看得到。
   單元完成的判斷直接用遊戲自己的 ccMilestones()（補領抽卡券用的同一份清單）。
   第一次在這台裝置、用這個代碼打開時，已經完成的單元只當作起點，不補記（避免一次灌很多旗）。 */
(function(){
  if(typeof save !== "function" || typeof ccMilestones !== "function" || typeof bzLog !== "function") return;
  var ERA = { prehistory:"p", voyage:"s", zheng:"z", qing:"q", japan:"j", postwar:"w" };
  function wid(m){
    if(m.key.indexOf("final:") === 0) return "f" + m.key.slice(6);
    return ERA[m.era] ? ERA[m.era] + m.chapter : null;
  }
  function done(){
    var out = [];
    try{ ccMilestones().forEach(function(m){ var w = m.complete && wid(m); if(w) out.push(w); }); }catch(e){}
    return out;
  }
  function key(){ var c = localStorage.getItem("bz_code"); return c ? "bz_island_logged_" + c : null; }
  function check(){
    var k = key(); if(!k) return;
    var now = done(), raw = localStorage.getItem(k);
    if(raw === null){ localStorage.setItem(k, JSON.stringify(now)); return; }
    var seen = {}; try{ JSON.parse(raw).forEach(function(w){ seen[w] = 1; }); }catch(e){}
    var fresh = now.filter(function(w){ return !seen[w]; });
    if(!fresh.length) return;
    fresh.forEach(function(w, i){ setTimeout(function(){ bzLog("island", w, 100, true); }, i * 400); });
    localStorage.setItem(k, JSON.stringify(now));
  }
  var before = save;
  save = function(){ var r = before.apply(this, arguments); try{ check(); }catch(e){} return r; };
  check();
})();
