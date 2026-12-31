/* 遊戲書房首頁：全校佔領戰 + 我的寵物（2026-12-30 試做）
   資料：Supabase war_state / war_attack（automation/sql/lobby_conquest.sql）、lobby_me（automation/sql/lobby_war.sql）
   這支要放在 index.html 主程式之後（會用到 GAMES、LS、hrefOf、CN、SUBJECTS、state） */
(function(){
  var U = "https://wbxpqyrkgdaqvtsmijoe.supabase.co/rest/v1/rpc/";
  var K = "sb_publishable_04ZnsTSBxbREalRf2NWfeA_L1rzM9V4";

  /* ===== 規則設定（要調整改這裡） ===== */
  var PET = {
    stages: [            // 「餵」了幾顆糖果會進化（過關拿糖果先存著，要孩子自己點「餵牠」才會長大）
      { at: 0,   img: "pet0", name: "史萊姆寶寶" },
      { at: 10,  img: "pet1", name: "彩虹史萊姆" },   // 12 月一般孩子一週大約過 11～17 關
      { at: 25,  img: "pet4", name: "冰晶史萊姆" },
      { at: 45,  img: "pet2", name: "雷電史萊姆" },
      { at: 70,  img: "pet5", name: "火焰史萊姆" },
      { at: 100, img: "pet6", name: "星空史萊姆" },
      { at: 140, img: "pet7", name: "史萊姆騎士" },
      { at: 200, img: "pet3", name: "史萊姆國王" }    // 大約 3 個月
    ]
  };
  /* 每個遊戲的代號（和 bzLog 一樣）、地圖上的短名字、插圖 */
  var KEYS = {
    "G3上國語:修辭魔法師小遊戲":["rhetoric","修辭魔法",1],
    "G3上國語:南一成語大冒險小遊戲":["idiomn3b","南一成語",1],
    "G3上社會:家庭稱謂小遊戲":["family","家庭稱謂",1],
    "G3上社會:魔法防護罩大冒險小遊戲":["shield","防護罩",1],
    "G3上自然:植物大冒險小遊戲":["plants","植物",1],
    "G3上自然:溶解實驗室小遊戲":["dissolve","溶解實驗",1],
    "G3上自然:磁力小遊戲":["force","磁力",1],
    "G3上自然:空氣小遊戲":["air","空氣和水",1],
    "G3上自然:認識動物大冒險小遊戲":["animal","動物",1],
    "G4上國語:南一成語大冒險小遊戲":["idiomn4","南一成語",1],
    "G4上國語:成語大冒險小遊戲":["idiom4","康軒成語",1],
    "G4上國語:文字星球探險記小遊戲":["wordplanet","文字星球",1],
    "G4上國語:翰林成語大冒險小遊戲":["idiomh4","翰林成語",1],
    "G4上數學:除法估商王小遊戲":["divking","估商王",1],
    "G4上社會:交通大冒險小遊戲":["traffic","環島交通",1],
    "G4上社會:老家大冒險小遊戲":["laojia","三合院",1],
    "G4上社會:超級節慶大冒險小遊戲":["festival","節慶",1],
    "G4上自然:月相小遊戲":["moon","月相",1],
    "G4上自然:水生植物小遊戲":["aquatic","水生植物",1],
    "G4上自然:聲光探險隊小遊戲":["soundlight","聲光",1],
    "G5上下社會:台灣時光探險隊小遊戲":["twtime","台灣時光",1],
    "G5上下社會:島嶼時光局小遊戲":["island","島嶼時光",1],
    "G5上國語:我翰成語百萬挑戰小遊戲":["idiomnm5","成語夜市",1],
    "G5上國語:我翰語詞百萬挑戰小遊戲":["wordnm5","語詞挑戰",1],
    "G5上數學:因倍數小遊戲":["yb","因倍數",1],
    "G5上自然:地下室科學怪人小遊戲":["burnrust","科學怪人",1],
    "G5上自然:實驗室失控中力與運動小遊戲":["forcecity","力學城",1],
    "G5上自然:實驗室失控中小遊戲":["slime","水溶液",1],
    "G5上自然:觀星國師小遊戲":["sky","觀星",1],
    "G6上國語:南一成語大冒險小遊戲":["idiomn6b","南一成語",1],
    "G6上國語:康軒成語大冒險小遊戲":["idiomk6b","康軒成語",1],
    "G6上國語:翰林成語大冒險小遊戲":["idiomh6b","翰林成語",1],
    "G6上社會:民主法治守護者小遊戲":["civic","民主法治",1],
    "G6上社會:臺灣經濟奇蹟大亨小遊戲":["econ","經濟大亨",1],
    "G6上自然:仿生實驗室小遊戲":["bionic","仿生",1],
    "G6上自然:地質探險隊上小遊戲":["geo1","地質（上）",1],
    "G6上自然:地質探險隊下小遊戲":["geo2","地質（下）",1]
  };
  /* 地圖上的格子（左 %, 上 %）和相鄰的格子，和 war_grid 同一份 */
  var CELLS = [[77.6,4.7],[68.0,8.9],[74.4,8.9],[80.8,8.9],[87.3,8.9],[58.4,13.1],[64.8,13.1],[71.2,13.1],[77.6,13.1],[84.0,13.1],[90.5,13.1],[55.2,17.2],[61.6,17.2],[68.0,17.2],[74.4,17.2],[80.8,17.2],[87.3,17.2],[52.0,21.4],[58.4,21.4],[64.8,21.4],[71.2,21.4],[77.6,21.4],[84.0,21.4],[48.7,25.6],[55.2,25.6],[61.6,25.6],[68.0,25.6],[74.4,25.6],[80.8,25.6],[87.3,25.6],[45.5,29.7],[52.0,29.7],[58.4,29.7],[64.8,29.7],[71.2,29.7],[77.6,29.7],[84.0,29.7],[35.9,33.9],[42.3,33.9],[48.7,33.9],[55.2,33.9],[61.6,33.9],[74.4,33.9],[80.8,33.9],[32.7,38.1],[39.1,38.1],[45.5,38.1],[52.0,38.1],[58.4,38.1],[64.8,38.1],[71.2,38.1],[77.6,38.1],[29.5,42.2],[35.9,42.2],[42.3,42.2],[48.7,42.2],[55.2,42.2],[61.6,42.2],[74.4,42.2],[32.7,46.4],[39.1,46.4],[45.5,46.4],[52.0,46.4],[58.4,46.4],[64.8,46.4],[71.2,46.4],[29.5,50.5],[35.9,50.5],[42.3,50.5],[48.7,50.5],[55.2,50.5],[61.6,50.5],[68.0,50.5],[74.4,50.5],[26.3,54.7],[32.7,54.7],[39.1,54.7],[45.5,54.7],[52.0,54.7],[58.4,54.7],[64.8,54.7],[71.2,54.7],[23.1,58.9],[29.5,58.9],[35.9,58.9],[42.3,58.9],[48.7,58.9],[55.2,58.9],[61.6,58.9],[68.0,58.9],[26.3,63.0],[32.7,63.0],[39.1,63.0],[45.5,63.0],[52.0,63.0],[58.4,63.0],[64.8,63.0],[29.5,67.2],[35.9,67.2],[42.3,67.2],[48.7,67.2],[55.2,67.2],[61.6,67.2],[32.7,71.4],[39.1,71.4],[45.5,71.4],[52.0,71.4],[58.4,71.4],[35.9,75.5],[42.3,75.5],[48.7,75.5],[55.2,75.5],[32.7,79.7],[39.1,79.7],[45.5,79.7],[52.0,79.7],[42.3,83.9],[48.7,83.9],[39.1,88.0],[45.5,88.0],[42.3,92.2]];
  var NB = [[2,3],[2,6,7],[0,1,3,7,8],[0,2,4,8,9],[3,9,10],[6,11,12],[1,5,7,12,13],[1,2,6,8,13,14],[2,3,7,9,14,15],[3,4,8,10,15,16],[4,9,16],[5,12,17,18],[5,6,11,13,18,19],[6,7,12,14,19,20],[7,8,13,15,20,21],[8,9,14,16,21,22],[9,10,15,22],[11,18,23,24],[11,12,17,19,24,25],[12,13,18,20,25,26],[13,14,19,21,26,27],[14,15,20,22,27,28],[15,16,21,28,29],[17,24,30,31],[17,18,23,25,31,32],[18,19,24,26,32,33],[19,20,25,27,33,34],[20,21,26,28,34,35],[21,22,27,29,35,36],[22,28,36],[23,31,38,39],[23,24,30,32,39,40],[24,25,31,33,40,41],[25,26,32,34,41],[26,27,33,35,42],[27,28,34,36,42,43],[28,29,35,43],[38,44,45],[30,37,39,45,46],[30,31,38,40,46,47],[31,32,39,41,47,48],[32,33,40,48,49],[34,35,43,50,51],[35,36,42,51],[37,45,52,53],[37,38,44,46,53,54],[38,39,45,47,54,55],[39,40,46,48,55,56],[40,41,47,49,56,57],[41,48,50,57],[42,49,51,58],[42,43,50,58],[44,53,59],[44,45,52,54,59,60],[45,46,53,55,60,61],[46,47,54,56,61,62],[47,48,55,57,62,63],[48,49,56,63,64],[50,51,65],[52,53,60,66,67],[53,54,59,61,67,68],[54,55,60,62,68,69],[55,56,61,63,69,70],[56,57,62,64,70,71],[57,63,65,71,72],[58,64,72,73],[59,67,74,75],[59,60,66,68,75,76],[60,61,67,69,76,77],[61,62,68,70,77,78],[62,63,69,71,78,79],[63,64,70,72,79,80],[64,65,71,73,80,81],[65,72,81],[66,75,82,83],[66,67,74,76,83,84],[67,68,75,77,84,85],[68,69,76,78,85,86],[69,70,77,79,86,87],[70,71,78,80,87,88],[71,72,79,81,88,89],[72,73,80,89],[74,83,90],[74,75,82,84,90,91],[75,76,83,85,91,92],[76,77,84,86,92,93],[77,78,85,87,93,94],[78,79,86,88,94,95],[79,80,87,89,95,96],[80,81,88,96],[82,83,91,97],[83,84,90,92,97,98],[84,85,91,93,98,99],[85,86,92,94,99,100],[86,87,93,95,100,101],[87,88,94,96,101,102],[88,89,95,102],[90,91,98,103],[91,92,97,99,103,104],[92,93,98,100,104,105],[93,94,99,101,105,106],[94,95,100,102,106,107],[95,96,101,107],[97,98,104,108],[98,99,103,105,108,109],[99,100,104,106,109,110],[100,101,105,107,110,111],[101,102,106,111],[103,104,109,112,113],[104,105,108,110,113,114],[105,106,109,111,114,115],[106,107,110,115],[108,113],[108,109,112,114,116],[109,110,113,115,116,117],[110,111,114,117],[113,114,117,118,119],[114,115,116,119],[116,119,120],[116,117,118,120],[118,119]];
  var KC = { A:"#7B3FE4", B:"#F26B1D", C:"#14A35A", D:"#1D8FE2" };

  function rpc(fn, args){
    return fetch(U + fn, { method:"POST", headers:{ apikey:K, "Content-Type":"application/json" }, body: JSON.stringify(args) })
      .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); });
  }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]; }); }
  function $(id){ return document.getElementById(id); }
  var COVER_V = "a6e66ea8";   // 封面圖版本，automation/bump-assets.py 會自動更新
  var info = {};                       // 遊戲代號 → { g, key, short, cover }
  GAMES.forEach(function(g){ var k = KEYS[g.folder]; if(k) info[k[0]] = { g:g, key:k[0], short:k[1], cover: k[2] ? "lobby-img/cover/" + k[0] + ".webp?v=" + COVER_V : "" }; });
  window.BZ_KEY = function(g){ var k = KEYS[g.folder]; return k ? k[0] : ""; };
  window.BZ_SHORT = function(g){ var k = KEYS[g.folder]; return k ? k[1] : g.title; };
  var COVER_ONLY = { "邏輯:邏輯偵探小遊戲":"logic" };   // 沒有計分代號的遊戲也要有封面
  window.BZ_COVER = function(g){ var k = KEYS[g.folder], n = k && k[2] ? k[0] : COVER_ONLY[g.folder]; return n ? "lobby-img/cover/" + n + ".webp?v=" + COVER_V : ""; };
  function kname(n){ var m = /^G(\d)(.+)$/.exec(n || ""); return m ? m[1] + m[2] + "班" : n; }
  var PAL = ["#E23D3D","#F28A1D","#E8B400","#2FAF5A","#14A3A3","#2F7DE1","#6A4BE0","#B84FD6","#E0479E","#7A5230"];
  var CLS_ORDER = [];
  function kcolor(n){ var k = CLS_ORDER.indexOf(n); return k < 0 ? "#8C7A66" : PAL[k % PAL.length]; }

  /* ===== 版面 ===== */
  var box = document.createElement("section");
  box.className = "play"; box.id = "play"; box.hidden = true;
  box.innerHTML = '<div class="play-panel war-p" id="warP"><p class="play-msg">地圖載入中…</p></div>';
  /* 寵物區：點右上角的寵物才打開 */
  var pz = document.createElement("div");
  pz.className = "pet-zone"; pz.hidden = true;
  pz.innerHTML = '<div class="pz-in"><div class="pz-bar"><button type="button" id="pzBack">← 回書房</button><b>🐾 我的寵物</b></div><div class="play-panel pet-p" id="petP"><p class="play-msg">寵物醒來中…</p></div></div>';
  document.body.appendChild(pz);
  var fb = document.querySelector(".filterbar");
  fb.parentNode.insertBefore(box, fb);
  var hud = document.createElement("div");
  hud.className = "hud"; hud.id = "hud";
  var wrap = document.querySelector(".wrap");
  wrap.insertBefore(hud, wrap.firstChild);
  var qt = document.createElement("h2");
  qt.className = "quest-title"; qt.innerHTML = "<span>🎮 選遊戲</span><small>玩完一個遊戲，就能拿 1 面佔領旗！</small>";
  fb.parentNode.insertBefore(qt, fb);
  var champ = document.createElement("div"); champ.className = "champ"; champ.hidden = true;
  box.parentNode.insertBefore(champ, box);
  var hero = document.createElement("a"); hero.className = "hero"; hero.hidden = true;
  fb.parentNode.insertBefore(hero, fb);
  document.body.classList.add("bz-theme");

  var tab = "war";
  function showTab(t){
    if(t === "pet"){ pz.hidden = false; document.body.style.overflow = "hidden"; drawPet(); }
    else { pz.hidden = true; document.body.style.overflow = ""; }
  }
  pz.addEventListener("click", function(e){ if(e.target === pz || e.target.closest("#pzBack")){ showTab("war"); drawHud(); } });


  var me = null, war = null, timerT = null, toastT = null, goHref = "#grid";
  var warPop = "";
  var CASTLE = '<i class="cs"><i class="cs-roof"></i></i>';



  function left(end){
    var ms = new Date(end) - Date.now(); if(ms < 0) ms = 0;
    var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
    return d > 0 ? d + " 天 " + h + " 小時" : h + " 小時 " + m + " 分";
  }
  function ago(t){
    var s = (Date.now() - new Date(t)) / 1000;
    if(s < 90) return "剛剛"; if(s < 3600) return Math.round(s / 60) + " 分鐘前";
    if(s < 86400) return Math.round(s / 3600) + " 小時前"; return Math.round(s / 86400) + " 天前";
  }

  /* ===== 佔領戰：兵力和出兵都由伺服器算（war_state / war_attack，規則在 automation/sql/lobby_conquest.sql） ===== */
  var HEX_W = 6.43, HEX_H = 5.56;      // 格子大小（地圖寬、高的 %）
  var demo = null;                      // 老師試玩：只在這台裝置上演，不會存
  function owners(){ var o = {}; Object.keys(war.cells || {}).forEach(function(k){ o[k] = war.cells[k]; }); if(demo) Object.keys(demo.cells).forEach(function(k){ o[k] = demo.cells[k]; }); return o; }
  function myKlass(){ return war && war.me ? war.me.klass : demo ? demo.klass : ""; }
  function troops(){ return war && war.me ? war.me.left : demo ? demo.left : 0; }
  function baseOf(k){ var b = -1; (war.classes || []).forEach(function(c){ if(c.name === k) b = c.base; }); return b; }
  function isBase(n){ return (war.classes || []).some(function(c){ return c.base === n; }); }
  function canHit(n, o, k){
    if(!k || isBase(n) || o[n] === k) return false;
    var cost = o[n] ? war.steal_cost : war.empty_cost;
    if(troops() < cost) return false;
    if(o[n]) return true;                 // 搶別班的地：不用相鄰（2026-12-30 pi）
    var b = baseOf(k);                    // 空地：要跟自己班的地或基地相鄰
    return NB[n].some(function(m){ return m === b || o[m] === k; });
  }
  var fakeBoost = null;                 // 老師試玩「看加倍的樣子」
  function boostNow(){ var b = fakeBoost || (war && war.boost); return b && new Date() < new Date(b.end) ? b : null; }
  function mmss(end){ var s = Math.max(0, Math.round((new Date(end) - Date.now()) / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function counts(o){ var c = {}; (war.classes || []).forEach(function(x){ c[x.name] = 0; }); Object.keys(o).forEach(function(n){ if(c[o[n]] != null) c[o[n]]++; }); return c; }

  /* 本期倒數：天／時／分／秒 方塊，每秒跳（pi：倒數要視覺刺激一點） */
  function cdParts(){
    var ms = Math.max(0, new Date(war.week_end) - Date.now());
    return [Math.floor(ms / 864e5), Math.floor(ms % 864e5 / 36e5), Math.floor(ms % 36e5 / 6e4), Math.floor(ms % 6e4 / 1000)];
  }
  function cdHtml(){
    var p = cdParts(), last = new Date(war.week_end) - Date.now() < 864e5;
    return '<div class="war-cd' + (last ? ' lastday' : '') + '"><span class="cd-l">' + (last ? '⏰ 最後一天！' : '⏳ 本期倒數') + '</span><div class="cd-t">' +
      ['天','時','分','秒'].map(function(u, i){ return '<span class="cd-b"><b id="cd' + i + '">' + String(p[i]).padStart(2, "0") + '</b><i>' + u + '</i></span>'; }).join('') + '</div></div>';
  }
  function tickCd(){
    var p = cdParts();
    p.forEach(function(v, i){ var e = $("cd" + i); if(!e) return; var t = String(v).padStart(2, "0"); if(e.textContent !== t){ e.textContent = t; e.classList.remove("flip"); void e.offsetWidth; e.classList.add("flip"); } });
  }
  /* 實時冠軍：目前地最多的班（同分並列） */
  function leadHtml(rank, k){
    var top = rank.filter(function(r){ return r.n > 0 && r.place === 1; });
    if(!top.length) return '<div class="war-lead none"><span class="ld-c">👑</span><div class="ld-b"><small>目前冠軍</small><b>趕快為班級<br>爭取地盤！</b></div></div>';
    var mine = k && top.some(function(r){ return r.name === k; }), me = k && rank.filter(function(r){ return r.name === k; })[0];
    var sub = mine ? '你們班領先中，守住它！' : me ? '你們班再搶 ' + (top[0].n - me.n + 1) + ' 塊地就超車！' : '';
    return '<div class="war-lead' + (mine ? ' mine' : '') + (top.length === 2 ? ' tie' : '') + '" style="--k:' + kcolor(top[0].name) + '"><span class="ld-c">👑</span><div class="ld-b"><small>目前冠軍</small><b>' +
      (top.length > 2 ? top.length + ' 個班並列' : top.map(function(r){ return kname(r.name); }).join('、') + (top.length > 1 ? ' 並列' : '')) + '<span class="ld-n">' + top[0].n + ' 塊地</span></b>' + (sub ? '<em>' + sub + '</em>' : '') + '</div></div>';
  }

  function drawWar(){
    var P = $("warP");
    if(!war){ P.innerHTML = '<p class="play-msg">連不上網路，等一下再試試。</p>'; return; }
    (war.classes || []).forEach(function(c){ if(CLS_ORDER.indexOf(c.name) < 0) CLS_ORDER.push(c.name); });
    var o = owners(), k = myKlass(), t = troops(), C = counts(o);
    var rank = (war.classes || []).map(function(c){ return { name:c.name, n:C[c.name] }; }).sort(function(a, b){ return b.n - a.n; });
    rank.forEach(function(r, i){ r.place = i && rank[i - 1].n === r.n ? rank[i - 1].place : i + 1; });
    var fin = boostNow();
    var html =
      '<div class="war-top"><h3>全校佔領戰<small>幫班上搶地，拿下冠軍！</small></h3>' +
      (fin ? '<div class="war-timer final">🔥 加倍時間<b id="boostLeft">' + mmss(fin.end) + '</b></div>' : '') + '</div>' +
      '<div class="war-hot">' + cdHtml() + leadHtml(rank, k) + '</div>' +
      '<a class="war-go" id="warGo" href="' + goHref + '"><span>開始冒險</span></a>' +
      '<div class="war-tabrow"><nav class="war-tabs" id="warTabs"></nav>' +
      '<div class="war-btns"><button type="button" data-pop="rule"' + (warPop === "rule" ? ' class="on"' : '') + '>📖 怎麼玩</button><button type="button" data-pop="feed"' + (warPop === "feed" ? ' class="on"' : '') + '>📣 最新戰況</button></div></div>' +
      '<div class="war-strip" id="warStrip"></div>' +
      (k ? '<div class="war-me" style="--k:' + kcolor(k) + '"><div class="row"><b>' + kname(k) + (demo ? '<em>老師試玩</em>' : '') + '</b><span>🚩 佔領旗 <strong id="warT">' + t + '</strong></span></div>' +
        '<p>' + (t >= war.empty_cost ? '點地圖上<b class="blink">閃閃的格子</b>插旗！空地要接著自己班的地；別班的地在哪裡都能搶，要 ' + war.steal_cost + ' 面旗。' :
          (fin ? '現在玩完一個自己年級的遊戲，可以拿到 <b class="blink">' + war.final_mult + ' 面旗</b>！' : '玩完一個自己年級的遊戲，就能拿到 1 面佔領旗。')) + '</p>' + progHtml() + (demo ? '<button class="war-demo" id="warBoost">看加倍時間的樣子</button>' : '') + '</div>'
        : '') +
      '<div class="war-feed"><h4><span>即時戰況</span><i class="live">LIVE</i></h4>' + ((war.moves || []).length ? '<ul>' + war.moves.slice(0, 3).map(function(m){ return '<li>' + moveText(m) + '</li>'; }).join('') + '</ul>' : '<p class="mv-none">地圖還空空的！<br><b>快來佔領吧！</b></p>') + '</div>' +
      '<div class="war-rule"><h4>怎麼玩？</h4>' +
        '<div class="wr-step"><i>🎮</i><p>玩完一個遊戲<br><b>得到 1 面佔領旗</b></p></div>' +
        '<div class="wr-step"><i>🚩</i><p>點地圖插旗<br><b>空地 ' + war.empty_cost + ' 面旗<br>搶別班 ' + war.steal_cost + ' 面旗</b></p></div>' +
        '<div class="wr-step"><i>🏆</i><p>地最多的班<br><b>就是本期冠軍！</b></p></div></div>' +
      (fin ? '<div class="boost-bar">🔥 加倍時間！現在玩完一個遊戲拿 ' + war.final_mult + ' 面旗 <b id="boostLeft2">' + mmss(fin.end) + '</b></div>' : '') +
      '<div class="war-map' + (k && t ? ' armed' : '') + (fin ? ' boost' : '') + '" id="warMap"><img src="lobby-img/skin/map3.webp" alt="">' +
      CELLS.map(function(c, n){
        var ow = o[n], base = isBase(n), hit = canHit(n, o, k);
        return '<i class="hex' + (ow ? ' on' : '') + (base ? ' base' : '') + (hit ? ' hit' : '') + '" data-n="' + n + '" style="left:' + c[0] + '%;top:' + c[1] + '%;width:' + HEX_W + '%;height:' + HEX_H + '%' + (ow ? ';--k:' + kcolor(ow) : '') + '">' + (ow && !base ? '<b>' + kname(ow).replace("班", "") + '</b>' : '') + '</i>';
      }).join("") +
      (war.classes || []).map(function(c){ var p = CELLS[c.base]; return p ? '<span class="home' + (c.name === k ? ' mine' : '') + '" style="left:' + p[0] + '%;top:' + p[1] + '%;--k:' + kcolor(c.name) + '">' + CASTLE + '<em>' + kname(c.name).replace("班", "") + '</em></span>' : ''; }).join("") +
      '<div class="war-toast" id="warToast" hidden></div></div>' +
      (function(){                       // 排名只留前三名一行（pi：九格排名太礙眼）
        var top = rank.filter(function(r){ return r.n > 0; }).slice(0, 3);
        if(!top.length) return '';
        var me = k && rank.filter(function(r){ return r.name === k; })[0];
        var chip = function(r, lab){ return '<li class="' + (r.name === k ? "mine" : "") + '" style="--k:' + kcolor(r.name) + '"><span class="wr-n">' + lab + '</span><span class="wr-nm">' + kname(r.name) + (isChamp(r.name) ? '👑' : '') + '</span><span class="wr-ld"><b>' + r.n + '</b> 塊</span></li>'; };
        return '<ol class="war-rank war-podium">' + top.map(function(r){ return chip(r, ["🥇","🥈","🥉"][r.place - 1] || r.place); }).join("") +
          (me && top.indexOf(me) < 0 ? chip(me, '第' + me.place + '名') : '') + '</ol>';
      })() +
      '';
    P.innerHTML = html;
    P.classList.toggle("pop-rule", warPop === "rule"); P.classList.toggle("pop-feed", warPop === "feed");
    P.querySelectorAll("[data-pop]").forEach(function(b){ b.onclick = function(){ warPop = warPop === b.dataset.pop ? "" : b.dataset.pop; drawWar(); }; });
    drawScene();
    var d = $("warDemo"); if(d) d.onclick = startDemo;
    var bb = $("warBoost"); if(bb) bb.onclick = function(){ fakeBoost = { end: new Date(Date.now() + 30 * 60000).toISOString() }; drawWar(); };
    $("warMap").onclick = function(e){
      var h = e.target.closest(".hex.hit"); if(h){ attack(+h.dataset.n, h); return; }
      var x = e.target.closest(".hex.on:not(.base)"), mk = myKlass();
      if(x) cellTip(x);                                                  // 點一塊地：翻過來看是誰的，5 秒翻回去
      if(x && mk && owners()[+x.dataset.n] !== mk && troops() < war.steal_cost)   // 點別班的地但旗不夠：告訴他要幾面
        say('搶別班的地要 ' + war.steal_cost + ' 面佔領旗，你現在有 ' + troops() + ' 面，再去玩完一個遊戲吧！');
    };
    clearInterval(timerT);
    timerT = setInterval(function(){
      tickCd();
      var b = boostNow(); ["boostLeft","boostLeft2"].forEach(function(id){ var x = $(id); if(x && b) x.textContent = mmss(b.end); });
      if(fin && !b) drawWar();            // 加倍時間結束
    }, 1000);
    startToast();
  }
  /* 電腦版主場景：上面年級書籤（跟下面的年級篩選同步），下面一排遊戲卡 */
  function drawScene(){
    var T = $("warTabs"), S = $("warStrip"), fg = $("f-grade"); if(!T || !S || !fg) return;
    T.innerHTML = Array.prototype.map.call(fg.querySelectorAll("button"), function(b){
      return '<button type="button" data-v="' + b.dataset.v + '"' + (b.getAttribute("aria-pressed") === "true" ? ' class="on"' : '') + '>' + esc(b.textContent) + '</button>';
    }).join("");
    T.querySelectorAll("button").forEach(function(b){ b.onclick = function(){ var r = $("f-grade-" + b.dataset.v); if(r) r.click(); setTimeout(drawScene, 30); }; });
    var cards = Array.prototype.filter.call(document.querySelectorAll("#grid .qc"), function(a){ return a.offsetParent !== null; }).slice(0, 5);
    S.innerHTML = cards.map(function(a){
      var img = a.querySelector(".qc-art"), h = a.querySelector("h2"), st = a.querySelector(".qc-st"), sub = a.querySelector(".qc-sub");
      return '<a class="ws-c" href="' + a.getAttribute("href") + '">' + (img ? '<img src="' + img.getAttribute("src") + '" alt="">' : '') +
        (st && st.textContent.trim() ? '<i class="' + st.className.replace("qc-st", "ws-st") + '">' + esc(st.textContent.trim()) + '</i>' : '') +
        '<span class="ws-t"><small>' + (sub ? esc(sub.textContent) : '') + '</small><b>' + (h ? esc(h.textContent) : '') + '</b></span></a>';
    }).join("") + '<a class="ws-c ws-more" href="#grid"><b>更多遊戲</b><span>▼</span></a>';
  }
  /* 「再過 ○ 關就能出兵」：這週玩到一半的遊戲，差最少的排前面 */
  function progHtml(){
    var pr = (war.me && war.me.progress) || (demo ? demo.progress : null) || {};
    var list = Object.keys(pr).filter(function(g){ return info[g]; }).map(function(g){ return { g:g, have:pr[g][0], need:pr[g][1] }; })
      .sort(function(a, b){ return (a.need - a.have) - (b.need - b.have); }).slice(0, 3);
    if(!list.length) return '';
    return '<ul class="war-prog">' + list.map(function(x){
      return '<li><a href="' + hrefOf(info[x.g].g) + '"><span>' + esc(info[x.g].short) + '</span><span class="pb"><u style="width:' + (x.have / x.need * 100) + '%"></u></span><b>再過 ' + (x.need - x.have) + ' 關拿 1 面旗</b></a></li>';
    }).join('') + '</ul>';
  }
  function startDemo(){
    var cls = war.classes || []; if(!cls.length) return;
    demo = { klass: cls[Math.floor(Math.random() * cls.length)].name, left: 5, cells: {}, progress: { twtime:[7,10], slime:[3,5], yb:[2,10] } };
    drawWar();
  }
  var busyHit = false;
  function attack(n, el){
    if(busyHit) return; busyHit = true;
    var o = owners(), from = o[n] || "", k = myKlass();
    boom(el, k);
    var done = function(res){
      busyHit = false;
      if(!res || !res.ok){ say(res && res.msg ? res.msg : "連不上網路，等一下再試。"); loadWar(); return; }
      setTimeout(function(){ drawWar(); drawHud(); toast(from ? '⚔️ <b>' + kname(k) + '</b> 從' + kname(from) + '手上搶下 1 塊地！' : '🚩 <b>' + kname(k) + '</b> 佔領了 1 塊新地！'); }, 650);
    };
    if(demo){
      var cost = from ? war.steal_cost : war.empty_cost;
      demo.left -= cost; demo.cells[n] = k; done({ ok:true });
      return;
    }
    rpc("war_attack", { p_code: LS.get("bz_code"), p_sid: LS.get("bz_sid") || "", p_cell: n }).then(function(r){
      if(r && r.ok){ war.cells[n] = k; war.me.left = r.left; war.me.used += r.cost; }
      done(r);
    }).catch(function(){ done(null); });
  }
  function boom(el, k){
    sfx();
    var map = $("warMap"); if(!map || !el) return;
    el.classList.add("hitting"); el.style.setProperty("--k", kcolor(k));
    map.classList.remove("shake"); void map.offsetWidth; map.classList.add("shake");
    ["💥","🚩","✨"].forEach(function(s, i){
      var b = document.createElement("span"); b.className = "fx fx" + i; b.textContent = s;
      b.style.left = el.style.left; b.style.top = el.style.top; map.appendChild(b);
      setTimeout(function(){ b.remove(); }, 1000);
    });
    if(navigator.vibrate) try{ navigator.vibrate(60); }catch(e){}
  }
  var AC = null;
  function sfx(){
    try{
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var t0 = AC.currentTime;
      // 咚！鼓聲
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(160, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + .25);
      g.gain.setValueAtTime(.9, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .3);
      o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + .32);
      // 噹噹噹！號角
      [523, 659, 784, 1047].forEach(function(f, i){
        var o2 = AC.createOscillator(), g2 = AC.createGain(), s = t0 + .18 + i * .09;
        o2.type = "square"; o2.frequency.value = f;
        g2.gain.setValueAtTime(0, s); g2.gain.linearRampToValueAtTime(.12, s + .02); g2.gain.exponentialRampToValueAtTime(.001, s + (i === 3 ? .45 : .12));
        o2.connect(g2); g2.connect(AC.destination); o2.start(s); o2.stop(s + .5);
      });
    }catch(e){}
  }
  var warnMsg = null;   // 提醒要撐過地圖重畫（插旗失敗後會重新載入地圖）
  function say(msg){ warnMsg = { html: "⚠️ " + esc(String(msg).replace(/兵力/g, "佔領旗").replace(/出兵/g, "插旗")), until: Date.now() + 4500 }; showWarn(); }
  function showWarn(){
    var t = $("warToast"); if(!t || !warnMsg) return false;
    var left = warnMsg.until - Date.now(); if(left <= 0){ warnMsg = null; return false; }
    clearInterval(toastT); t.hidden = false; t.innerHTML = warnMsg.html; t.classList.add("warn");
    toastT = setTimeout(function(){ warnMsg = null; startToast(); }, left);
    return true;
  }
  function toast(html){
    clearInterval(toastT);
    var t = $("warToast"); if(!t) return;
    t.hidden = false; t.innerHTML = html;
    toastT = setTimeout(startToast, 4000);
  }
  var tipT = null;
  function cellTip(h){
    var M = $("warMap"), n = +h.dataset.n, ow = owners()[n], ci = (war.cellinfo || {})[n] || {};
    if(!M || !ow) return;
    var old = M.querySelector(".cell-tip"); if(old) old.remove();
    M.querySelectorAll(".hex.flip").forEach(function(x){ x.classList.remove("flip"); });
    var t = document.createElement("div"); t.className = "cell-tip"; t.style.cssText = "left:" + h.style.left + ";top:" + h.style.top + ";--k:" + kcolor(ow);
    t.innerHTML = '<b>' + (ci.who ? esc(ci.who) : esc(kname(ow)) + '的地') + '</b>' +
      '<span>' + esc(kname(ow)) + (ci.at ? '・' + (ci.from ? '從 ' + esc(kname(ci.from)) + ' 搶來的' : '佔領空地') + '・' + ago(ci.at) : '') + '</span>' +
      (ci.t ? '<em>👩‍🏫 老師插的旗</em>' : '');
    M.appendChild(t);
    var lab = h.querySelector("b"), front = lab ? lab.textContent : "";
    h.classList.add("flip");                                    // 正面班級，翻過去是名字（中間遮起來）
    setTimeout(function(){ if(lab && ci.who){ lab.textContent = ci.who; h.classList.add("back"); } }, 300);
    clearTimeout(tipT);
    tipT = setTimeout(function(){
      t.classList.add("bye"); h.classList.remove("flip"); void h.offsetWidth; h.classList.add("flip");
      setTimeout(function(){ if(lab) lab.textContent = front; h.classList.remove("back"); }, 300);
      setTimeout(function(){ t.remove(); h.classList.remove("flip"); }, 650);
    }, 5000);
  }
  function kb(n){ return '<span class="kb" style="--k:' + kcolor(n) + '">' + kname(n).replace("班", "") + '</span>'; }
  function moveText(m){
    return m.from ? '<i class="mv-ic">⚔️</i>' + kb(m.klass) + '<span class="mv-t">搶走了</span>' + kb(m.from) + '<span class="mv-t">的地！</span><small>' + ago(m.at) + '</small>'
                  : '<i class="mv-ic">🚩</i>' + kb(m.klass) + '<span class="mv-t">佔領了 1 塊空地</span><small>' + ago(m.at) + '</small>';
  }
  function startToast(){
    clearInterval(toastT);
    if(showWarn()) return;
    var w = $("warToast"); if(w) w.classList.remove("warn");
    var mv = war.moves || [], t = $("warToast"); if(!t) return;
    if(!mv.length){ t.hidden = false; t.innerHTML = '📣 這一期地圖還是空的，快去插第一面旗！'; return; }
    var n = 0;
    function show(){ t.hidden = false; t.innerHTML = '📣 ' + moveText(mv[n++ % Math.min(mv.length, 8)]); }
    show(); toastT = setInterval(show, 4500);
  }
  /* 登入時的戰報：上次看過之後，別班搶走我們幾塊地 */
  /* 冠軍榮譽榜：上一期冠軍班留在首頁 7 天（2026-12-30 pi：要讓冠軍班很得意） */
  function isChamp(k){ return !!(k && war && war.champ && war.champ.klasses.indexOf(k) >= 0); }
  function drawChamp(){
    var c = war && war.champ;
    if(!c){ champ.hidden = true; return; }
    champ.hidden = false;
    champ.innerHTML = '<span class="ch-cup">🏆</span><span class="ch-b"><small>上一期冠軍</small><b>' +
      c.klasses.map(function(x){ return '<i style="--k:' + kcolor(x) + '">👑 ' + kname(x) + '</i>'; }).join(c.klasses.length > 1 ? '<em>並列</em>' : '') +
      '</b><small>佔了 ' + c.cells + ' 塊地！</small></span><span class="ch-cup r">🏆</span>';
  }
  function celebrate(){
    var k = war && war.me && war.me.klass, c = war && war.champ;
    if(!k || !isChamp(k)) return;
    var key = "bz_champ_" + LS.get("bz_code") + "_" + c.start;
    if(LS.get(key)) return;
    if(document.querySelector(".sheet, .adopt")){ setTimeout(celebrate, 1200); return; }
    LS.set(key, "1");
    var a = document.createElement("div"); a.className = "adopt champ-pop";
    var conf = ""; for(var i = 0; i < 40; i++) conf += '<i style="left:' + Math.random() * 100 + '%;animation-delay:' + (Math.random() * 1.5).toFixed(2) + 's;background:' + PAL[i % PAL.length] + '"></i>';
    a.innerHTML = '<div class="confetti">' + conf + '</div><div class="adopt-card"><div class="adopt-rays"></div><div class="cp-cup">🏆</div>' +
      '<h3>我們班是冠軍！</h3><p><b>' + kname(k) + '</b> 上一期佔了 <b>' + c.cells + '</b> 塊地，<br>拿下全校第一名！</p>' +
      '<button type="button" class="adopt-go">太棒了！</button><small>這一期繼續加油，守住冠軍！</small></div>';
    document.body.appendChild(a);
    a.querySelector(".adopt-go").onclick = function(){ a.remove(); };
  }

  function report(){
    var k = war && war.me && war.me.klass; if(!k) return;
    var key = "bz_war_seen_" + LS.get("bz_code"), seen = +LS.get(key) || 0, mv = war.moves || [];
    var top = mv.length ? mv[0].id : 0;
    if(!seen){ LS.set(key, top); return; }
    var lost = {};
    mv.forEach(function(m){ if(m.id > seen && m.from === k) lost[m.klass] = (lost[m.klass] || 0) + 1; });
    LS.set(key, top);
    var ks = Object.keys(lost); if(!ks.length) return;
    var box2 = document.createElement("div"); box2.className = "sheet";
    box2.innerHTML = '<div class="sheet-card war-report"><div class="sheet-b"><h4>📯 戰報！</h4>' +
      ks.map(function(x){ return '<p><b style="color:' + kcolor(x) + '">' + kname(x) + '</b> 搶走了你們 <strong>' + lost[x] + '</strong> 塊地！</p>'; }).join("") +
      '<p class="who">快去玩遊戲拿佔領旗，把地搶回來！</p><div class="sheet-go"><a href="#play" data-close>去看地圖 ▶</a></div></div></div>';
    document.body.appendChild(box2);
    box2.addEventListener("click", function(e){ if(e.target === box2 || e.target.closest("[data-close]")){ box2.remove(); showTab("war"); } });
  }

  /* ===== 上方玩家狀態列 ===== */
  function drawHud(){
    var code = LS.get("bz_code");
    var k = me && me.klass && /^G\d/.test(me.klass) ? me.klass : "";
    decay(); var st = PET.stages[stageOf(fed())];
    hud.innerHTML = '<div class="hud-logo"><img class="hl-img" src="lobby-img/skin/logo.webp" alt="倍思學院"><span class="hl-t"><small>倍思學院</small><b>遊戲書房</b></span></div>' +
      (code ? '<div class="hud-stats">' +
        (k ? '<span class="hud-k" style="--k:' + kcolor(k) + '">' + (isChamp(k) ? '👑 ' : '') + kname(k) + '</span>' : '') +
        (war && war.me ? '<button class="hud-s" data-go="war" title="佔領旗">🚩 <b>' + war.me.left + '</b></button>' : '') +
        '<button class="hud-pet' + (fresh() ? ' hungry' : '') + (starving() ? ' starving' : '') + (petGlow ? ' glow' : '') + '" data-go="pet" title="我的寵物"><span class="hp-ic"><img src="lobby-img/' + st.img + '.webp" alt=""></span><span class="hp-t">我的寵物</span>' + (fresh() ? '<i class="dot">' + fresh() + '</i>' : '') + '</button>' +
      '</div>' : '');
    hud.querySelectorAll("[data-go]").forEach(function(b){ b.onclick = function(){ showTab(b.dataset.go); if(b.dataset.go === "war"){ var el = $("warP"); if(el) el.scrollIntoView({ behavior:"smooth", block:"start" }); } }; });
  }
  /* 右上角寵物：偶爾冒泡泡、第一次領養、過關糖果飛過去 */
  var petGlow = false, sayT = null;
  function hudPet(){ return hud.querySelector(".hud-pet"); }
  function busyScreen(){ return document.querySelector(".sheet, .adopt") || (pz && !pz.hidden); }
  function hudSay(msg, ms){
    var b = hudPet(); if(!b || busyScreen()) return;
    var el = document.getElementById("hudSay");
    if(!el){ el = document.createElement("div"); el.id = "hudSay"; el.className = "hud-say"; document.body.appendChild(el); }
    var r = b.getBoundingClientRect();
    el.textContent = msg;
    el.style.top = (r.bottom + 8) + "px"; el.style.right = Math.max(6, window.innerWidth - r.right - 4) + "px";
    el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
    clearTimeout(el._t); el._t = setTimeout(function(){ el.classList.remove("on"); }, ms || 3800);
  }
  function petChat(){
    clearTimeout(sayT);
    sayT = setTimeout(petChat, 22000 + Math.random() * 10000);
    if(!me || !LS.get("bz_code") || document.hidden) return;
    var f = fresh(), C = me.candy || 0;
    decay();
    var lines = LS.get("bz_pet_drop_" + LS.get("bz_code")) ? ["嗚嗚…我退化了😭 快來餵我！"] : starving() ? ["好餓…好幾天沒吃東西了😢", "快來餵我…我沒力氣了"] : f ? ["有 " + f + " 顆糖果！快來餵我～", "點我餵糖果！🍬"]
      : C === 0 ? ["我肚子餓了～", "去闖關幫我拿糖果！", "點我看看我～"]
      : ["過關就有糖果喔！", "我好想長大～", "點我看看我～"];
    hudSay(lines[Math.floor(Math.random() * lines.length)]);
  }
  function adopt(){
    var code = LS.get("bz_code"), k = "bz_pet2_adopt_" + code;
    if(!code || LS.get(k)) return;
    var gt = document.getElementById("gate");
    if(document.querySelector(".sheet") || (gt && !gt.hidden)){ setTimeout(adopt, 1000); return; }   // 戰報、登入（選班）先完成
    LS.set(k, "1");
    var a = document.createElement("div"); a.className = "adopt";
    a.innerHTML = '<div class="adopt-card"><div class="adopt-rays"></div><img src="lobby-img/pet0.webp" alt="">' +
      '<h3>你領養了一隻史萊姆寶寶！</h3>' +
      '<p>玩自己年級的遊戲，每過一關就有 1 顆糖果。<br>把糖果餵給牠，牠就會長大、進化！</p>' +
      '<button type="button" class="adopt-go">去看我的寵物 ▶</button>' +
      '<button type="button" class="adopt-later">等一下再看</button>' +
      '<small>以後點右上角的寵物，就能回來看牠喔</small></div>';
    document.body.appendChild(a);
    a.querySelector(".adopt-go").onclick = function(){ a.remove(); showTab("pet"); };
    a.querySelector(".adopt-later").onclick = function(){
      a.remove(); petGlow = true; drawHud(); hudSay("我在這裡！點我看看～", 5000);
      setTimeout(function(){ petGlow = false; drawHud(); }, 8000);
    };
  }
  function flyCandy(n){
    var b = hudPet(); if(!b) return;
    var r = b.getBoundingClientRect(), tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    var m = Math.min(n, 8);
    for(var i = 0; i < m; i++){
      (function(i){ setTimeout(function(){
        var c = document.createElement("span"); c.className = "fly-candy"; c.textContent = "🍬";
        var x = window.innerWidth * (0.3 + Math.random() * 0.4), y = window.innerHeight * (0.45 + Math.random() * 0.2);
        c.style.left = x + "px"; c.style.top = y + "px";
        document.body.appendChild(c);
        requestAnimationFrame(function(){ requestAnimationFrame(function(){
          c.style.transform = "translate(" + (tx - x) + "px," + (ty - y) + "px) scale(.5) rotate(360deg)"; c.style.opacity = ".3";
        }); });
        setTimeout(function(){ c.remove(); var p = hudPet(); if(p){ p.classList.remove("bump"); void p.offsetWidth; p.classList.add("bump"); } }, 900);
      }, i * 140); })(i);
    }
    setTimeout(function(){ hudSay("過關拿到 " + n + " 顆糖果！快來餵我～", 5000); }, m * 140 + 950);
  }
  /* 已經餵進肚子的糖果（bz_candy2_＝餵過幾顆）；還沒餵的＝拿到的 − 餵過的 */
  function fed(){
    var code = LS.get("bz_code"), n = parseInt(LS.get("bz_candy2_" + code), 10);
    if(isNaN(n)) n = 0;
    return me ? Math.min(n, me.candy || 0) : n;
  }
  function fresh(){ return me ? Math.max(0, (me.candy || 0) - fed()) : 0; }
  /* 太久沒餵會變餓、沒精神（pi 2026-12-31）；不會退化，餵一顆就恢復 */
  var HUNGRY_DAYS = 3;
  function starving(){
    var k = "bz_pet_fedat_" + LS.get("bz_code"), t = +LS.get(k);
    if(!t){ LS.set(k, Date.now()); return false; }
    return Date.now() - t > HUNGRY_DAYS * 864e5;
  }
  /* 這個遊戲算不算這個年級的（also：開給別的年級也能拿旗） */
  function forGr(g, gr){ return g.grade === gr || (g.also || []).indexOf(gr) >= 0; }
  /* 遊戲卡片上的「再過 ○ 關出兵」 */
  function decorate(){
    var k = me && me.klass && /^G(\d)/.exec(me.klass), gr = k ? +k[1] : 0;
    var pr = (war && war.me && war.me.progress) || {};
    document.querySelectorAll(".qc[data-k]").forEach(function(a){
      var key = a.dataset.k, el = a.querySelector("[data-pw]"); if(!el) return;
      var i = info[key];
      if(!key || !i){ el.hidden = true; return; }
      el.hidden = false; el.className = "qc-pw";
      if(gr && !forGr(i.g, gr)){ el.textContent = "其他年級・練習"; el.classList.add("off"); return; }
      var p = pr[key];
      if(p){ el.innerHTML = "🚩 再過 <b>" + (p[1] - p[0]) + "</b> 關拿 1 面旗"; el.classList.add("hot"); }
      else el.textContent = "🚩 玩完 +1 面旗";
    });
    /* 玩過、沒玩過、全破一眼看得出來 */
    var cs = (me && me.cards) || {};
    document.querySelectorAll(".qc[data-k]").forEach(function(a){
      var key = a.dataset.k, st = a.querySelector("[data-st]"), bar = a.querySelector("[data-bar]");
      if(!st || !me || !LS.get("bz_code")) return;
      var c = cs[key], i = info[key], mine = !gr || (i && forGr(i.g, gr));
      st.hidden = true; bar.hidden = true; st.className = "qc-st";
      if(c && c.lv && c.n >= c.lv){ st.hidden = false; st.classList.add("done"); st.textContent = "🏆 全破"; }
      else if(c && c.n > 0){ st.hidden = false; st.textContent = "⭐ " + c.n + "/" + (c.lv || "?") + " 關";
        if(c.lv){ bar.hidden = false; bar.firstChild.style.setProperty("--p", Math.round(c.n / c.lv * 100) + "%"); } }
      else if(mine && i){ st.hidden = false; st.classList.add("new"); st.textContent = "✨ 新挑戰"; }
    });
    drawHero(gr, cs, pr);
  }
  /* 最上面的大橫幅：上次玩到一半的遊戲，沒有就推薦一個自己年級還沒玩的 */
  function drawHero(gr, cs, pr){
    if(!me || !LS.get("bz_code")){ hero.hidden = true; return; }
    var pick = null, kind = "";
    var lastK = me.last, lc = cs[lastK];
    if(lastK && info[lastK] && (!lc || !lc.lv || lc.n < lc.lv || pr[lastK])){ pick = lastK; kind = "繼續闖關"; }
    if(!pick){
      var keys = Object.keys(info).filter(function(k){ return (!gr || forGr(info[k].g, gr)) && !cs[k]; });
      keys.sort(function(a, b){ return (info[b].cover ? 1 : 0) - (info[a].cover ? 1 : 0); });
      if(keys.length){ pick = keys[0]; kind = "推薦新挑戰"; }
    }
    var mine = Object.keys(info).filter(function(k){ return !gr || forGr(info[k].g, gr); });
    if(!pick){                            // 都玩過了：先推還沒全破、差最少關的
      var half = mine.filter(function(k){ var c = cs[k]; return c && c.lv && c.n < c.lv; })
        .sort(function(a, b){ return (cs[a].lv - cs[a].n) - (cs[b].lv - cs[b].n); });
      if(half.length){ pick = half[0]; kind = "差一點就全破"; }
    }
    if(!pick && mine.length){             // 全部全破：推最久沒玩、玩最少次的，重玩也能拿旗
      var g2 = mine.slice().sort(function(a, b){ return ((me.games[a] || {}).plays || 0) - ((me.games[b] || {}).plays || 0); });
      pick = g2[0]; kind = "全部破關";
    }
    if(!pick){ hero.hidden = true; return; }
    var i = info[pick], g = i.g, c = cs[pick], p = pr[pick];
    var sub = c && c.lv ? (c.n >= c.lv ? "已經全破！再玩一次拿佔領旗" : "已經過了 " + c.n + "/" + c.lv + " 關") : "還沒玩過，來挑戰看看！";
    if(p) sub = "再過 " + (p[1] - p[0]) + " 關，就能拿 1 面佔領旗！";
    if(kind === "全部破關") sub = "你已經把" + (gr ? gr + "年級" : "所有") + "的遊戲全破了，好厲害！重玩一次也能再拿佔領旗！";
    hero.href = hrefOf(g); hero.hidden = false;
    goHref = hero.href; var wg = $("warGo"); if(wg) wg.href = goHref;   // 「開始冒險」大按鈕 = 推薦的那個遊戲
    hero.style.setProperty("--c", "#B5471B");
    hero.innerHTML = (i.cover ? '<img class="hero-art" src="' + i.cover + '" alt="">' : '<span class="hero-art qc-svg" style="--c:#B5471B">' + ((window.ART || (typeof ART !== "undefined" ? ART : {}))[g.art] || '') + '</span>') +
      '<span class="hero-b"><span class="hero-k">' + (kind === "繼續闖關" ? "▶ 上次玩到這裡" : kind === "全部破關" ? "🏆 全部破關！" : kind === "差一點就全破" ? "🔥 差一點就全破" : "✨ " + kind) + '</span><h3>' + esc(g.title) + '</h3><p>' + sub + '</p>' +
      (c && c.lv && c.n < c.lv ? '<span class="qc-bar"><u style="--p:' + Math.round(c.n / c.lv * 100) + '%"></u></span>' : '') +
      '<span class="hero-go">' + (kind === "繼續闖關" || kind === "差一點就全破" ? "繼續闖關 ▶" : kind === "全部破關" ? "再玩一次 ▶" : "出發 ▶") + '</span></span>';
  }
  var grid0 = document.getElementById("grid");
  if(grid0 && window.MutationObserver) new MutationObserver(function(){ decorate(); }).observe(grid0, { childList:true });

  /* ===== 寵物 ===== */
  /* 等級＝餵過的糖果 − 退化扣掉的（bz_pet_lost_）。7 天沒餵退一級（pi 2026-12-31），餵回去可以再進化 */
  var DROP_DAYS = 7;
  function lost(){ return +LS.get("bz_pet_lost_" + LS.get("bz_code")) || 0; }
  function grow(ate){ return Math.max(0, ate - lost()); }
  function sIdx(g){ var s = 0; PET.stages.forEach(function(x, n){ if(g >= x.at) s = n; }); return s; }
  function stageOf(ate){ return sIdx(grow(ate)); }
  function decay(){
    var code = LS.get("bz_code"); if(!code || !me) return;
    var fk = "bz_pet_fedat_" + code, dk = "bz_pet_decayat_" + code, t = +LS.get(dk) || +LS.get(fk);
    if(!t) return;
    var L = lost(), drop = null;
    while(Date.now() - t > DROP_DAYS * 864e5){
      var g = Math.max(0, fed() - L), s = sIdx(g);
      if(s === 0) break;
      L += g - PET.stages[s - 1].at; t += DROP_DAYS * 864e5; drop = PET.stages[s - 1].name;
    }
    LS.set(dk, t); LS.set("bz_pet_lost_" + code, L);
    if(drop) LS.set("bz_pet_drop_" + code, drop);
  }
  function drawPet(){
    var P = $("petP");
    if(!me){ P.innerHTML = '<p class="play-msg">連不上網路，等一下再試試。</p>'; return; }
    var code = LS.get("bz_code"), seenK = "bz_candy2_" + code;
    var total = me.candy || 0, ate = fed(), left = total - ate;
    var name = (LS.get("bz_name") || "");
    var s = stageOf(ate), st = PET.stages[s];
    decay();
    var dropK = "bz_pet_drop_" + code, dropped = LS.get(dropK); if(dropped && !pz.hidden) LS.set(dropK, "");
    var hun = starving();
    var fk = +LS.get("bz_pet_fedat_" + code), daysLeft = fk ? Math.ceil((fk + DROP_DAYS * 864e5 - Date.now()) / 864e5) : 9;
    var say = dropped ? "嗚嗚…太久沒吃東西，我退回「" + dropped + "」了😭 快餵我長回來！" : hun && stageOf(ate) > 0 ? "好餓…再 " + Math.max(1, daysLeft) + " 天沒吃，我就會退化😢" : hun ? (left ? "好餓…好幾天沒吃東西了，快餵我😢" : "好餓…去闖關幫我拿糖果😢") : left ? "你有 " + left + " 顆糖果！一顆一顆餵我～" : total === 0 ? "肚子好餓…去闖關幫我拿糖果！" : "吃飽了！再去闖關拿糖果～";
    P.innerHTML =
      '<div class="pet-room" id="petRoom"><div class="glow"></div><div class="pet-bubble" id="petSay">' + esc(say) + '</div>' +
      '<img class="pet-img' + (hun ? ' starving' : '') + '" id="petImg" src="lobby-img/' + st.img + '.webp" alt="' + st.name + '">' +
      '<div class="pet-name"><span id="petNm">' + st.name + '</span><small>' + (name ? esc(name) + "的寵物・" : "") + '吃了 <b id="petAte">' + grow(ate) + '</b> 顆糖果</small></div>' +
      '<div class="pet-bag" id="petBag" title="還沒餵的糖果">🍬<b id="petLeft">' + left + '</b></div>' +
      '<button class="pet-feed" id="petFeed"></button></div>' +
      '<div class="pet-evo"><h4 id="petEvoH"></h4><div class="bar"><i id="petBar"></i></div>' +
      '<p>過關拿到的糖果會先放進糖果袋，要<b>點「餵牠」</b>一顆一顆餵，寵物才會長大！（按住可以連續餵）<br>⚠️ 3 天沒餵會肚子餓，7 天沒餵會退一級喔！</p>' +
      '<div class="stages" id="petStages"></div></div>';
    function paint(){
      var ate = fed(), left = Math.max(0, total - ate), s = stageOf(ate), st = PET.stages[s], nx = PET.stages[s + 1];
      $("petAte").textContent = grow(ate); $("petLeft").textContent = left; $("petNm").textContent = st.name;
      $("petBag").classList.toggle("empty", !left);
      var f = $("petFeed"); f.disabled = !left; f.innerHTML = left ? "餵牠 🍬" : "沒有糖果了";
      var g = grow(ate);
      $("petEvoH").textContent = nx ? "再餵 " + (nx.at - g) + " 顆，就會進化！" : "已經是最終型態了！";
      $("petBar").style.width = (nx ? Math.max(0, Math.min(100, (g - st.at) / (nx.at - st.at) * 100)) : 100) + "%";
      $("petStages").innerHTML = PET.stages.map(function(x, n){
        return '<div class="' + (n <= s ? (n === s ? "now" : "") : "lock") + '"><img src="lobby-img/' + x.img + '.webp" alt="">' + (n <= s ? x.name : "？？？") + '<small>' + x.at + ' 顆</small></div>';
      }).join("");
    }
    paint();
    $("petImg").onclick = function(){ hearts(2); };
    var holdT = null, busy = false;
    function feedOne(){
      if(busy) return false;
      var ate = fed(); if(ate >= total){ stopHold(); return false; }
      busy = true;
      var before = stageOf(ate), btn = $("petFeed"), img = $("petImg"), room = $("petRoom");
      var c = document.createElement("span"); c.className = "feed-candy"; c.textContent = "🍬";
      var rb = room.getBoundingClientRect(), bb = btn.getBoundingClientRect(), ib = img.getBoundingClientRect();
      c.style.left = (bb.left - rb.left + bb.width / 2 - 14) + "px"; c.style.top = (bb.top - rb.top - 10) + "px";
      c.style.setProperty("--dx", (ib.left + ib.width / 2 - bb.left - bb.width / 2) + "px");
      c.style.setProperty("--dy", (ib.top + ib.height * .45 - bb.top + 10) + "px");
      room.appendChild(c);
      setTimeout(function(){
        c.remove(); busy = false;
        LS.set(seenK, ate + 1); LS.set("bz_pet_fedat_" + code, Date.now()); LS.set("bz_pet_decayat_" + code, ""); img.classList.remove("starving");
        img.classList.remove("eat"); void img.offsetWidth; img.classList.add("eat");
        hearts(1);
        var after = stageOf(ate + 1);
        paint(); drawHud();
        var sayEl = $("petSay");
        if(after > before){
          stopHold();
          img.classList.add("evolve");
          setTimeout(function(){ img.src = "lobby-img/" + PET.stages[after].img + ".webp"; img.alt = PET.stages[after].name; }, 450);
          setTimeout(function(){ img.classList.remove("evolve"); }, 1300);
          sayEl.textContent = "🎉 我進化成「" + PET.stages[after].name + "」了！"; hearts(12);
        } else {
          var l = total - ate - 1;
          sayEl.textContent = l ? ["好好吃！", "嗯～甜甜的！", "還要還要！", "謝謝你～", "我長大一點了！"][(ate + 1) % 5] : "吃飽飽了！謝謝你～";
        }
      }, 420);
      return true;
    }
    function stopHold(){ clearInterval(holdT); holdT = null; }
    var btn = $("petFeed");
    btn.addEventListener("pointerdown", function(e){
      if(btn.disabled) return; e.preventDefault();
      feedOne(); stopHold();
      holdT = setInterval(feedOne, 480);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function(ev){ btn.addEventListener(ev, stopHold); });
    btn.addEventListener("keydown", function(e){ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); feedOne(); } });
  }
  function hearts(n){
    var room = $("petRoom"); if(!room) return;
    for(var k = 0; k < n; k++){
      (function(k){ setTimeout(function(){
        var h = document.createElement("span"); h.className = "heart"; h.textContent = ["💖","🍬","✨","💜"][k % 4];
        h.style.left = (35 + Math.random() * 30) + "%"; h.style.top = (45 + Math.random() * 20) + "%";
        room.appendChild(h); setTimeout(function(){ h.remove(); }, 1300);
      }, k * 90); })(k);
    }
  }

  /* ===== 載入 ===== */
  var pollT = null, firstWar = true;
  function loadWar(){
    rpc("war_state", { p_code: LS.get("bz_code") || "" }).then(function(r){
      war = r; if(war && !war.cells) war.cells = {};
      if(!busyHit) drawWar();
      drawHud(); decorate();
      drawChamp(); drawHud();
      if(firstWar){ firstWar = false; report(); setTimeout(celebrate, 600); }
    }).catch(function(){ if(!war) drawWar(); });
    clearTimeout(pollT);
    pollT = setTimeout(function(){ if(!document.hidden && tab === "war" && !box.hidden) loadWar(); else pollT = setTimeout(loadWar, 15000); }, 15000);
  }
  var busy = false;
  function refresh(){
    var code = LS.get("bz_code");
    if(!code){ box.hidden = true; drawHud(); return; }
    box.hidden = false;
    if(busy) return; busy = true;
    rpc("lobby_me", { p_code: code, p_fresh: true }).then(function(r){
      me = r ? { klass: r.klass || "", games: r.games || {}, candy: r.candy || 0, cards: r.cards || {}, last: r.last || "" } : { klass:"", games:{}, candy:0, cards:{}, last:"" };
    }).catch(function(){ me = null; }).then(function(){
      busy = false;
      loadWar(); drawPet(); drawHud(); decorate();
      if(me){
        var lk = "bz_candy2_last_" + code, last = parseInt(LS.get(lk), 10);
        if(!isNaN(last) && me.candy > last) setTimeout(function(){ flyCandy(me.candy - last); }, 700);
        LS.set(lk, me.candy);
        setTimeout(adopt, 900);
        if(!sayT) sayT = setTimeout(petChat, 4000);
      }
    });
  }
  window.bzPlay = { refresh: refresh, decorate: decorate };
  document.addEventListener("visibilitychange", function(){ if(!document.hidden && LS.get("bz_code")) refresh(); });
  refresh();
})();
