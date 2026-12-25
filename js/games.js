/* 八個闖關遊戲：1 門口警衛、2 區域佈署、3 門禁權限大掃除、4 機房找碴、5 下班巡檢、6 值班 24 小時、7 證據配對、8 大魔王稽核戰 */
(function () {
  "use strict";
  var $ = PS.$, $$ = PS.$$, S = PS.S, esc = PS.esc, G, id, root, alive = 0, tm = 0;
  function mood(l, m) { return { w: l.w, t: l.t, m: m || l.m }; }
  function say(l, done) { PS.bubble($("#gsay"), l, done); }
  function ok() { PS.beep("ok"); say(PS.pick(PS_GAMES.fb.ok)); }
  function no() { PS.beep("no"); say(PS.pick(PS_GAMES.fb.no)); }

  function open(n, el) {
    id = n; G = PS_GAMES[n]; root = el; alive++; clearInterval(tm);
    el.innerHTML = '<section class="game g' + n + '"><div class="lhead"><a class="back" href="#home">課程地圖</a><h1><span class="pt">' + PS_LESSONS[n - 1].port + "</span>" + G.name + '</h1><a class="btn ghost" href="#ch' + n + '">回到課程</a></div><div id="gsay" class="say"></div><div id="gbody" class="gbody"></div></section>';
    $("#gbody").innerHTML = '<div class="how"><h2>怎麼玩</h2><p>' + G.how + "</p>" + (n === 8 ? '<div class="who2"><button data-p="F"><img alt="" src="assets/char/auditee-f.webp"><b>阿花</b><small>總務行政</small></button><button data-p="M"><img alt="" src="assets/char/auditee-m.webp"><b>阿發</b><small>機房與廠務</small></button></div>' : '<button class="btn red big" id="gstart">開始</button>') + (S.best[n] != null ? '<p class="note">最佳成績 ' + S.best[n] + " 分 " + PS.stars(S.stars[n] || 0) + "</p>" : "") + "</div>";
    PS.bubble($("#gsay"), G.intro);
    var run = { 1: g1, 2: g2, 3: g3, 4: g4, 5: g5, 6: g6, 7: g7, 8: g8 }[n]; G3.unmount();
    if (n === 8) $$(".who2 button").forEach(function (b) { b.onclick = function () { g8(b.dataset.p); }; });
    else $("#gstart").onclick = function () { run(); };
  }
  function close() { alive++; clearInterval(tm); }
  /* 結算：60 分一星、75 分二星、90 分三星 */
  function end(score, extra, line) {
    clearInterval(tm); score = Math.max(0, Math.min(100, Math.round(score))); var st = score >= 90 ? 3 : score >= 75 ? 2 : score >= 60 ? 1 : 0;
    S.best[id] = Math.max(S.best[id] || 0, score); S.stars[id] = Math.max(S.stars[id] || 0, st); if (st) S.lesson[id] = 1; PS.save();
    PS.beep(st ? "win" : "no"); say(line || (st === 3 ? PS_GAMES.fb.perfect : st ? PS_GAMES.fb.clear : PS_GAMES.fb.fail));
    $("#gbody").innerHTML = '<div class="result ' + (st ? "win" : "") + '">' + PS.stars(st) + "<h2>" + score + " 分</h2><p>" + (st ? (id < 8 ? "第 " + id + " 關過關，下一關已解鎖。" : "八關全破！可以參加課後測驗了。") : "60 分以上過關，再試一次吧。") + '</p><div class="row">' + (st ? '<a class="btn red" href="#' + (id < 8 ? "ch" + (id + 1) : "exam") + '">' + (id < 8 ? "前往第 " + (id + 1) + " 關" : "參加課後測驗") + "</a>" : "") + '<button class="btn ' + (st ? "ghost" : "red") + '" id="re">再玩一次</button><a class="btn ghost" href="#home">課程地圖</a></div></div>' + (extra || "");
    $("#re").onclick = function () { open(id, root); }; PS.into($("#gbody"));
  }
  function why(good, t, next, label) {
    var d = document.createElement("div"); d.className = "why " + (good ? "good" : "wrong"); d.innerHTML = "<b>" + (good ? "正確" : "不對") + "</b><p>" + esc(t) + '</p><button class="btn red">' + (label || "下一題") + "</button>";
    d.lastChild.onclick = next; return d;
  }

  /* 1 門口警衛 */
  function g1() {
    var q = PS.shuffle(G.cases), i = 0, right = 0, combo = 0, wait = false, left, my = alive;
    $("#gbody").innerHTML = '<div class="g1w"><div class="v3" id="gv"></div><aside><h3>門禁政策</h3><ol>' + G.policy.map(function (p) { return "<li>" + p + "</li>"; }).join("") + '</ol></aside></div><div class="pk" id="pk"></div>';
    G3.mount($("#gv"), "site"); G3.cue("manual"); next();
    function next() {
      if (my !== alive) return; if (i >= q.length) { document.onkeydown = null; return end(right / q.length * 100); }
      wait = false; left = 15; var p = q[i], sc = G3.current(); if (sc) sc.present();
      $("#pk").innerHTML = '<div class="meta"><span>來者 ' + (i + 1) + " / " + q.length + "</span><span>連對 " + combo + '</span></div><div class="bar"><i id="tb"></i></div><dl><div><dt>來者</dt><dd>' + p.s + "</dd></div><div><dt>要去哪裡</dt><dd>" + p.d + "</dd></div><div><dt>憑證與狀況</dt><dd>" + p.v + '</dd></div></dl><div class="row two"><button class="btn deny" data-a="0">攔下</button><button class="btn allow" data-a="1">放行</button></div>';
      $$("#pk [data-a]").forEach(function (b) { b.onclick = function () { judge(b.dataset.a === "1"); }; });
      clearInterval(tm); tm = setInterval(function () { if (my !== alive) return clearInterval(tm); left -= 0.1; var t = $("#tb"); if (t) t.style.width = Math.max(0, left / 15 * 100) + "%"; if (left <= 0) judge(null); }, 100);
    }
    function judge(a) {
      if (wait) return; wait = true; clearInterval(tm); var p = q[i], good = a === p.ok, sc = G3.current(); if (sc) sc.judge(a === null ? false : a, !p.ok);
      if (good) { right++; combo++; PS.beep("ok"); } else { combo = 0; PS.beep("no"); }
      $("#pk .two").remove(); $("#pk").appendChild(why(good, (a === null ? "時間到。" : "") + "應該" + (p.ok ? "放行" : "攔下") + "：" + p.why, function () { i++; next(); }, i === q.length - 1 ? "看結果" : "下一位")); $("#pk .btn").focus({ preventScroll: true });
    }
    document.onkeydown = function (e) { if (my !== alive) { document.onkeydown = null; return; } if (!wait && e.key === "ArrowLeft") { e.preventDefault(); judge(false); } if (!wait && e.key === "ArrowRight") { e.preventDefault(); judge(true); } };
  }

  /* 2 區域佈署 */
  function g2() {
    var place = {}, sel = null, items = PS.shuffle(G.items);
    $("#gbody").innerHTML = '<div class="zones">' + G.zones.map(function (z) { return '<button class="zone z-' + z[0] + '" data-z="' + z[0] + '"><b>' + z[1] + "</b><span></span></button>"; }).join("") + '</div><div class="tray" id="tray"></div><div class="row"><button class="btn red" id="atk" disabled>模擬入侵</button></div>';
    function draw() {
      $("#tray").innerHTML = items.filter(function (t) { return !place[t[0]]; }).map(chip).join("") || "<p>全部放好了。點區域裡的項目可以收回。</p>";
      $$(".zone").forEach(function (z) { z.lastChild.innerHTML = items.filter(function (t) { return place[t[0]] === z.dataset.z; }).map(chip).join(""); });
      $("#atk").disabled = Object.keys(place).length < items.length;
      $$(".chip").forEach(function (c) { c.ondragstart = function (e) { sel = c.dataset.i; e.dataTransfer.setData("text", sel); }; });
    }
    function chip(t) { return '<span class="chip' + (sel === t[0] ? " on" : "") + '" draggable="true" role="button" tabindex="0" data-i="' + t[0] + '">' + t[0] + "</span>"; }
    function put(z) { if (sel) { place[sel] = z; sel = null; PS.beep("tick"); draw(); } }
    $("#gbody").onclick = function (e) {
      var c = e.target.closest(".chip"), z = e.target.closest(".zone");
      if (c && !sel) { sel = c.dataset.i; if (place[sel]) delete place[sel]; draw(); } else if (c && !z) { sel = sel === c.dataset.i ? null : c.dataset.i; draw(); } else if (z) put(z.dataset.z);
    };
    $("#gbody").onkeydown = function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("chip")) { e.preventDefault(); e.target.click(); } };
    $$(".zone").forEach(function (z) { z.ondragover = function (e) { e.preventDefault(); }; z.ondrop = function (e) { e.preventDefault(); put(z.dataset.z); }; });
    draw();
    $("#atk").onclick = function (e) {
      e.stopPropagation(); $("#gbody").onclick = null; var bad = items.filter(function (t) { return place[t[0]] !== t[1]; }), nm = {}; G.zones.forEach(function (z) { nm[z[0]] = z[1]; });
      var list = '<div class="rev"><h3>逐項檢討</h3><ul>' + items.map(function (t) { var g = place[t[0]] === t[1]; return '<li class="' + (g ? "good" : "wrong") + '"><b>' + t[0] + "：" + nm[t[1]] + "</b><p>" + (g ? "" : "你放在「" + nm[place[t[0]]] + "」。") + t[2] + "</p></li>"; }).join("") + "</ul></div>";
      $("#gbody").innerHTML = '<div class="v3 tall" id="gv"></div><p class="banner ' + (bad.length ? "bad" : "good") + '">' + (bad.length ? G.bad.replace("{n}", bad.length) : G.good) + "</p>";
      G3.mount($("#gv"), "site"); G3.cue(bad.length > 2 ? "intrude" : "secure"); G3.spots(["gate", "lobby", "dc", "dock", "plant"]); PS.beep(bad.length ? "no" : "ok"); var my = alive;
      setTimeout(function () { if (my === alive) end(100 - bad.length * 10, list); }, 6000);
    };
  }

  /* 3 門禁權限大掃除 */
  function g3() {
    var q = PS.shuffle(G.rules), i = 0, right = 0, log = []; show();
    function show() {
      var r = q[i]; $("#gbody").innerHTML = '<div class="g5w"><div class="card"><div class="meta"><span>權限 ' + (i + 1) + " / " + q.length + "</span><span>判斷正確 " + right + "</span></div><h2>" + r.r + '</h2><ul class="facts">' + r.m.map(function (m) { return "<li>" + m + "</li>"; }).join("") + '</ul><div class="acts">' + G.acts.map(function (a) { return '<button data-a="' + a[0] + '">' + a[1] + "</button>"; }).join("") + '</div></div><aside><h3>門禁管理規定摘要</h3><ol>' + G.policy.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ol></aside></div>";
      $$(".acts button").forEach(function (b) { b.onclick = function () {
        var g = b.dataset.a === r.a, nm = G.acts.filter(function (a) { return a[0] === r.a; })[0][1]; if (g) { right++; ok(); } else no(); log.push([r.r, nm, g]);
        $$(".acts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", x.dataset.a === r.a); x.classList.toggle("wrong", x === b && !g); });
        $(".card").appendChild(why(g, "建議處置：" + nm + "。" + r.why, function () { i++; i < q.length ? show() : done(); }, i === q.length - 1 ? "產生審查報告" : "下一筆權限"));
      }; });
    }
    function done() { end(right / q.length * 100, '<div class="rev"><h3>門禁權限審查報告</h3><div class="scroll"><table><thead><tr><th>權限</th><th>建議處置</th><th>你的判斷</th></tr></thead><tbody>' + log.map(function (l) { return "<tr><td>" + l[0] + "</td><td>" + l[1] + "</td><td>" + (l[2] ? "正確" : "需複習") + "</td></tr>"; }).join("") + '</tbody></table></div><p class="note">真實的審查報告還要有：區域負責人的回覆、處理人、完成日期與主管簽核。</p></div>'); }
  }

  /* 4 機房找碴：在 3D 機房點出正確的位置 */
  function g4() {
    var i = 0, miss = 0, busy = false, SP = PS_SPOTS.dc;
    $("#gbody").innerHTML = '<div class="v3 tall" id="gv"></div><div class="ports wide" id="pb"></div><div class="task" id="task"></div>';
    G3.mount($("#gv"), "dc", hit); G3.cue("mess"); G3.spots(true);
    $("#pb").innerHTML = Object.keys(SP).map(function (k) { return '<button data-k="' + k + '">' + SP[k][0] + "</button>"; }).join("");
    $("#pb").onclick = function (e) { var b = e.target.closest("button"); if (b) hit(b.dataset.k); }; show();
    function show() { var t = G.tasks[i]; busy = false; G3.spots(true); $("#task").innerHTML = '<div class="meta"><span>任務 ' + (i + 1) + " / " + G.tasks.length + "</span><span>點錯 " + miss + ' 次</span></div><p class="q">' + t.q + '</p><p class="note">點 3D 機房裡的標籤，或點上方的名稱按鈕。可以拖曳旋轉畫面。</p>'; }
    function hit(k) {
      if (busy || !SP[k]) return; var t = G.tasks[i];
      if (t.a.indexOf(k) < 0) { miss++; no(); $("#task .note").textContent = "這是「" + SP[k][0] + "」：" + SP[k][1] + " 再找找看。"; return; }
      busy = true; G3.spots(true, k); PS.beep("ok");
      $("#task").appendChild(why(true, t.why, function () { i++; i < G.tasks.length ? show() : end(100 - miss * 6); }, i === G.tasks.length - 1 ? "完成巡查" : "下一個任務")); PS.into($("#task"));
    }
  }

  /* 5 下班巡檢：走一圈辦公室，判斷每個巡檢點有沒有問題 */
  function g5() {
    var q = G.stops, i = 0, right = 0, wait = false, my = alive;
    $("#gbody").innerHTML = '<div class="g1w"><div class="v3" id="gv"></div><aside><h3>巡檢重點</h3><ol><li>桌面與螢幕有沒有淨空</li><li>列印文件與廢紙怎麼處理</li><li>櫃子上鎖、鑰匙歸位</li><li>會議室有沒有留下資料</li><li>門有關好、訪客已離開</li></ol></aside></div><div class="pk" id="pk"></div>';
    G3.mount($("#gv"), "office"); next();
    function next() {
      if (my !== alive) return; if (i >= q.length) return end(right / q.length * 100);
      wait = false; var p = q[i]; G3.cue(p.v); G3.spots([p.sp]);
      $("#pk").innerHTML = '<div class="meta"><span>巡檢點 ' + (i + 1) + " / " + q.length + "：" + PS_SPOTS.office[p.sp][0] + "</span><span>判斷正確 " + right + '</span></div><p class="q">' + p.see + '</p><div class="row two"><button class="btn deny" data-a="1">有問題</button><button class="btn allow" data-a="0">沒問題</button></div>';
      $$("#pk [data-a]").forEach(function (b) { b.onclick = function () { judge(b.dataset.a === "1"); }; });
    }
    function judge(a) {
      if (wait) return; wait = true; var p = q[i], good = a === !!p.bad; if (good) { right++; PS.beep("ok"); } else PS.beep("no"); G3.spots([p.sp], p.sp);
      $("#pk .two").remove(); $("#pk").appendChild(why(good, (p.bad ? "這裡有問題：" : "這裡沒問題：") + p.why, function () { i++; next(); }, i === q.length - 1 ? "看結果" : "下一個巡檢點")); $("#pk .btn").focus({ preventScroll: true });
    }
  }

  /* 6 值班 24 小時 */
  function g6() {
    var i = 0, m = [50, 50, 50], N = ["安全", "可用性", "稽核軌跡"], good = 0; show();
    function meters() { return '<ul class="meters">' + N.map(function (n, k) { return "<li><span>" + n + "</span><b>" + m[k] + '</b><i style="--v:' + m[k] + '%"></i></li>'; }).join("") + "</ul>"; }
    function show() {
      var e = G.events[i]; $("#gbody").innerHTML = '<div class="shift">' + meters() + '<div class="clock">' + e.h + '</div><div class="opts">' + PS.shuffle(e.o.map(function (o, k) { return '<button data-k="' + k + '">' + o[0] + "</button>"; })).join("") + "</div></div>"; say(e.e);
      $$(".opts button").forEach(function (b) { b.onclick = function () {
        var o = e.o[+b.dataset.k], best = e.o.reduce(function (a, x) { return x[1][0] + x[1][1] + x[1][2] > a[1][0] + a[1][1] + a[1][2] ? x : a; }), g = o === best; if (g) good++; m = m.map(function (v, k) { return Math.max(0, Math.min(100, v + o[1][k])); });
        PS.beep(g ? "ok" : "no"); $(".meters").outerHTML = meters(); $$(".opts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", e.o[+x.dataset.k] === best); }); if (!g) b.classList.add("wrong");
        $(".shift").appendChild(why(g, o[2], function () { i++; i < G.events.length ? show() : end((good / G.events.length) * 70 + (m[0] + m[1] + m[2]) / 10, '<div class="rev">' + meters() + "</div>"); }, i === G.events.length - 1 ? "交班" : "下一個時段"));
      }; });
    }
  }

  /* 7 證據配對 */
  function g7() {
    var i = 0, sum = 0; show();
    function show() {
      var r = G.rounds[i], sel = {}; say(r.q);
      $("#gbody").innerHTML = '<div class="case"><div class="meta"><span>要求 ' + (i + 1) + " / " + G.rounds.length + "</span><span>" + r.c + '</span></div><h2>' + r.q.t + '</h2><div class="evs">' + PS.shuffle(r.e.map(function (e, k) { return '<button data-k="' + k + '" aria-pressed="false">' + e[0] + "</button>"; })).join("") + '</div><div class="row"><button class="btn red" id="give" disabled>提交證據</button></div></div>';
      $$(".evs button").forEach(function (b) { b.onclick = function () { var k = b.dataset.k; sel[k] = !sel[k]; b.setAttribute("aria-pressed", sel[k]); PS.beep("tick"); $("#give").disabled = !Object.keys(sel).some(function (x) { return sel[x]; }); }; });
      $("#give").onclick = function () {
        var err = 0; $$(".evs button").forEach(function (b) { var e = r.e[+b.dataset.k], c = !!sel[b.dataset.k]; b.disabled = true; if (e[1]) b.classList.add("good"); else if (c) b.classList.add("wrong"); if (!!e[1] !== c) err++; });
        sum += Math.max(0, 100 - err * 34); $("#give").parentNode.remove(); if (err) no(); else ok(); $(".case").appendChild(why(!err, (err ? "綠框的三項才是有效證據。" : "") + r.why, function () { i++; i < G.rounds.length ? show() : end(sum / G.rounds.length); }, i === G.rounds.length - 1 ? "看結果" : "下一個要求"));
      };
    }
  }

  /* 8 大魔王稽核戰 */
  var LV = ["無稽核發現", "觀察事項", "次要不符合", "重大不符合"];
  function g8(p) {
    var i = 0, hp = 100, find = [], step = 100 / G.qs.length; PS.bubble($("#gsay"), G.hello[p], show); show(true);
    function arena() { return '<div class="arena"><figure><img alt="受稽人員" src="' + PS.WHO[p].img() + '"><figcaption>' + (p === "F" ? "阿花" : "阿發") + '</figcaption></figure><div class="hp"><b>大魔王的疑慮</b><span><i style="width:' + hp + '%"></i></span><em>' + Math.round(hp) + '</em></div><figure class="dv"><img alt="大魔王稽核員" src="assets/char/devil.webp"><figcaption>大魔王</figcaption></figure></div>'; }
    function show(hold) {
      if (hold === true) { $("#gbody").innerHTML = arena() + '<div class="row"><button class="btn red" id="go8">迎接第一題</button></div>'; $("#go8").onclick = function () { show(); }; return; }
      if ($("#go8") || i || !$(".case")) draw();
    }
    function draw() {
      var q = G.qs[i]; say(q.q); var body = q.type === "rows"
        ? '<div class="scroll"><table class="pickt"><thead><tr><th>選</th>' + q.head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + q.rows.map(function (r, k) { return '<tr><td><input type="checkbox" id="rw' + k + '" aria-label="標示 ' + r[0] + ' 有問題"></td>' + r.slice(0, 7).map(function (c, j) { return '<td data-l="' + q.head[j] + '">' + c + "</td>"; }).join("") + "</tr>"; }).join("") + '</tbody></table></div><p class="note">' + (q.note || "") + '</p><div class="row"><button class="btn red" id="give">指出問題</button></div>'
        : '<div class="opts">' + PS.shuffle(q.o.map(function (o, k) { return '<button data-k="' + k + '">' + o[0] + "</button>"; })).join("") + "</div>";
      $("#gbody").innerHTML = arena() + '<div class="case"><div class="meta"><span>第 ' + (i + 1) + " / " + G.qs.length + " 題</span><span>" + q.c + "</span></div><h2>" + q.q.t + "</h2>" + body + "</div>";
      if (q.type === "rows") {
        $$(".pickt tbody tr").forEach(function (tr) { tr.onclick = function (e) { var c = $("input", tr); if (e.target !== c) c.checked = !c.checked; tr.classList.toggle("on", c.checked); }; });
        $("#give").onclick = function () { var hit = 0, fa = 0, need = 0; q.rows.forEach(function (r, k) { var c = $("#rw" + k).checked; if (r[7]) need++; if (r[7] && c) hit++; if (!r[7] && c) fa++; $("#rw" + k).disabled = true; $$(".pickt tbody tr")[k].className = r[7] ? "bad" : ""; }); var lv = hit === need && !fa ? 0 : hit >= need - 1 && fa <= 1 ? 1 : 2; res(lv, lv === 0, q.why, q.res[lv]); };
      } else $$(".opts button").forEach(function (b) { b.onclick = function () {
        var o = q.o[+b.dataset.k], bi = q.best || 0, g = +b.dataset.k === bi; $$(".opts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", +x.dataset.k === bi); }); if (!g) b.classList.add("wrong"); res(o[1], g, "", o[2]);
      }; });
    }
    function res(lv, best, w, text) {
      var q = G.qs[i]; find.push({ c: q.c, lv: lv, t: text, tip: q.tip.t, best: best }); hp = Math.max(0, hp - (best ? step : lv === 1 ? step * 0.6 : lv === 2 ? step * 0.2 : 0));
      $(".hp i").style.width = hp + "%"; $(".hp em").textContent = Math.round(hp); $(".dv").classList.add(best ? "hurt" : "mad"); PS.beep(best ? "ok" : "no");
      var d = document.createElement("div"); d.className = "why " + (best ? "good" : "wrong"); d.innerHTML = "<b>判定：" + LV[lv] + "</b><p>" + (w ? w + "<br>" : "") + "稽核敘述：" + text + '</p><p class="tip">Allan 提醒：' + q.tip.t + '</p><button class="btn red">' + (i === G.qs.length - 1 ? "結束會議" : "下一題") + "</button>"; $(".case").appendChild(d); PS.into(d);
      var cur = i; d.querySelector(".btn").onclick = next; say(G.say[lv], function () { if (i === cur && $(".case .why")) say(q.tip); });
    }
    function next() { i++; if (i < G.qs.length) return draw(); var cnt = [0, 0, 0, 0]; find.forEach(function (f) { cnt[f.lv]++; }); var sc = 100 - hp, maj = cnt[3];
      if (maj) sc = Math.min(sc, 74); end(sc, '<div class="rev report"><h3>稽核發現報告</h3><ul class="cnt">' + LV.map(function (n, k) { return '<li class="l' + k + '"><b>' + cnt[k] + "</b>" + n + "</li>"; }).join("") + '</ul><div class="scroll"><table class="stack"><thead><tr><th>條款／控制項</th><th>判定</th><th>稽核敘述</th><th>建議</th></tr></thead><tbody>' + find.map(function (f) { return '<tr><td data-l="條款">' + f.c + '</td><td data-l="判定"><b class="lv l' + f.lv + '">' + LV[f.lv] + '</b></td><td data-l="敘述">' + f.t + '</td><td data-l="建議">' + f.tip + "</td></tr>"; }).join("") + '</tbody></table></div><p class="note">情境與公司皆為虛構。有重大不符合時最多一顆星；實際判定依驗證機構規定及稽核員專業判斷。</p></div>', sc >= 85 && !maj ? G.end.good : sc >= 60 ? G.end.mid : G.end.bad); }
  }
  window.Games = { open: open, close: close };
})();
