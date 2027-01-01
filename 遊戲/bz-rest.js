/* 遊戲書房：連續玩 20 分鐘 → 休息 1 小時（所有遊戲合計，跟著代碼走）
   遊戲頁面：<script src="../bz-rest.js"></script>（每 30 秒回報一次，畫面看得到才算時間）
   大廳：<script src="./bz-rest.js" data-lobby></script>（不算時間，只在休息時蓋上休息畫面）
   時間到了不會馬上中斷：先提醒「這一關玩完就休息」，關卡結束（bzLog）時才開始休息；最多再多 3 分鐘。
   規則和分鐘數在資料庫 rest_config（主任室可以改、可以關掉）。老師代碼不受限制。 */
(function(){
  var U = "https://wbxpqyrkgdaqvtsmijoe.supabase.co/rest/v1/rpc/";
  var K = "sb_publishable_04ZnsTSBxbREalRf2NWfeA_L1rzM9V4";
  var me = document.currentScript;
  var LOBBY = !!(me && me.hasAttribute("data-lobby"));
  var BASE = me ? me.src.replace(/bz-rest\.js.*$/, "") : (LOBBY ? "./" : "../");
  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function put(k, v){ try{ if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} }
  function rpc(fn, args, keep){
    return fetch(U + fn, { method:"POST", keepalive: !!keep, headers:{ apikey:K, "Content-Type":"application/json" }, body: JSON.stringify(args) })
      .then(function(r){ return r.ok ? r.json() : null; });
  }
  var code = get("bz_code"), state = null, over = false, restUntil = 0, busy = false;
  function key(){ return "bz_rest_" + (code || ""); }

  /* ---------- 樣式 ---------- */
  var css = document.createElement("style");
  css.textContent =
    ".bzr-pill{position:fixed;z-index:2147483600;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translateX(-50%);max-width:calc(100vw - 24px);" +
    "background:#FFF7E0;color:#5B3A00;border:2px solid #F5B82E;border-radius:999px;padding:8px 16px;font:700 15px/1.4 'jf-openhuninn','PingFang TC','Noto Sans TC',sans-serif;" +
    "box-shadow:0 8px 20px -8px rgba(0,0,0,.35);display:block;white-space:nowrap;text-align:center;pointer-events:none;animation:bzrIn .35s ease-out;box-sizing:border-box;margin:0;width:auto;height:auto}" +
    ".bzr-pill *{font:inherit;color:inherit;display:inline;margin:0;padding:0;background:none;border:0}" +
    ".bzr-pill.red{background:#FFECEC;color:#9B1C1C;border-color:#F26B6B}" +
    ".bzr-pill b{font-variant-numeric:tabular-nums;font-weight:800}" +
    "@keyframes bzrIn{from{opacity:0;transform:translate(-50%,-14px)}to{opacity:1;transform:translate(-50%,0)}}" +
    ".bzr-over{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:20px;" +
    "background:radial-gradient(circle at 50% 30%,#5B6CFF 0%,#3B2F9E 60%,#231C63 100%);color:#fff;font-family:'jf-openhuninn','PingFang TC','Noto Sans TC',sans-serif;text-align:center;overflow:auto}" +
    ".bzr-box{max-width:420px;width:100%}" +
    ".bzr-pet{width:150px;height:150px;object-fit:contain;margin:0 auto 6px;display:block;animation:bzrSleep 3s ease-in-out infinite;filter:drop-shadow(0 10px 14px rgba(0,0,0,.35))}" +
    "@keyframes bzrSleep{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(6px) scale(1.03,.97)}}" +
    ".bzr-z{font:800 26px/1 sans-serif;color:#C9D2FF;letter-spacing:4px;height:26px;animation:bzrZ 2.4s ease-in-out infinite}" +
    "@keyframes bzrZ{0%{opacity:0;transform:translate(-10px,10px)}50%{opacity:1}100%{opacity:0;transform:translate(14px,-12px)}}" +
    ".bzr-over *{box-sizing:border-box;text-shadow:none}" +
    ".bzr-over h2{color:#fff;font-size:28px;margin:6px 0 8px;font-weight:800}" +
    ".bzr-over p{font-size:17px;line-height:1.6;margin:0 0 14px;color:#E4E8FF}" +
    ".bzr-time{display:inline-block;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.35);border-radius:18px;padding:10px 22px;margin:4px 0 16px}" +
    ".bzr-time small{display:block;font-size:14px;color:#C9D2FF}" +
    ".bzr-time b{color:#fff;font-size:44px;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:2px}" +
    ".bzr-tips{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:0 0 18px;padding:0;list-style:none}" +
    ".bzr-tips li{background:#fff;color:#3B2F9E;border-radius:14px;padding:8px 12px;font-size:15px;font-weight:700}" +
    ".bzr-over .bzr-sw{background:transparent;border:0;box-shadow:none;width:auto;height:auto;margin:0;border-radius:0;color:#C9D2FF;font:inherit;font-size:14px;text-decoration:underline;cursor:pointer;padding:8px}";
  (document.head || document.documentElement).appendChild(css);

  /* ---------- 小提醒條 ---------- */
  var pill = null;
  function showPill(html, red){
    if(!document.body) return;
    if(!pill){ pill = document.createElement("div"); pill.className = "bzr-pill"; pill.setAttribute("role", "status"); document.body.appendChild(pill); }
    pill.className = "bzr-pill" + (red ? " red" : "");
    pill.innerHTML = html;
  }
  function hidePill(){ if(pill){ pill.remove(); pill = null; } }

  /* ---------- 休息畫面 ---------- */
  var ov = null, ovTimer = null;
  function pet(){
    var st = 0; try{ st = parseInt(get("bz_pet3_stage_" + code) || "0", 10) || 0; }catch(e){}
    var map = [0, 1, 4, 2, 5, 6, 7, 3];
    return BASE + "lobby-img/pet" + (map[st] == null ? 0 : map[st]) + ".webp";
  }
  function fmt(s){ s = Math.max(0, Math.ceil(s)); var m = Math.floor(s / 60), x = s % 60; return m + ":" + (x < 10 ? "0" : "") + x; }
  function showRest(until, playMin){
    restUntil = until; put(key(), String(until)); hidePill();
    if(!document.body){ document.addEventListener("DOMContentLoaded", function(){ showRest(until, playMin); }); return; }
    if(!ov){
      ov = document.createElement("div"); ov.className = "bzr-over"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
      ov.innerHTML = '<div class="bzr-box"><div class="bzr-z">z z z</div><img class="bzr-pet" alt="" src="' + pet() + '" onerror="this.style.visibility=\'hidden\'">' +
        '<h2>休息時間到囉！</h2><p class="bzr-msg"></p>' +
        '<div class="bzr-time"><small>再等一下就可以再玩</small><b class="bzr-left">--:--</b></div>' +
        '<ul class="bzr-tips"><li>👀 看看遠方</li><li>💧 喝口水</li><li>🤸 起來動一動</li></ul>' +
        '<button type="button" class="bzr-sw">不是我，換別人玩</button></div>';
      document.body.appendChild(ov);
      ov.querySelector(".bzr-sw").addEventListener("click", function(){
        ["bz_code", "bz_name", "yb_name"].forEach(function(k){ put(k, null); });
        location.href = LOBBY ? location.pathname : BASE + "index.html";
      });
      try{ document.documentElement.style.overflow = "hidden"; }catch(e){}
    }
    if(playMin) put("bz_rest_min", String(playMin));
    var pm = ov.querySelector(".bzr-msg"); if(pm) pm.innerHTML = "你已經連續玩了 " + (playMin || get("bz_rest_min") || 20) + " 分鐘，<br>讓眼睛和身體休息一下吧！";
    tickOv();
    clearInterval(ovTimer); ovTimer = setInterval(tickOv, 1000);
  }
  function tickOv(){
    var left = (restUntil - Date.now()) / 1000;
    var el = ov && ov.querySelector(".bzr-left"); if(el) el.textContent = fmt(left);
    if(left <= 0 && !busy){ clearInterval(ovTimer); check(!LOBBY); }
  }
  function hideRest(){
    put(key(), null); restUntil = 0;
    if(ov){ ov.remove(); ov = null; clearInterval(ovTimer); try{ document.documentElement.style.overflow = ""; }catch(e){} }
  }

  /* ---------- 跟伺服器對時間 ---------- */
  function apply(r){
    if(!r) return;
    state = r;
    if(!r.on || !r.rest){ if(ov || restUntil) hideRest(); }
    if(!r.on){ hidePill(); over = false; return; }
    if(r.rest){ showRest(Date.now() + r.left * 1000, r.play_min); return; }
    over = !!r.over;
    if(LOBBY) return;
    if(over){
      showPill('⏰ 時間到！這一關玩完就休息' + (r.grace_left != null ? '（<b>' + fmt(r.grace_left) + '</b>）' : ''), true);
    } else if(r.left <= 120){
      showPill('⏳ 再玩 <b>' + Math.max(1, Math.ceil(r.left / 60)) + '</b> 分鐘就要休息囉');
    } else hidePill();
  }
  function check(count){
    code = get("bz_code");
    if(!code){ hideRest(); hidePill(); return Promise.resolve(); }
    busy = true;
    return rpc("play_tick", { p_code: code, p_count: !!count })
      .then(apply).catch(function(){}).then(function(){ busy = false; });
  }

  /* 一打開就先看有沒有在休息（離線或還沒問到伺服器時也擋住） */
  if(code){ var saved = parseInt(get(key()) || "0", 10); if(saved > Date.now()) showRest(saved, 0); }

  if(LOBBY){
    /* 大廳：登入換人時馬上檢查；平常每分鐘看一次 */
    check(false);
    setInterval(function(){ if(get("bz_code") !== code) check(false); }, 1500);
    setInterval(function(){ if(!document.hidden) check(false); }, 60000);
    document.addEventListener("visibilitychange", function(){ if(!document.hidden) check(false); });
    return;
  }

  /* 遊戲：畫面看得到才計時，每 30 秒回報 */
  setTimeout(function(){ check(true); }, 1000);
  setInterval(function(){ if(!document.hidden && !ov) check(true); }, 30000);
  document.addEventListener("visibilitychange", function(){ if(!document.hidden) check(true); });

  /* 關卡結束（bzLog）時，如果時間已經到了，等成績畫面看一下再休息 */
  function wrapLog(){
    if(typeof window.bzLog !== "function" || window.bzLog.bzRest) return;
    var orig = window.bzLog;
    window.bzLog = function(){
      var p = orig.apply(this, arguments);
      if(over && code && !ov){
        setTimeout(function(){
          rpc("play_rest", { p_code: code }).then(apply).catch(function(){});
        }, 4000);
      }
      return p;
    };
    window.bzLog.bzRest = true;
  }
  wrapLog();
  document.addEventListener("DOMContentLoaded", wrapLog);
  addEventListener("load", wrapLog);
})();
