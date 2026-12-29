/* 遊戲書房首頁：班級領地戰 + 我的寵物（2026-12-29 試做）
   資料：Supabase lobby_war(年級, 第幾週前)、lobby_me(代碼)，算法在 automation/sql/lobby_war.sql
   這支要放在 index.html 主程式之後（會用到 GAMES、LS、hrefOf、CN、SUBJECTS、state） */
(function(){
  var U = "https://wbxpqyrkgdaqvtsmijoe.supabase.co/rest/v1/rpc/";
  var K = "sb_publishable_04ZnsTSBxbREalRf2NWfeA_L1rzM9V4";

  /* ===== 規則設定（要調整改這裡） ===== */
  var WAR = {
    perKid: 3            // 全班旗數每滿「班級人數 × 3」佔一塊地
  };
  var PET = {
    perGame: 10,         // 每個遊戲最多拿幾顆糖果
    stages: [            // 糖果累積到幾顆會進化
      { at: 0,  img: "pet0", name: "史萊姆寶寶" },
      { at: 10, img: "pet1", name: "彩虹史萊姆" },
      { at: 25, img: "pet2", name: "雷電史萊姆" },
      { at: 45, img: "pet3", name: "史萊姆國王" }
    ]
  };
  /* 每個遊戲的代號（和 bzLog 一樣）、地圖上的短名字、插圖 */
  var KEYS = {
    "G3上國語:修辭魔法師小遊戲":["rhetoric","修辭魔法"],
    "G3上國語:南一成語大冒險小遊戲":["idiomn3b","南一成語",1],
    "G3上社會:家庭稱謂小遊戲":["family","家庭稱謂",1],
    "G3上社會:魔法防護罩大冒險小遊戲":["shield","防護罩"],
    "G3上自然:植物大冒險小遊戲":["plants","植物"],
    "G3上自然:溶解實驗室小遊戲":["dissolve","溶解實驗",1],
    "G3上自然:磁力小遊戲":["force","磁力"],
    "G3上自然:空氣小遊戲":["air","空氣和水"],
    "G3上自然:認識動物大冒險小遊戲":["animal","動物"],
    "G4上國語:南一成語大冒險小遊戲":["idiomn4","南一成語"],
    "G4上國語:成語大冒險小遊戲":["idiom4","康軒成語"],
    "G4上國語:文字星球探險記小遊戲":["wordplanet","文字星球",1],
    "G4上國語:翰林成語大冒險小遊戲":["idiomh4","翰林成語"],
    "G4上數學:除法估商王小遊戲":["divking","估商王"],
    "G4上社會:交通大冒險小遊戲":["traffic","環島交通"],
    "G4上社會:老家大冒險小遊戲":["laojia","三合院"],
    "G4上社會:超級節慶大冒險小遊戲":["festival","節慶",1],
    "G4上自然:月相小遊戲":["moon","月相"],
    "G4上自然:水生植物小遊戲":["aquatic","水生植物"],
    "G4上自然:聲光探險隊小遊戲":["soundlight","聲光",1],
    "G5上下社會:台灣時光探險隊小遊戲":["twtime","台灣時光",1],
    "G5上國語:我翰成語百萬挑戰小遊戲":["idiomnm5","成語夜市",1],
    "G5上國語:我翰語詞百萬挑戰小遊戲":["wordnm5","語詞挑戰",1],
    "G5上數學:因倍數小遊戲":["yb","因倍數"],
    "G5上自然:地下室科學怪人小遊戲":["burnrust","科學怪人"],
    "G5上自然:實驗室失控中力與運動小遊戲":["forcecity","力學城",1],
    "G5上自然:實驗室失控中小遊戲":["slime","水溶液",1],
    "G5上自然:觀星國師小遊戲":["sky","觀星"],
    "G6上國語:南一成語大冒險小遊戲":["idiomn6b","南一成語",1],
    "G6上國語:康軒成語大冒險小遊戲":["idiomk6b","康軒成語",1],
    "G6上國語:翰林成語大冒險小遊戲":["idiomh6b","翰林成語",1],
    "G6上社會:民主法治守護者小遊戲":["civic","民主法治",1],
    "G6上社會:臺灣經濟奇蹟大亨小遊戲":["econ","經濟大亨",1],
    "G6上自然:仿生實驗室小遊戲":["bionic","仿生",1],
    "G6上自然:地質探險隊上小遊戲":["geo1","地質（上）",1],
    "G6上自然:地質探險隊下小遊戲":["geo2","地質（下）",1]
  };
  /* 地圖上的格子（左 %, 上 %），和各班的基地（照主任室班級順序）*/
  var CELLS = [[80.0,6.7],[61.3,10.1],[66.7,10.1],[72.0,10.1],[77.3,10.1],[82.7,10.1],[88.0,10.1],[58.7,13.6],[64.0,13.6],[69.3,13.6],[74.7,13.6],[80.0,13.6],[85.3,13.6],[56.0,17.1],[61.3,17.1],[66.7,17.1],[72.0,17.1],[77.3,17.1],[82.7,17.1],[53.3,20.5],[58.7,20.5],[64.0,20.5],[69.3,20.5],[74.7,20.5],[80.0,20.5],[45.3,24.0],[50.7,24.0],[56.0,24.0],[61.3,24.0],[66.7,24.0],[72.0,24.0],[77.3,24.0],[82.7,24.0],[48.0,27.4],[53.3,27.4],[58.7,27.4],[64.0,27.4],[69.3,27.4],[74.7,27.4],[80.0,27.4],[45.3,30.9],[50.7,30.9],[56.0,30.9],[61.3,30.9],[66.7,30.9],[72.0,30.9],[77.3,30.9],[37.3,34.4],[42.7,34.4],[48.0,34.4],[53.3,34.4],[58.7,34.4],[64.0,34.4],[69.3,34.4],[74.7,34.4],[34.7,37.8],[40.0,37.8],[45.3,37.8],[50.7,37.8],[56.0,37.8],[61.3,37.8],[66.7,37.8],[72.0,37.8],[77.3,37.8],[37.3,41.3],[42.7,41.3],[48.0,41.3],[53.3,41.3],[58.7,41.3],[64.0,41.3],[69.3,41.3],[74.7,41.3],[34.7,44.8],[40.0,44.8],[45.3,44.8],[50.7,44.8],[56.0,44.8],[61.3,44.8],[66.7,44.8],[72.0,44.8],[37.3,48.2],[42.7,48.2],[48.0,48.2],[53.3,48.2],[58.7,48.2],[64.0,48.2],[69.3,48.2],[34.7,51.7],[40.0,51.7],[45.3,51.7],[50.7,51.7],[56.0,51.7],[61.3,51.7],[66.7,51.7],[37.3,55.2],[42.7,55.2],[48.0,55.2],[53.3,55.2],[58.7,55.2],[64.0,55.2],[69.3,55.2],[34.7,58.6],[40.0,58.6],[45.3,58.6],[50.7,58.6],[56.0,58.6],[61.3,58.6],[66.7,58.6],[37.3,62.1],[42.7,62.1],[48.0,62.1],[53.3,62.1],[58.7,62.1],[64.0,62.1],[34.7,65.6],[40.0,65.6],[45.3,65.6],[50.7,65.6],[56.0,65.6],[61.3,65.6],[66.7,65.6],[37.3,69.0],[42.7,69.0],[48.0,69.0],[53.3,69.0],[58.7,69.0],[34.7,72.5],[40.0,72.5],[45.3,72.5],[50.7,72.5],[56.0,72.5],[37.3,75.9],[42.7,75.9],[48.0,75.9],[40.0,79.4],[45.3,79.4],[42.7,82.9],[45.3,86.3],[42.7,89.8]];
  var SEEDS = [9, 19, 39, 49, 62, 74, 93, 109, 130];
  var KC = { A:"#7B3FE4", B:"#F26B1D", C:"#14A35A", D:"#1D8FE2" };

  function rpc(fn, args){
    return fetch(U + fn, { method:"POST", headers:{ apikey:K, "Content-Type":"application/json" }, body: JSON.stringify(args) })
      .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); });
  }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]; }); }
  function $(id){ return document.getElementById(id); }
  var info = {};                       // 遊戲代號 → { g, key, short, cover }
  GAMES.forEach(function(g){ var k = KEYS[g.folder]; if(k) info[k[0]] = { g:g, key:k[0], short:k[1], cover: k[2] ? "lobby-img/cover/" + k[0] + ".webp" : "" }; });
  window.BZ_COVER = function(g){ var k = KEYS[g.folder]; return k && k[2] ? "lobby-img/cover/" + k[0] + ".webp" : ""; };
  function kname(n){ var m = /^G(\d)(.+)$/.exec(n || ""); return m ? (CN[+m[1]] || m[1]) + m[2] + "班" : n; }
  var PAL = ["#E23D3D","#F28A1D","#E8B400","#2FAF5A","#14A3A3","#2F7DE1","#6A4BE0","#B84FD6","#E0479E","#7A5230"];
  var CLS_ORDER = [];
  function kcolor(n){ var k = CLS_ORDER.indexOf(n); return k < 0 ? "#8C7A66" : PAL[k % PAL.length]; }

  /* ===== 版面 ===== */
  var box = document.createElement("section");
  box.className = "play"; box.id = "play"; box.hidden = true;
  box.innerHTML =
    '<div class="play-tabs" role="tablist"><button role="tab" data-t="war" aria-selected="true">🚩 班級領地戰</button><button role="tab" data-t="pet" aria-selected="false">🐾 我的寵物</button></div>' +
    '<div class="play-panel war-p" id="warP"><p class="play-msg">地圖載入中…</p></div>' +
    '<div class="play-panel pet-p" id="petP" hidden><p class="play-msg">寵物醒來中…</p></div>';
  var fb = document.querySelector(".filterbar");
  fb.parentNode.insertBefore(box, fb);

  var tab = LS.get("bz_play_tab") || "war";
  function showTab(t){
    tab = t; LS.set("bz_play_tab", t);
    box.querySelectorAll(".play-tabs button").forEach(function(b){ b.setAttribute("aria-selected", b.dataset.t === t); });
    $("warP").hidden = t !== "war"; $("petP").hidden = t !== "pet";
  }
  box.querySelector(".play-tabs").addEventListener("click", function(e){ var b = e.target.closest("button[data-t]"); if(b) showTab(b.dataset.t); });
  showTab(tab);

  var showLast = false, me = null, war = null, lastWar = null, timerT = null, toastT = null;



  /* 每班的地：全班旗數每滿「班級人數 × WAR.perKid」就佔一塊地。地圖上從各班的基地往外長 */
  function lands(w){
    (w.classes || []).forEach(function(c){ if(CLS_ORDER.indexOf(c.name) < 0) CLS_ORDER.push(c.name); });
    var cls = (w.classes || []).map(function(c, n){
      var need = Math.max(1, (c.size || 1) * WAR.perKid), lands = Math.floor(c.flags / need);
      var m = /^G(\d)/.exec(c.name);
      return { name:c.name, grade: m ? +m[1] : 0, flags:c.flags, need:need, lands:lands, toNext: need - c.flags % need, seed: SEEDS[n % SEEDS.length] };
    });
    var rank = cls.slice().sort(function(a, b){ return b.lands - a.lands || b.flags / b.need - a.flags / a.need; });
    rank.forEach(function(c, n){ c.place = n > 0 && rank[n - 1].lands === c.lands && c.lands === 0 ? rank[n - 1].place : n + 1; });
    var owner = {}, last = {}, byName = {};
    cls.forEach(function(c){ byName[c.name] = c; c.left = c.lands; c.order = CELLS.map(function(_, k){ return k; }).sort(function(a, b){ return dist(a, c.seed) - dist(b, c.seed); }); c.p = 0; });
    var more = true;
    while(more){
      more = false;
      rank.forEach(function(c){
        if(c.left <= 0) return;
        while(c.p < c.order.length && owner[c.order[c.p]]) c.p++;
        if(c.p >= c.order.length){ c.left = 0; return; }
        owner[c.order[c.p]] = c.name; last[c.name] = c.order[c.p]; c.left--; more = true;
      });
    }
    return { rank:rank, owner:owner, last:last, byName:byName };
  }
  function dist(a, b){ var p = CELLS[a], q = CELLS[b], dx = p[0] - q[0], dy = (p[1] - q[1]) * 1.333; return dx * dx + dy * dy; }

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

  function drawWar(){
    var P = $("warP");
    if(!war){ P.innerHTML = '<p class="play-msg">連不上網路，等一下再試試。</p>'; return; }
    var W = showLast && lastWar ? lastWar : war;
    var L = lands(W), mineK = me && me.klass, mine = L.byName[mineK];
    var champ = "";
    if(lastWar){
      var LL = lands(lastWar), top = LL.rank[0], sec = LL.rank[1];
      if(top && top.lands > 0 && (!sec || top.lands > sec.lands)) champ = '<p class="war-champ">🏆 上週冠軍：' + kname(top.name) + '（佔了 ' + top.lands + ' 塊地）</p>';
    }
    var myN = 0; if(me) Object.keys(me.games).forEach(function(k){ var i = info[k]; if(i && mine && i.g.grade === mine.grade) myN += me.games[k].wk || 0; });
    var html =
      '<div class="war-top"><h3>全校領地戰<small>每過一關，幫自己班插一面旗</small></h3>' +
      '<div class="war-timer">這週還剩<b id="warLeft">' + left(war.week_end) + '</b></div></div>' +
      (lastWar ? '<div class="war-week"><button data-w="0" aria-pressed="' + !showLast + '">這週戰況</button><button data-w="1" aria-pressed="' + showLast + '">上週結果</button></div>' : '') +
      (mine && !showLast ? '<div class="war-me" style="--k:' + kcolor(mine.name) + '"><div class="row"><b>' + kname(mine.name) + '</b><span>' + (mine.lands ? '第 ' + mine.place + ' 名・' : '') + '已佔 <strong>' + mine.lands + '</strong> 塊地</span></div>' +
        '<div class="bar"><u style="width:' + ((mine.need - mine.toNext) / mine.need * 100) + '%"></u></div>' +
        '<p>再 <strong>' + mine.toNext + '</strong> 面旗，就能佔下一塊地！' + (myN ? '你這週已經幫班上插了 ' + myN + ' 面旗 🚩' : '快去闖關幫班上插旗！') + '</p></div>' : '') +
      (showLast ? "" : champ) +
      '<div class="war-map" id="warMap"><img src="lobby-img/map.webp" alt="">' +
      CELLS.map(function(c, n){ var o = L.owner[n]; return '<i class="hex' + (o ? ' on' : '') + (o && o === mineK && n === L.last[o] ? ' new' : '') + '" style="left:' + c[0] + '%;top:' + c[1] + '%' + (o ? ';--k:' + kcolor(o) : '') + '"></i>'; }).join("") +
      L.rank.filter(function(c){ return c.lands > 0; }).map(function(c){ var h = CELLS[c.seed]; return '<span class="home" style="left:' + h[0] + '%;top:' + h[1] + '%;--k:' + kcolor(c.name) + '">' + kname(c.name).replace("班", "") + '</span>'; }).join("") +
      '<div class="war-toast" id="warToast" hidden></div></div>' +
      '<ol class="war-rank">' + L.rank.map(function(c){
        return '<li class="' + (c.name === mineK ? "mine" : "") + '" style="--k:' + kcolor(c.name) + '"><span class="wr-n">' + (["🥇","🥈","🥉"][c.place - 1] && c.lands ? ["🥇","🥈","🥉"][c.place - 1] : c.place) + '</span>' +
          '<span class="wr-nm"><i></i>' + kname(c.name) + '</span><span class="wr-ld"><b>' + c.lands + '</b> 塊地</span>' +
          '<span class="wr-nx">再 ' + c.toNext + ' 面旗</span></li>';
      }).join("") + '</ol>' +
      '<details class="war-rule"><summary>怎麼算？</summary>全校每一班一起比。玩自己年級的遊戲，每過一關就幫班上插 1 面旗，同一關重複玩也算。旗子插滿一定數量就能佔下一塊地（人多的班要插多一點，人少的班不吃虧）。每週一凌晨重新開始，這週佔最多地的班就是冠軍！</details>';
    P.innerHTML = html;
    P.querySelectorAll(".war-week button").forEach(function(b){ b.onclick = function(){ showLast = b.dataset.w === "1"; drawWar(); }; });
    clearInterval(timerT);
    timerT = setInterval(function(){ var e = $("warLeft"); if(e) e.textContent = left(war.week_end); }, 30000);
    startToast();
  }
  function startToast(){
    clearInterval(toastT);
    var feed = ((showLast && lastWar ? lastWar : war).feed || []).filter(function(f){ return info[f.game]; });
    var t = $("warToast"); if(!t || !feed.length) return;
    var n = 0;
    function show(){
      var f = feed[n++ % feed.length];
      t.hidden = false;
      t.innerHTML = '📣 <b>' + kname(f.klass) + ' ' + esc(f.name) + '</b> 在「' + esc(info[f.game].short) + '」過了 ' + f.n + ' 關，幫班上插了 ' + f.n + ' 面旗！ <small>' + ago(f.at) + '</small>';
    }
    show(); if(feed.length > 1) toastT = setInterval(show, 4500);
  }

  /* ===== 寵物 ===== */
  function candy(){
    if(!me) return { total:0, list:[] };
    var list = Object.keys(me.games).map(function(k){ return { k:k, n: Math.min(me.games[k].n, PET.perGame) }; })
      .filter(function(x){ return x.n > 0; }).sort(function(a, b){ return b.n - a.n; });
    var t = 0; list.forEach(function(x){ t += x.n; });
    return { total:t, list:list };
  }
  function stageOf(c){ var s = 0; PET.stages.forEach(function(x, n){ if(c >= x.at) s = n; }); return s; }
  function drawPet(){
    var P = $("petP");
    if(!me){ P.innerHTML = '<p class="play-msg">連不上網路，等一下再試試。</p>'; return; }
    var C = candy(), code = LS.get("bz_code"), seenK = "bz_candy_" + code;
    var seen = parseInt(LS.get(seenK), 10);
    if(isNaN(seen)){ seen = C.total; LS.set(seenK, seen); }
    var fresh = Math.max(0, C.total - seen);
    var shown = seen > C.total ? C.total : seen;          // 被清掉紀錄時跟著變少
    var s = stageOf(shown), st = PET.stages[s], nx = PET.stages[s + 1];
    var name = (LS.get("bz_name") || "") ;
    var say = fresh ? "哇！有 " + fresh + " 顆新糖果，快餵我～" : C.total === 0 ? "肚子好餓…去闖關幫我拿糖果！" : nx ? "再 " + (nx.at - shown) + " 顆糖果，我就會進化喔！" : "我是最強的史萊姆國王！";
    P.innerHTML =
      '<div class="pet-room" id="petRoom"><div class="glow"></div><div class="pet-bubble" id="petSay">' + esc(say) + '</div>' +
      '<img class="pet-img" id="petImg" src="lobby-img/' + st.img + '.webp" alt="' + st.name + '">' +
      '<div class="pet-name">' + st.name + '<small>' + (name ? esc(name) + "的寵物・" : "") + '吃了 ' + shown + ' 顆糖果</small></div>' +
      '<button class="pet-feed" id="petFeed"' + (fresh ? "" : " disabled") + '>' + (fresh ? "餵牠 🍬×" + fresh : "沒有糖果了") + '</button></div>' +
      '<div class="pet-evo"><h4 id="petEvoH">' + (nx ? "再 " + (nx.at - shown) + " 顆糖果，就會進化！" : "已經是最終型態了！") + '</h4>' +
      '<div class="bar"><i id="petBar" style="width:' + (nx ? (shown - st.at) / (nx.at - st.at) * 100 : 100) + '%"></i></div>' +
      '<p>每個遊戲第一次過的關卡，一關 1 顆糖果（一個遊戲最多 ' + PET.perGame + ' 顆）。所有遊戲都算！</p>' +
      '<div class="stages">' + PET.stages.map(function(x, n){
        return '<div class="' + (n <= s ? (n === s ? "now" : "") : "lock") + '"><img src="lobby-img/' + x.img + '.webp" alt="">' + (n <= s ? x.name : "？？？") + '<small>' + x.at + ' 顆</small></div>';
      }).join("") + '</div></div>' +
      (C.list.length ? '<div class="pet-list"><h4>🍬 糖果從哪裡來</h4><ul>' + C.list.slice(0, 8).map(function(x){
        var i = info[x.k]; return '<li><span>' + esc(i ? gameName(i.g) : x.k) + '</span><span>' + x.n + ' 顆</span></li>';
      }).join("") + '</ul></div>' : '');
    $("petImg").onclick = function(){ hearts(2); };
    $("petFeed").onclick = function(){
      if(!fresh) return;
      var before = stageOf(shown);
      LS.set(seenK, C.total);
      var img = $("petImg"); img.classList.remove("eat"); void img.offsetWidth; img.classList.add("eat");
      hearts(Math.min(8, fresh + 2));
      var after = stageOf(C.total);
      setTimeout(function(){
        drawPet();
        var say = $("petSay");
        if(say) say.textContent = after > before ? "🎉 我進化成「" + PET.stages[after].name + "」了！" : "好好吃！謝謝你～";
        if(after > before) hearts(10);
      }, 950);
    };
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
  var GRADE_GAMES = {};
  Object.keys(info).forEach(function(k){ var g = info[k].g.grade; if(g) (GRADE_GAMES[g] = GRADE_GAMES[g] || []).push(k); });
  function loadWar(){
    Promise.all([rpc("lobby_war", { p_games: GRADE_GAMES, p_week: 0 }), rpc("lobby_war", { p_games: GRADE_GAMES, p_week: 1 }).catch(function(){ return null; })])
      .then(function(r){ war = r[0]; lastWar = r[1]; drawWar(); })
      .catch(function(){ war = null; drawWar(); });
  }
  var busy = false;
  function refresh(){
    var code = LS.get("bz_code");
    if(!code){ box.hidden = true; return; }
    box.hidden = false;
    if(busy) return; busy = true;
    rpc("lobby_me", { p_code: code }).then(function(r){
      me = r ? { klass: r.klass || "", games: r.games || {} } : { klass:"", games:{} };
    }).catch(function(){ me = null; }).then(function(){
      busy = false;
      loadWar(); drawPet();
    });
  }
  window.bzPlay = { refresh: refresh };
  document.addEventListener("visibilitychange", function(){ if(!document.hidden && LS.get("bz_code")) refresh(); });
  refresh();
})();
