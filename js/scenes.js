/* 四個 3D 場景：site 廠區全景、office 辦公室、dc 機房、equip 設備管理區 */
(function () {
  "use strict";
  var T = window.THREE, K = G3.k, mat = K.mat, add = K.add, B = K.B, R = K.R, C = K.C, tex = K.tex, tube = K.tube;
  var RED = "#d63a1e", GREEN = "#1f9d55", YEL = "#ffc414", INK = "#20262e", BLUE = "#2f6fde", ORG = "#e08b1e", SKIN = "#f0c39a";
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function ease(cur, to, dt, k) { return cur + (to - cur) * Math.min(1, dt * (k || 3)); }
  function basic(c, o) { return new T.MeshBasicMaterial(Object.assign({ color: c }, o || {})); }
  function lit(map, o) { return new T.MeshStandardMaterial(Object.assign({ map: map, roughness: 0.6 }, o || {})); }
  function glow(map, k) { return new T.MeshStandardMaterial({ map: map, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: k || 0.35, roughness: 0.4 }); }
  function spotsOf(scene, pos) {
    return Object.keys(PS_SPOTS[scene]).filter(function (id) { return pos[id]; }).map(function (id) {
      var p = pos[id]; return { id: id, label: PS_SPOTS[scene][id][0], pos: V(p[0], p[1], p[2]), on: false };
    });
  }
  function flat(parent, w, d, m, x, y, z) { var p = add(parent, new T.PlaneGeometry(w, d), m, x, y, z, true); p.rotation.x = -Math.PI / 2; return p; }
  /* 走動的人：顏色代表身分 */
  function walker(parent, color, k) {
    var g = new T.Group(); parent.add(g);
    add(g, new T.CapsuleGeometry(0.2, 0.5, 6, 14), mat(color, { roughness: 0.45 }), 0, 1.02, 0);
    add(g, new T.SphereGeometry(0.17, 20, 16), SKIN, 0, 1.64, 0);
    add(g, C(0.08, 0.72), "#3a4350", -0.1, 0.38, 0); add(g, C(0.08, 0.72), "#3a4350", 0.1, 0.38, 0);
    g.scale.setScalar(k || 1); return g;
  }
  /* 沿路徑前進；回傳是否抵達終點 */
  function follow(o, dt) {
    var q = o.pts[o.i + 1]; if (!q) return true;
    var d = q.clone().sub(o.g.position), L = d.length(), st = dt * (o.v || 2.4);
    if (L <= st) { o.g.position.copy(q); o.i++; return o.i >= o.pts.length - 1; }
    o.g.position.add(d.multiplyScalar(st / L)); o.g.rotation.y = Math.atan2(d.x, d.z); o.g.position.y = Math.abs(Math.sin((o.ph = (o.ph || 0) + dt * 9))) * 0.05; return false;
  }
  function tree(s, x, z, k) { k = k || 1; add(s, C(0.12 * k, 0.9 * k, 8), "#7a5a3a", x, 0.45 * k, z); var l = add(s, new T.SphereGeometry(0.75 * k, 12, 10), "#2e8b57", x, 1.5 * k, z); l.scale.y = 1.25; }
  function plant(s, x, z) { add(s, C(0.22, 0.42), "#f4f5f6", x, 0.21, z); for (var i = 0; i < 6; i++) { var l = add(s, new T.SphereGeometry(0.22, 10, 8), "#2e8b57", x + Math.cos(i) * 0.18, 0.66 + i * 0.09, z + Math.sin(i * 2) * 0.18); l.scale.set(1, 1.3, 1); } }
  function cam(s, x, y, z, ry) { var g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; s.add(g); add(g, C(0.12, 0.05), "#f7f8f8", 0, 0, 0); add(g, new T.SphereGeometry(0.1, 20, 12), mat("#111418", { roughness: 0.1 }), 0, -0.06, 0.02); return g; }

  /* ── 貼圖 ── */
  var TX = null;
  function faces() {
    if (TX) return TX;
    function led(c, x, y, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
    var F = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";
    TX = {
      server: tex(512, 96, function (c, w, h) {
        c.fillStyle = "#2a3038"; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 8; i++) { c.fillStyle = "#171b20"; c.fillRect(20 + i * 50, 12, 44, 72); c.fillStyle = "#4a525d"; c.fillRect(24 + i * 50, 16, 36, 8); led(c, 30 + i * 50, 76, "#35e07f"); }
        c.fillStyle = "#14181c"; c.fillRect(428, 12, 70, 72); led(c, 446, 30, "#4aa8ff"); led(c, 466, 30, "#35e07f");
      }),
      sw: tex(512, 48, function (c, w, h) {
        c.fillStyle = "#3b444f"; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 24; i++) { c.fillStyle = "#0e1114"; c.fillRect(24 + i * 17 + (i > 11 ? 10 : 0), 8, 14, 14); c.fillRect(24 + i * 17 + (i > 11 ? 10 : 0), 26, 14, 14); c.fillStyle = i * 7 % 10 < 7 ? "#35e07f" : "#ffc414"; c.fillRect(28 + i * 17 + (i > 11 ? 10 : 0), 23, 4, 2); }
      }),
      patch: tex(512, 48, function (c, w, h) { c.fillStyle = "#d5dadd"; c.fillRect(0, 0, w, h); for (var i = 0; i < 24; i++) { c.fillStyle = "#222"; c.fillRect(14 + i * 20, 18, 14, 16); c.fillStyle = "#fff"; c.fillRect(14 + i * 20, 6, 14, 8); } }),
      ups: tex(512, 96, function (c, w, h) { c.fillStyle = "#15191d"; c.fillRect(0, 0, w, h); c.fillStyle = "#0b2f44"; c.fillRect(196, 20, 120, 54); c.fillStyle = "#7fe3ff"; c.font = "700 22px Arial"; c.fillText("UPS 100%", 206, 54); c.fillStyle = "#2a3038"; for (var i = 0; i < 9; i++) { c.fillRect(20 + i * 18, 18, 8, 60); c.fillRect(340 + i * 18, 18, 8, 60); } }),
      blank: tex(64, 16, function (c, w, h) { c.fillStyle = "#1c2127"; c.fillRect(0, 0, w, h); c.fillStyle = "#12161a"; for (var i = 0; i < 6; i++) c.fillRect(6 + i * 9, 4, 5, 8); }),
      screen: tex(256, 160, function (c, w, h) { c.fillStyle = "#eef6ff"; c.fillRect(0, 0, w, h); c.fillStyle = BLUE; c.fillRect(0, 0, w, 22); c.fillStyle = "#b7cbe6"; for (var i = 0; i < 5; i++) c.fillRect(14, 38 + i * 22, 90 + (i * 37) % 60, 10); c.fillStyle = "#1f9d55"; [40, 70, 55, 90, 76].forEach(function (v, i) { c.fillRect(170 + i * 15, 145 - v, 10, v); }); }),
      lock: tex(256, 160, function (c, w, h) { c.fillStyle = "#1c2a4a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#fff"; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, 62, 22, Math.PI, 0); c.stroke(); c.fillStyle = "#fff"; c.fillRect(w / 2 - 34, 62, 68, 50); c.fillStyle = "#1c2a4a"; c.beginPath(); c.arc(w / 2, 86, 8, 0, 7); c.fill(); }),
      secret: tex(256, 160, function (c, w, h) { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = RED; c.fillRect(0, 0, w, 26); c.fillStyle = "#fff"; c.font = "900 18px " + F; c.fillText("客戶報價單　機密", 10, 20); c.fillStyle = "#39414b"; for (var i = 0; i < 6; i++) { c.fillRect(12, 40 + i * 19, 120 + (i * 53) % 90, 8); c.fillRect(190, 40 + i * 19, 50, 8); } }),
      board: tex(512, 256, function (c, w, h) { c.fillStyle = "#fdfdfd"; c.fillRect(0, 0, w, h); c.fillStyle = "#1c2a4a"; c.font = "900 34px " + F; c.fillText("新產品報價 Q1", 24, 50); c.font = "700 26px " + F; c.fillStyle = RED; c.fillText("底價 NT$ 1,280 萬", 24, 98); c.fillStyle = "#1f9d55"; c.fillText("客戶：○○電子", 24, 140); c.strokeStyle = "#2f6fde"; c.lineWidth = 5; c.beginPath(); c.moveTo(300, 210); c.lineTo(350, 150); c.lineTo(400, 180); c.lineTo(470, 90); c.stroke(); c.strokeRect(24, 170, 220, 60); c.fillStyle = "#1c2a4a"; c.fillText("交期 3/15", 40, 210); }),
      tag: tex(400, 200, function (c, w, h) { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#14171c"; c.font = "900 40px " + F; c.fillText("資產編號", 20, 54); c.font = "900 46px Arial"; c.fillText("IT-SV-0042", 20, 108); for (var i = 0; i < 60; i++) c.fillRect(20 + i * 6, 128, i * 7 % 4 + 1, 54); }),
      wipe: tex(256, 160, function (c, w, h) { c.fillStyle = "#0e1a2b"; c.fillRect(0, 0, w, h); c.fillStyle = "#7fe3ff"; c.font = "700 20px " + F; c.fillText("資料抹除中 3 / 3", 16, 40); c.fillStyle = "#24364f"; c.fillRect(16, 60, 224, 22); c.fillStyle = "#35e07f"; c.fillRect(16, 60, 170, 22); c.fillStyle = "#fff"; c.font = "400 15px Arial"; c.fillText("S/N WD-8842K1   76%", 16, 112); c.fillText("Verify: pending", 16, 136); }),
      form: tex(256, 340, function (c, w, h) { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#14171c"; c.font = "900 26px " + F; c.fillText("攜出放行單", 60, 40); c.strokeStyle = "#39414b"; c.lineWidth = 2; for (var i = 0; i < 6; i++) { c.strokeRect(16, 60 + i * 36, 224, 36); c.fillStyle = "#8b94a0"; c.fillRect(24, 74 + i * 36, 50, 8); c.fillStyle = "#39414b"; c.fillRect(90, 74 + i * 36, 60 + i * 31 % 80, 8); } c.strokeStyle = RED; c.lineWidth = 5; c.beginPath(); c.arc(196, 296, 28, 0, 7); c.stroke(); c.fillStyle = RED; c.font = "900 20px " + F; c.fillText("核准", 176, 303); }),
      win: tex(256, 128, function (c, w, h) { c.fillStyle = "#e9edf0"; c.fillRect(0, 0, w, h); for (var r = 0; r < 3; r++) for (var i = 0; i < 6; i++) { c.fillStyle = (r * 5 + i * 3) % 7 < 2 ? "#fff3b8" : "#8fb7c9"; c.fillRect(12 + i * 41, 12 + r * 38, 30, 26); } }),
      steel: tex(128, 128, function (c, w, h) { c.fillStyle = "#b9c4cc"; c.fillRect(0, 0, w, h); c.fillStyle = "#a7b3bc"; for (var i = 0; i < 8; i++) c.fillRect(i * 16, 0, 3, h); }, [6, 1]),
      mesh: tex(64, 64, function (c, w, h) { c.clearRect(0, 0, w, h); c.strokeStyle = "#5c6672"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); }, [1, 1]),
      tile: tex(256, 256, function (c, w, h) { c.fillStyle = "#f3f5f6"; c.fillRect(0, 0, w, h); c.strokeStyle = "#c3cad0"; c.lineWidth = 5; c.strokeRect(0, 0, w, h); }, [1, 1]),
      carpet: tex(256, 256, function (c, w, h) { c.fillStyle = "#8fbcae"; c.fillRect(0, 0, w, h); c.fillStyle = "#83b1a3"; c.fillRect(0, 0, w / 2, h / 2); c.fillRect(w / 2, h / 2, w / 2, h / 2); }, [1, 1]),
      hazard: tex(128, 32, function (c, w, h) { c.fillStyle = YEL; c.fillRect(0, 0, w, h); c.fillStyle = "#14171c"; for (var i = -1; i < 8; i++) { c.beginPath(); c.moveTo(i * 20, h); c.lineTo(i * 20 + 10, h); c.lineTo(i * 20 + 26, 0); c.lineTo(i * 20 + 16, 0); c.fill(); } }),
      visit: tex(128, 160, function (c, w, h) { c.fillStyle = ORG; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.fillRect(10, 44, w - 20, h - 56); c.font = "900 30px " + F; c.fillText("訪客", 34, 34); c.fillStyle = "#14171c"; c.font = "900 54px Arial"; c.fillText("V07", 14, 118); })
    };
    return TX;
  }
  function rep(t, x, y) { var c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(x, y); return c; }
  function faced(parent, w, h, d, t, x, y, z) {
    var side = mat("#262c34", { metalness: 0.4, roughness: 0.5 });
    var k = "f_" + t; if (!faced[k]) faced[k] = new T.MeshStandardMaterial({ map: faces()[t], roughness: 0.55, metalness: 0.15 });
    var m = new T.Mesh(B(w, h, d), [side, side, side, side, faced[k], side]);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  /* 辦公桌：o.screen 螢幕貼圖、o.shirt 有人坐、o.chair 空椅子 */
  function desk(parent, x, z, o) {
    o = o || {}; var g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    add(g, R(1.4, 0.05, 0.7, 0.02), "#f2f0ea", 0, 0.74, 0);
    [[-0.64, -0.3], [0.64, -0.3], [-0.64, 0.3], [0.64, 0.3]].forEach(function (p) { add(g, B(0.05, 0.72, 0.05), "#6d7682", p[0], 0.36, p[1]); });
    add(g, R(0.5, 0.56, 0.6, 0.02), "#dfe3e7", 0.42, 0.3, 0);
    if (o.screen !== false) {
      add(g, R(0.62, 0.38, 0.03, 0.01), INK, 0, 1.06, -0.2); add(g, new T.PlaneGeometry(0.57, 0.33), glow(faces()[o.screen || "screen"]), 0, 1.06, -0.183, true);
      add(g, B(0.05, 0.14, 0.05), INK, 0, 0.84, -0.21); add(g, B(0.24, 0.015, 0.16), INK, 0, 0.775, -0.2); add(g, B(0.4, 0.015, 0.13), "#dfe3e7", 0, 0.775, 0.08);
    }
    if (o.shirt || o.chair) {
      add(g, R(0.46, 0.07, 0.44, 0.03), "#3a4350", 0, 0.46, 0.62); add(g, R(0.44, 0.5, 0.06, 0.03), "#3a4350", 0, 0.78, 0.86);
      add(g, C(0.03, 0.42), "#8b94a0", 0, 0.23, 0.62); add(g, C(0.22, 0.04), "#8b94a0", 0, 0.03, 0.62);
    }
    if (o.shirt) K.person(g, 0, 0.6, o.shirt, ["#2b2320", "#4c3426", "#1d1d22"][Math.abs(Math.round(x * 3 + z)) % 3], true);
    return g;
  }
  function laptop(parent, x, y, z, ry, t) {
    var g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; parent.add(g);
    add(g, R(0.36, 0.02, 0.25, 0.008), "#c4cad0", 0, 0.01, 0); var l = new T.Group(); l.position.set(0, 0.02, -0.125); l.rotation.x = -0.3; g.add(l);
    add(l, R(0.36, 0.24, 0.015, 0.006), "#c4cad0", 0, 0.12, 0); add(l, new T.PlaneGeometry(0.33, 0.2), glow(faces()[t || "screen"]), 0, 0.12, 0.009, true); return g;
  }
  function rack(parent, x, z, units, door) {
    var g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    var fr = mat("#1b2026", { metalness: 0.45, roughness: 0.45 });
    add(g, B(0.6, 0.06, 1), fr, 0, 2.03, 0); add(g, B(0.6, 0.08, 1), fr, 0, 0.04, 0);
    add(g, B(0.03, 2, 1), fr, -0.285, 1.03, 0); add(g, B(0.03, 2, 1), fr, 0.285, 1.03, 0); add(g, B(0.6, 2, 0.02), fr, 0, 1.03, -0.49);
    var y = 1.96, H = { sw: 0.05, patch: 0.05, server: 0.1, ups: 0.2, blank: 0.05 }, out = {};
    units.forEach(function (u) { var h = H[u]; y -= h / 2 + 0.006; var m = faced(g, 0.53, h, 0.8, u, 0, y, 0.05); (out[u] = out[u] || []).push(m); y -= h / 2 + 0.006; });
    if (door) {
      add(g, B(0.56, 1.92, 0.02), new T.MeshStandardMaterial({ color: "#1b2026", metalness: 0.4, roughness: 0.4, transparent: true, opacity: 0.3 }), 0, 1.03, 0.5, true);
      add(g, B(0.04, 0.16, 0.03), "#c4cad0", 0.22, 1.05, 0.515, true); add(g, C(0.012, 0.03), YEL, 0.22, 1.0, 0.535, true).rotation.x = Math.PI / 2;
    }
    g.userData.units = out; return g;
  }
  var U5 = [["patch", "patch", "sw", "sw", "server", "server", "server", "server", "server", "blank", "blank", "server", "server", "ups"],
    ["patch", "sw", "blank", "server", "server", "server", "server", "server", "server", "server", "server", "server", "blank", "ups"],
    ["patch", "patch", "sw", "blank", "server", "server", "blank", "server", "server", "blank", "sw", "blank", "server", "server", "server", "blank", "ups"],
    ["patch", "sw", "server", "server", "blank", "server", "server", "server", "server", "server", "server", "blank", "ups"],
    ["patch", "patch", "sw", "server", "server", "server", "blank", "server", "server", "server", "server", "ups"]];
  function floorBox(s, w, d, t, rx, rz, x, z) { var g = mat("#9aa4ad"); return add(s, B(w, 0.3, d), [g, g, lit(rep(faces()[t], rx, rz), { roughness: t === "tile" ? 0.4 : 0.95 }), g, g, g], x || 0, -0.15, z || 0); }

  /* ════════ site：廠區全景 ════════ */
  G3.def("site", function () {
    var s = K.base("#dfe9ee", [-8, 18, 12, 22]), tx = faces(), st = { mode: "idle", t: 0, open: 0, man: null, flash: 0 };
    flat(s, 110, 90, mat("#b9cdb4", { roughness: 1 }), 0, 0, 0).receiveShadow = true;
    var yard = add(s, B(26, 0.06, 18), mat("#cfd5da", { roughness: 0.95 }), 0, 0.03, 0); yard.castShadow = false;
    var road = add(s, B(3.6, 0.07, 18), "#6d7682", -4, 0.035, 12); road.castShadow = false; add(s, B(60, 0.07, 3.4), "#6d7682", 0, 0.03, 19.2).castShadow = false;
    for (var i = 0; i < 7; i++) add(s, B(0.12, 0.01, 0.9), "#f4f5f6", -4, 0.075, 10.4 + i * 1.5, true);
    add(s, B(3.6, 0.07, 6.5), "#8b94a0", -4, 0.04, 5.8).castShadow = false; add(s, B(13, 0.07, 2.2), "#8b94a0", 2.5, 0.04, 6.6).castShadow = false; add(s, B(2.6, 0.07, 6), "#8b94a0", 0.3, 0.04, 2.6).castShadow = false;
    /* 圍籬：正面在 x −6 到 −2 留大門 */
    var fm = new T.MeshStandardMaterial({ map: rep(tx.mesh, 40, 3), transparent: true, side: T.DoubleSide, roughness: 0.6, alphaTest: 0.3 }), posts = [];
    function run(x1, z1, x2, z2) {
      var L = Math.hypot(x2 - x1, z2 - z1), n = Math.round(L / 1.6), m = new T.Mesh(new T.PlaneGeometry(L, 1.8), new T.MeshStandardMaterial({ map: rep(tx.mesh, L * 3, 5), transparent: true, side: T.DoubleSide, roughness: 0.6, alphaTest: 0.3 }));
      m.position.set((x1 + x2) / 2, 0.95, (z1 + z2) / 2); m.rotation.y = Math.atan2(z1 - z2, x2 - x1); s.add(m);
      var r = add(s, B(L, 0.06, 0.06), "#5c6672", (x1 + x2) / 2, 1.86, (z1 + z2) / 2); r.rotation.y = m.rotation.y;
      for (var k = 0; k <= n; k++) posts.push([x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n]);
    }
    run(-13, 9, -6, 9); run(-2, 9, 13, 9); run(13, 9, 13, -9); run(13, -9, -13, -9); run(-13, -9, -13, 9); fm.dispose();
    var pi = new T.InstancedMesh(C(0.05, 1.9, 8), mat("#5c6672", { metalness: 0.4 }), posts.length), M4 = new T.Matrix4();
    posts.forEach(function (p, k) { M4.setPosition(p[0], 0.95, p[1]); pi.setMatrixAt(k, M4); }); pi.castShadow = true; s.add(pi);
    /* 大門、柵欄、警衛室 */
    add(s, B(0.3, 2.4, 0.3), INK, -6.1, 1.2, 9); add(s, B(0.3, 2.4, 0.3), INK, -1.9, 1.2, 9);
    var arm = new T.Group(); arm.position.set(-2.1, 1.0, 9.35); s.add(arm); add(s, B(0.34, 1.1, 0.34), YEL, -2.1, 0.55, 9.35);
    add(arm, B(3.7, 0.12, 0.1), lit(rep(tx.hazard, 3, 1)), -1.85, 0, 0);
    var beamM = basic("#35e07f", { transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false }), beam = add(s, new T.PlaneGeometry(3.7, 1.9), beamM, -4, 1.0, 9.0, true);
    var gh = new T.Group(); gh.position.set(-0.6, 0, 7.6); s.add(gh); add(gh, B(1.6, 1.9, 1.6), "#f4f5f6", 0, 0.95, 0); add(gh, B(1.9, 0.12, 1.9), RED, 0, 1.96, 0);
    add(gh, B(1.0, 0.7, 0.02), mat("#8fb7c9", { roughness: 0.15 }), 0, 1.25, 0.81, true); add(gh, B(0.02, 0.7, 1.0), mat("#8fb7c9", { roughness: 0.15 }), -0.81, 1.25, 0, true);
    K.person(s, -1.75, 8.15, "#1c2a4a", "#1d1d22").scale.setScalar(0.92);
    /* 辦公大樓、機房 */
    var wm = lit(rep(tx.win, 2, 1)), wm2 = lit(rep(tx.win, 1, 1)), roof = mat("#aeb6be");
    var ob = add(s, B(8, 4.6, 5), [wm2, wm2, roof, roof, wm, wm], 7.5, 2.3, 3); add(s, B(8.3, 0.2, 5.3), "#39414b", 7.5, 4.7, 3);
    add(s, B(2.2, 1.5, 0.3), mat("#8fb7c9", { roughness: 0.1, metalness: 0.2 }), 6, 0.75, 5.56); add(s, B(2.8, 0.12, 1.2), RED, 6, 1.62, 6.0);
    var dcm = new T.MeshStandardMaterial({ color: "#39414b", roughness: 0.7 }); add(s, B(3.2, 3, 2.7), dcm, 9.5, 1.5, -0.85);
    [0, 1].forEach(function (k) { add(s, B(0.9, 0.5, 0.9), "#c4cad0", 8.8 + k * 1.3, 3.25, -0.9); });
    /* 廠房（鋸齒屋頂）、倉庫、裝卸平台 */
    var pw = lit(rep(tx.steel, 1, 1)); add(s, B(8, 3.6, 7), [pw, pw, roof, roof, pw, pw], -7.5, 1.8, -4);
    var sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(2.33, 0); sh.lineTo(0, 1.1); sh.lineTo(0, 0);
    var sg = new T.ExtrudeGeometry(sh, { depth: 8, bevelEnabled: false }); sg.rotateY(Math.PI / 2);
    [0, 1, 2].forEach(function (k) { add(s, sg, "#8b94a0", -11.5, 3.6, -7.5 + 2.33 * (k + 1)); });
    add(s, C(0.3, 2.2, 16), "#c4cad0", -10.4, 5.2, -6.4); add(s, B(1.8, 2.4, 0.1), "#6d7682", -7.5, 1.2, -0.46);
    var fan = new T.Group(); fan.position.set(-5.2, 2.6, -0.46); s.add(fan); add(s, C(0.52, 0.1, 24), INK, -5.2, 2.6, -0.5).rotation.x = Math.PI / 2;
    for (i = 0; i < 4; i++) { var bl = add(fan, B(0.16, 0.44, 0.02), "#c4cad0", Math.sin(i * 1.571) * 0.25, Math.cos(i * 1.571) * 0.25, 0.06, true); bl.rotation.z = -i * 1.571; }
    add(s, B(5, 3.2, 4.4), [pw, pw, roof, roof, pw, pw], 0.3, 1.6, -5.9); add(s, B(5.3, 0.16, 4.7), "#6d7682", 0.3, 3.28, -5.9);
    add(s, B(5, 0.7, 1.3), "#aab3bc", 0.3, 0.35, -3.05); [-1.2, 1.4].forEach(function (x) { add(s, B(1.7, 1.7, 0.08), "#39414b", 0.3 + x, 1.55, -3.68); });
    add(s, B(5, 0.1, 0.1), lit(rep(tx.hazard, 4, 1)), 0.3, 0.72, -2.42);
    var trk = new T.Group(); trk.position.set(1.7, 0, -0.6); s.add(trk); add(trk, R(1.5, 1.5, 2.6, 0.05), "#f4f5f6", 0, 1.2, -0.3); add(trk, R(1.4, 1.1, 0.9, 0.08), BLUE, 0, 0.9, 1.5); add(trk, B(1.2, 0.45, 0.02), "#cfe6f2", 0, 1.1, 1.96, true);
    [[-0.7, -1], [0.7, -1], [-0.7, 1.3], [0.7, 1.3]].forEach(function (p) { add(trk, C(0.28, 0.2, 18), INK, p[0], 0.28, p[1]).rotation.z = Math.PI / 2; });
    [[-1.4, -2.9, "#d9a066"], [-0.7, -2.9, "#d9a066"], [-1.05, -2.9, "#c98d52", 1]].forEach(function (p) { add(s, R(0.6, 0.5, 0.6, 0.03), p[2], p[0], 0.95 + (p[3] ? 0.5 : 0), p[1]); });
    /* 發電機與油槽 */
    add(s, R(2.2, 1.3, 1.1, 0.06), "#2f6f4a", 11, 0.75, -6.6); add(s, B(2.4, 0.2, 1.3), "#8b94a0", 11, 0.1, -6.6); add(s, C(0.08, 1, 10), INK, 10.3, 1.9, -6.6);
    var tk = add(s, C(0.5, 1.6, 20), "#f4f5f6", 11, 0.7, -8); tk.rotation.z = Math.PI / 2; add(s, B(1.2, 0.1, 0.1), RED, 11, 0.7, -7.48);
    /* 停車場（周界外） */
    add(s, B(7, 0.06, 4), "#8b94a0", 6, 0.035, 12.4).castShadow = false; [0, 1, 2, 3].forEach(function (k) { add(s, B(0.08, 0.01, 3.2), "#f4f5f6", 3.2 + k * 1.9, 0.07, 12.4, true); });
    [[4.15, "#c94f7c"], [7.95, "#2a9aa8"]].forEach(function (p) { add(s, R(1.2, 0.5, 2.4, 0.12), p[1], p[0], 0.5, 12.4); add(s, R(1.05, 0.42, 1.2, 0.1), mat("#cfe6f2", { roughness: 0.1 }), p[0], 0.92, 12.3); [[-.55, -.8], [.55, -.8], [-.55, .8], [.55, .8]].forEach(function (q) { add(s, C(0.22, 0.16, 14), INK, p[0] + q[0], 0.22, 12.4 + q[1]).rotation.z = Math.PI / 2; }); });
    /* 監視器、照明、樹 */
    var lamps = [];
    [[-6.4, 9.3], [13, 9], [13, -9], [-13, -9], [-13, 9], [2.6, -2.2]].forEach(function (p, k) {
      add(s, C(0.06, 4, 8), "#5c6672", p[0], 2, p[1]); var c = add(s, B(0.2, 0.18, 0.44), "#f7f8f8", p[0], 3.9, p[1] + (p[1] > 0 ? -0.2 : 0.2)); c.rotation.x = p[1] > 0 ? -0.5 : 0.5; add(s, C(0.05, 0.02), basic("#ff3b1f"), p[0], 3.86, p[1] + (p[1] > 0 ? -0.43 : 0.43), true).rotation.x = Math.PI / 2;
      if (k % 2) { add(s, C(0.05, 5.4, 8), "#5c6672", p[0] - 0.5, 2.7, p[1]); lamps.push(add(s, B(0.7, 0.1, 0.3), basic("#fff7cf"), p[0] - 0.75, 5.4, p[1], true)); }
    });
    [[-15.5, 11.5, 1.2], [-16, 4, 1], [-15.8, -3, 1.3], [15.5, 2, 1.1], [15.6, -5, 1.2], [-9, 12, 1], [12, 13.2, 1.1], [-8, -11, 1.2], [4, -11.2, 1]].forEach(function (p) { tree(s, p[0], p[1], p[2]); });
    /* 巡邏保全、員工 */
    var patrol = { g: walker(s, "#1c2a4a", 0.9), pts: [V(-12, 0, 8), V(-12, 0, -8), V(12, 0, -8), V(12, 0, 8), V(-12, 0, 8)], i: 0, v: 1.5 }; patrol.g.position.copy(patrol.pts[0]);
    var staff = { g: walker(s, BLUE, 0.9), pts: [V(4, 0, 6.6), V(-3, 0, 6.6), V(-4, 0, 1), V(-6.6, 0, 0.2), V(-4, 0, 1), V(-3, 0, 6.6), V(4, 0, 6.6)], i: 0, v: 1.3 }; staff.g.position.copy(staff.pts[0]);
    /* 分區色塊 */
    var zg = new T.Group(); zg.visible = false; s.add(zg);
    function zone(c, w, d, x, z, y) { var m = flat(zg, w, d, basic(c, { transparent: true, opacity: 0.5, depthWrite: false }), x, y, z); m.renderOrder = 2; return m; }
    zone("#35c46f", 40, 9, 0, 13.6, 0.09); zone(YEL, 26, 18, 0, 0, 0.1); zone("#35c46f", 5.6, 3.6, 0.3, -1.4, 0.11); zone(ORG, 9, 6, 7.5, 3, 0.12); zone(ORG, 9, 8, -7.5, -4, 0.12); zone(ORG, 5.8, 5.2, 0.3, -6.1, 0.12); zone("#ff2a10", 4, 3.5, 9.5, -0.85, 0.13);
    /* 人：ask 黃、good 綠、bad 紅 */
    var CL = { ask: YEL, good: GREEN, bad: "#c41f0b" };
    function mk(kind, at) { var g = walker(s, CL[kind]); if (kind === "bad") add(g, B(0.34, 0.1, 0.2), INK, 0, 1.68, 0.1, true); g.position.copy(at); return { g: g, kind: kind, i: 0, v: 3 }; }
    function clear() { if (st.man) s.remove(st.man.g); st.man = null; st.open = 0; st.flash = 0; dcm.color.set("#39414b"); dcm.emissive.set("#000000"); }
    var IN = [V(-4, 0, 16), V(-4, 0, 10.6)];
    function loopStart() { clear(); st.man = mk("bad", IN[0]); st.man.pts = st.mode === "intrude" ? [IN[0], V(-4, 0, 6.6), V(6, 0, 6.6), V(6, 0, 5.4)] : IN; st.man.ph0 = "in"; st.t = 0; if (st.mode === "intrude") st.open = 1; }
    return {
      scene: s, fov: 34, near: 5, far: 46, maxPolar: 1.42,
      spots: spotsOf("site", { fence: [-13, 2.3, 1], gate: [-4, 2.6, 9], guard: [-0.6, 2.7, 7.6], cctv: [-6.4, 4.5, 9.3], light: [12.2, 5.9, 9], park: [6, 1.4, 12.6], lobby: [6, 2.2, 6], office: [7.5, 5.4, 3], dc: [9.5, 3.9, -0.85], plant: [-7.5, 5.4, -3], wh: [0.3, 3.9, -6], dock: [-0.6, 1.5, -2.6], gen: [11, 2.1, -6.6] }),
      views: { overview: { p: [-5, 19, 29], t: [0, 0, 1] }, hero: { p: [-16, 8.5, 25], t: [-1.5, 1.8, 3] }, gate: { p: [-10.5, 5, 17.5], t: [-3.4, 1, 8.4] }, close: { p: [-9.6, 3.9, 16.4], t: [-3.5, 1.1, 9.6], k: 0.8 }, fence: { p: [-20, 6.5, 14], t: [-11, 1, 2] }, office: { p: [12, 8, 17], t: [7.6, 1.8, 2] }, plant: { p: [-17, 9, 9], t: [-7, 1.6, -3.5] }, dock: { p: [-3.4, 6.4, 6.6], t: [0.7, 1, -3.4] }, gen: { p: [17, 6.5, 2.5], t: [10.6, 1, -5.5] } },
      cue: function (c) {
        clear(); zg.visible = c === "zones"; st.mode = c === "intrude" || c === "secure" || c === "manual" ? c : "idle";
        if (st.mode === "intrude" || st.mode === "secure") loopStart();
        return { zones: "overview", intrude: "overview", secure: "gate", manual: "close" }[c] || (this.views[c] ? c : "overview");
      },
      present: function () { clear(); st.man = mk("ask", IN[0]); st.man.pts = IN; st.man.ph0 = "in"; },
      judge: function (allow, bad) {
        var p = st.man; if (!p) return; var n = mk(bad ? "bad" : "good", p.g.position); s.remove(p.g); st.man = n; n.ph0 = allow ? "pass" : "back";
        n.pts = allow ? [n.g.position.clone(), V(-4, 0, 6.6), V(2, 0, 6.6)] : [n.g.position.clone(), V(-4, 0, 17)]; n.v = 4.2; st.open = allow ? 1 : 0; if (!allow) st.flash = 0.5;
      },
      update: function (dt, t) {
        fan.rotation.z += dt * 5; if (follow(patrol, dt)) patrol.i = 0; if (follow(staff, dt)) staff.i = 0;
        lamps.forEach(function (l, k) { l.material.color.set(Math.sin(t * 0.7 + k) > -0.96 ? "#fff7cf" : "#8b94a0"); });
        arm.rotation.z = ease(arm.rotation.z, st.open ? -1.35 : 0, dt, 5);
        st.flash = Math.max(0, st.flash - dt); beamM.color.set(st.flash > 0 ? "#ff3b1f" : "#35e07f"); beamM.opacity = st.open ? 0.04 : 0.16 + 0.08 * Math.sin(t * 4); beam.visible = st.mode !== "intrude";
        var m = st.man; if (!m) return;
        if (m.ph0 === "in") { if (follow(m, dt)) { if (st.mode === "secure") { st.flash = 0.6; m.ph0 = "back"; m.pts = [m.g.position.clone(), V(-4, 0, 17)]; m.i = 0; } else if (st.mode === "intrude") { m.ph0 = "hit"; m.g.visible = false; st.t = 0; } else { m.ph0 = "wait"; } } }
        else if (m.ph0 === "wait") { m.g.position.y = Math.abs(Math.sin(t * 3)) * 0.06; m.g.rotation.y = Math.PI; }
        else if (m.ph0 === "hit") { st.t += dt; dcm.color.set(Math.sin(t * 8) > 0 ? "#ff2a10" : "#7a1408"); dcm.emissive.set(Math.sin(t * 8) > 0 ? "#801000" : "#000000"); if (st.t > 4.5) loopStart(); }
        else if (follow(m, dt)) { if (st.mode === "secure") loopStart(); else { s.remove(m.g); st.man = null; st.open = 0; } }
      }
    };
  });

  /* ════════ office：辦公室 ════════ */
  G3.def("office", function () {
    var s = K.base("#e4e9ec", [5, 13, 9, 12]), tx = faces(), st = { mode: "", t: 0 };
    floorBox(s, 14.4, 9.4, "carpet", 10, 7, 0, 0); var lob = add(s, B(3.5, 0.02, 9.2), mat("#d9d2c5", { roughness: 0.5 }), 5.35, 0.01, 0); lob.castShadow = false;
    add(s, B(14.4, 3.1, 0.14), "#fbfcfc", 0, 1.55, -4.6); add(s, B(0.14, 3.1, 9.2), "#fbfcfc", -7.2, 1.55, 0); add(s, B(14.4, 0.22, 0.03), RED, 0, 2.62, -4.52, true);
    var glass = new T.MeshPhysicalMaterial({ color: "#d6f0f2", transparent: true, opacity: 0.22, roughness: 0.05, side: T.DoubleSide });
    /* 大廳與辦公區之間的玻璃隔間、門禁門（z −1.2 到 0） */
    add(s, B(0.05, 2.6, 3.4), glass, 3.6, 1.3, -2.9, true); add(s, B(0.05, 2.6, 4.6), glass, 3.6, 1.3, 2.3, true); add(s, B(0.1, 0.1, 9.2), INK, 3.6, 2.65, 0);
    [-4.55, -1.2, 0, 4.55].forEach(function (z) { add(s, B(0.09, 2.65, 0.09), INK, 3.6, 1.32, z); });
    var leaf = new T.Group(); leaf.position.set(3.6, 0, -1.2); s.add(leaf); add(leaf, B(0.05, 2.3, 1.16), new T.MeshPhysicalMaterial({ color: "#bfe6ea", transparent: true, opacity: 0.4, roughness: 0.05, side: T.DoubleSide }), 0, 1.15, 0.6, true); add(leaf, B(0.08, 0.3, 0.04), "#c4cad0", 0.05, 1.1, 1.05);
    add(s, R(0.07, 0.26, 0.16, 0.02), INK, 3.72, 1.2, 0.22); var card = add(s, B(0.01, 0.05, 0.07), basic("#35e07f"), 3.76, 1.27, 0.22, true);
    /* 接待櫃台、訪客 */
    add(s, R(0.7, 1.05, 2.4, 0.04), "#f2f0ea", 5.9, 0.53, 2.4); add(s, B(0.74, 0.06, 2.5), RED, 5.9, 1.08, 2.4); add(s, B(0.3, 0.02, 0.42), lit(tx.form), 5.75, 1.12, 1.9).rotation.y = 0.1;
    K.person(s, 6.6, 2.5, "#c94f7c", "#4c3426"); var vis = K.person(s, 4.85, 2.2, "#6d7682", "#2b2320"); vis.rotation.y = Math.PI / 2;
    add(vis, B(0.13, 0.17, 0.012), lit(tx.visit), 0, 1.08, 0.185, true); add(vis, B(0.02, 0.22, 0.012), ORG, 0, 1.26, 0.18, true);
    add(s, R(1.6, 0.42, 0.7, 0.08), "#2a9aa8", 5.4, 0.25, -3.6); add(s, R(1.6, 0.5, 0.16, 0.06), "#2a9aa8", 5.4, 0.6, -3.95); plant(s, 6.7, -3.7); plant(s, 4.1, 4.1);
    /* 辦公桌：中間一張凌亂 */
    var D = [[-2.3, -2.5, { shirt: "#2f6fde" }], [-0.3, -2.5, { shirt: "#e08b1e" }], [1.7, -2.5, { chair: 1, screen: "lock" }], [-2.3, 1.5, { chair: 1, screen: "lock" }], [-0.3, 1.5, { chair: 1, screen: "secret" }], [1.7, 1.5, { chair: 1, screen: false }]];
    D.forEach(function (d) { desk(s, d[0], d[1], d[2]); });
    var md = new T.Group(); md.position.set(-0.3, 0.77, 1.5); s.add(md);
    [[-0.45, 0.12, 0.2], [-0.38, 0.05, -0.3], [0.5, 0.15, 0.1], [0.42, -0.1, -0.5]].forEach(function (p, k) { var pp = add(md, B(0.21, 0.004 + k * 0.004, 0.3), k === 2 ? lit(tx.form) : "#ffffff", p[0], 0.005 + k * 0.003, p[1]); pp.rotation.y = p[2]; });
    add(md, B(0.07, 0.07, 0.004), basic(YEL), 0.2, 0.2, -0.178, true); add(md, B(0.07, 0.07, 0.004), basic("#ff9ecb"), 0.27, 0.36, -0.178, true); add(md, C(0.035, 0.09), RED, -0.6, 0.045, -0.2);
    add(md, R(0.07, 0.012, 0.025, 0.004), BLUE, 0.3, 0.01, 0.22); laptop(s, 1.7, 0.77, 1.45, 0.15, "secret");
    /* 事務機、碎紙機、回收箱 */
    add(s, R(0.8, 0.95, 0.65, 0.03), "#e8ebee", -3.6, 0.48, -4.1); add(s, R(0.8, 0.14, 0.65, 0.03), "#39414b", -3.6, 1.02, -4.1); add(s, B(0.5, 0.03, 0.3), "#c4cad0", -3.6, 0.7, -3.66); add(s, B(0.3, 0.03, 0.22), "#ffffff", -3.6, 0.725, -3.62);
    add(s, B(0.26, 0.16, 0.02), basic("#7fe3ff"), -3.4, 1.12, -3.8, true).rotation.x = -0.6;
    add(s, R(0.42, 0.6, 0.34, 0.03), "#39414b", -2.5, 0.3, -4.2); add(s, B(0.3, 0.02, 0.05), INK, -2.5, 0.61, -4.2, true); add(s, R(0.44, 0.5, 0.36, 0.03), BLUE, -1.9, 0.25, -4.2); add(s, B(0.3, 0.06, 0.24), "#ffffff", -1.9, 0.52, -4.2);
    /* 文件櫃、鑰匙箱、監視器 */
    [1.2, 2.1].forEach(function (x) { add(s, R(0.86, 1.9, 0.45, 0.02), "#c4cad0", x, 0.95, -4.3); [0.5, 0.97, 1.44].forEach(function (y) { add(s, B(0.8, 0.01, 0.01), "#8b94a0", x, y, -4.07, true); }); add(s, C(0.025, 0.02), INK, x + 0.3, 1.2, -4.07, true).rotation.x = Math.PI / 2; });
    add(s, R(0.4, 0.5, 0.1, 0.02), "#6d7682", 3.05, 1.6, -4.48); add(s, C(0.03, 0.02), YEL, 3.05, 1.6, -4.42, true).rotation.x = Math.PI / 2; cam(s, 3.3, 2.85, -4.3);
    /* 會議室 */
    add(s, B(0.05, 2.6, 5.2), glass, -4.4, 1.3, -2, true); add(s, B(0.1, 0.1, 5.2), INK, -4.4, 2.65, -2); [-4.55, 0.6].forEach(function (z) { add(s, B(0.09, 2.65, 0.09), INK, -4.4, 1.32, z); }); add(s, B(2.8, 2.6, 0.05), glass, -5.8, 1.3, 0.6, true);
    add(s, R(1.3, 0.06, 2.6, 0.03), "#f2f0ea", -5.75, 0.74, -2.2); add(s, C(0.08, 0.72), "#6d7682", -5.75, 0.36, -3.1); add(s, C(0.08, 0.72), "#6d7682", -5.75, 0.36, -1.3);
    [[-6.6, -2.9], [-6.6, -1.5], [-4.9, -2.9], [-4.9, -1.5]].forEach(function (p) { add(s, R(0.42, 0.07, 0.42, 0.03), "#3a4350", p[0], 0.46, p[1]); add(s, C(0.03, 0.42), "#8b94a0", p[0], 0.23, p[1]); });
    add(s, B(0.04, 1.2, 2.3), "#c4cad0", -7.1, 1.6, -2.2); add(s, new T.PlaneGeometry(2.2, 1.1), lit(tx.board), -7.07, 1.6, -2.2, true).rotation.y = Math.PI / 2;
    add(s, B(0.3, 0.004, 0.21), "#ffffff", -5.6, 0.775, -2.6).rotation.y = 0.4; add(s, B(0.3, 0.004, 0.21), "#ffffff", -5.9, 0.775, -1.8).rotation.y = -0.2;
    /* 尾隨示範 */
    var w1 = { g: walker(s, BLUE) }, w2 = { g: walker(s, "#c41f0b") }; add(w2.g, B(0.34, 0.1, 0.2), INK, 0, 1.68, 0.1, true); w1.g.visible = w2.g.visible = false;
    function tail() { st.t = 0; [w1, w2].forEach(function (w, k) { w.g.visible = true; w.i = 0; w.v = 1.7; w.pts = [V(6.4 + k * 0.9, 0, -0.6), V(1.2, 0, -0.6), V(1.2 - k * 0.2, 0, -1.2 + k * 1.2)]; w.g.position.copy(w.pts[0]); }); }
    return {
      scene: s, fov: 36, near: 1.4, far: 26, maxPolar: 1.5,
      spots: spotsOf("office", { recep: [5.9, 1.65, 2.9], vbadge: [4.85, 1.95, 2.2], door: [3.7, 1.75, 0.2], desk: [-2.3, 1.45, 1.5], screen: [-0.3, 1.5, 1.3], note: [0.0, 0.98, 1.9], laptop: [1.7, 1.25, 1.45], printer: [-3.6, 1.45, -4.0], shred: [-2.4, 0.95, -4.1], cabinet: [1.65, 2.15, -4.2], keybox: [3.05, 2.05, -4.4], meet: [-6.9, 2.45, -2.2], cctv: [3.3, 2.95, -4.1] }),
      views: { overview: { p: [1.8, 7.4, 11.4], t: [-0.2, 0.6, -0.5] }, recep: { p: [8.6, 3.4, 7.6], t: [5.2, 1, 1.6] }, door: { p: [7.6, 2.9, 3.4], t: [3.4, 1.15, -0.5] }, desks: { p: [0.6, 5.4, 8], t: [-0.3, 0.8, -0.4] }, desk: { p: [-0.1, 2.5, 4.4], t: [-0.3, 0.95, 1.4], k: 0.6 }, print: { p: [-1.6, 2.9, 0.8], t: [-2.9, 0.9, -4.1] }, cabinet: { p: [1.4, 2.8, 0.6], t: [2.1, 1.25, -4.3] }, meet: { p: [-4.75, 2.3, 0.1], t: [-7.1, 1.35, -2.5] } },
      cue: function (c) { st.mode = c; w1.g.visible = w2.g.visible = false; if (c === "tail") tail(); return c === "tail" ? "door" : this.views[c] ? c : "overview"; },
      update: function (dt, t) {
        card.visible = Math.sin(t * 2) > -0.6; var open = 0;
        if (st.mode === "tail") { st.t += dt; var a = follow(w1, dt), b = st.t > 0.25 && follow(w2, dt); open = w1.g.position.x < 5 && w2.g.position.x > 2.6 ? 1 : 0; if (a && b && st.t > 9) tail(); }
        leaf.rotation.y = ease(leaf.rotation.y, open ? -1.45 : 0, dt, 5);
      }
    };
  });

  /* ════════ dc：機房 ════════ */
  G3.def("dc", function () {
    var s = K.base("#dfe5e9", [4, 13, 9, 11]), tx = faces(), leds = [], st = { mode: "" };
    var lights = s.children.filter(function (c) { return c.isLight; }).map(function (l) { return { l: l, k: l.intensity }; }), bg0 = new T.Color("#dfe5e9"), bg1 = new T.Color("#232a31");
    floorBox(s, 10.3, 7.3, "tile", 17, 12, 0, 0);
    var wall = "#fbfcfc"; add(s, B(10.3, 3.1, 0.14), wall, 0, 1.55, -3.6); add(s, B(0.14, 3.1, 7.3), wall, -5.1, 1.55, 0); add(s, B(10.3, 0.22, 0.03), RED, 0, 2.62, -3.52, true);
    add(s, B(0.14, 3.1, 4.5), wall, 5.1, 1.55, -1.35); add(s, B(0.14, 3.1, 1.5), wall, 5.1, 1.55, 2.9); add(s, B(0.14, 0.85, 1.25), wall, 5.1, 2.68, 1.52);
    /* 門、讀卡機、登記簿 */
    var leaf = new T.Group(); leaf.position.set(5.1, 0, 0.9); s.add(leaf); add(leaf, B(0.07, 2.22, 1.22), mat("#8b94a0", { metalness: 0.5, roughness: 0.4 }), 0, 1.12, 0.61); add(leaf, B(0.05, 0.3, 0.3), mat("#cfe6f2", { roughness: 0.1 }), 0.03, 1.6, 0.61, true); add(leaf, B(0.14, 0.04, 0.14), "#c4cad0", 0, 1.05, 1.08);
    add(s, R(0.07, 0.3, 0.18, 0.02), INK, 5.2, 1.25, 2.4); var card = add(s, B(0.01, 0.05, 0.08), basic("#35e07f"), 5.24, 1.33, 2.4, true); add(s, B(0.012, 0.1, 0.1), basic("#7fe3ff"), 5.24, 1.2, 2.4, true);
    add(s, B(0.04, 1.0, 0.04), "#8b94a0", 4.55, 0.5, 2.75); var lg = add(s, B(0.3, 0.02, 0.4), "#7a5a3a", 4.55, 1.02, 2.75); lg.rotation.z = 0.35; var lp = add(s, B(0.26, 0.005, 0.36), "#ffffff", 4.545, 1.035, 2.75, true); lp.rotation.z = 0.35;
    /* 機櫃列（上鎖） */
    var racks = U5.map(function (u, i) { return rack(s, -3.6 + i * 0.66, -1.6, u, true); });
    racks.forEach(function (g) { ["server", "sw"].forEach(function (k) { (g.userData.units[k] || []).forEach(function (u) { var l = add(g, B(0.012, 0.012, 0.004), basic("#35e07f"), 0.24, u.position.y, 0.455, true); leds.push({ m: l, p: rnd(0, 6), f: rnd(2, 9) }); }); }); });
    /* 線槽：電力（紅）與訊號（藍）分開 */
    [[-2.5, "#d63a1e"], [-1.9, "#2f6fde"]].forEach(function (r, k) {
      add(s, B(4, 0.03, 0.34), mat("#c4cad0", { metalness: 0.5, roughness: 0.4 }), -2.3, 2.5 + k * 0.22, r[0] + 0.6); [-0.17, 0.17].forEach(function (d) { add(s, B(4, 0.08, 0.02), "#c4cad0", -2.3, 2.54 + k * 0.22, r[0] + 0.6 + d); });
      [0, 1, 2].forEach(function (i) { tube(s, [[-4.3, 2.55 + k * 0.22, r[0] + 0.52 + i * 0.08], [-2.3, 2.56 + k * 0.22, r[0] + 0.52 + i * 0.08], [-0.3, 2.55 + k * 0.22, r[0] + 0.52 + i * 0.08]], 0.022, k ? ["#2f6fde", "#ffc414", "#1f9d55"][i] : "#20262e"); });
      add(s, B(0.5, 0.1, 0.01), basic(r[1]), -0.5, 2.54 + k * 0.22, r[0] + 0.78, true);
    });
    [-3.6, -2.28, -0.96].forEach(function (x, i) { tube(s, [[x, 2.74, -1.3], [x + 0.03, 2.4, -1.5], [x, 2.06, -1.55]], 0.03, ["#2f6fde", "#ffc414", "#1f9d55"][i]); });
    /* 精密空調兩台、溫濕度、漏水偵測 */
    var crac = [0.9, 2.15].map(function (x) { add(s, R(1.1, 1.95, 0.8, 0.03), "#eef1f3", x, 0.98, -3.05); for (var i = 0; i < 7; i++) add(s, B(0.9, 0.04, 0.02), "#a9b2bb", x, 0.35 + i * 0.1, -2.64, true); add(s, B(0.4, 0.2, 0.02), "#0b2f44", x, 1.6, -2.64, true); return add(s, B(0.3, 0.03, 0.01), basic("#7fe3ff"), x, 1.6, -2.625, true); });
    add(s, R(0.22, 0.3, 0.06, 0.02), "#f7f8f8", 3.35, 1.55, -3.5); var envD = add(s, B(0.16, 0.1, 0.01), basic("#35e07f"), 3.35, 1.6, -3.465, true);
    tube(s, [[0.3, 0.02, -2.5], [0.3, 0.02, -2.2], [1.5, 0.02, -2.1], [2.8, 0.02, -2.2], [2.8, 0.02, -2.5]], 0.018, ORG); add(s, R(0.16, 0.08, 0.12, 0.02), ORG, 2.9, 0.05, -2.3);
    /* UPS、電池櫃、A／B 配電盤 */
    var ug = new T.Group(); ug.position.set(-4.5, 0, 1.2); ug.rotation.y = Math.PI / 2; s.add(ug); add(ug, R(0.9, 1.4, 0.8, 0.03), "#2a3038", 0.45, 0.7, 0); add(ug, R(0.9, 1.4, 0.8, 0.03), "#39414b", -0.5, 0.7, 0);
    add(ug, B(0.4, 0.22, 0.02), "#0b2f44", 0.45, 1.1, 0.41, true); var upsD = add(ug, B(0.3, 0.06, 0.01), basic("#35e07f"), 0.45, 1.1, 0.425, true); for (var i = 0; i < 5; i++) add(ug, B(0.7, 0.03, 0.02), "#20262e", -0.5, 0.35 + i * 0.2, 0.41, true);
    [["#2f6fde", -1.3], ["#d63a1e", -0.6]].forEach(function (p) { add(s, R(0.1, 0.8, 0.55, 0.02), "#c4cad0", -4.98, 1.4, p[1]); add(s, B(0.01, 0.16, 0.4), basic(p[0]), -4.92, 1.68, p[1], true); for (var i = 0; i < 4; i++) add(s, B(0.02, 0.07, 0.05), INK, -4.92, 1.3, p[1] - 0.15 + i * 0.1, true); });
    /* 氣體滅火、偵煙、監視器 */
    [0, 1].forEach(function (i) { add(s, C(0.15, 1.35), mat(RED, { roughness: 0.35 }), 4.55, 0.68, -3.1 + i * 0.4); add(s, new T.SphereGeometry(0.15, 20, 12), mat(RED, { roughness: 0.35 }), 4.55, 1.35, -3.1 + i * 0.4); add(s, C(0.05, 0.16), "#c4cad0", 4.55, 1.54, -3.1 + i * 0.4); });
    tube(s, [[4.55, 1.6, -3.1], [4.55, 2.4, -3.0], [4.4, 2.96, -2.4], [2, 2.98, -0.4], [-2.5, 2.98, 0.2]], 0.025, RED);
    [-4.6, 0.4].forEach(function (z) { add(s, B(10.2, 0.06, 0.06), "#aab3bc", 0, 3.07, z === -4.6 ? 0.2 : 1.6); });
    [[-2.5, 0.2], [2, 0.2], [0, 1.6]].forEach(function (p) { add(s, C(0.11, 0.05), "#f7f8f8", p[0], 3.01, p[1]); add(s, C(0.02, 0.02), basic("#ff3b1f"), p[0], 2.975, p[1], true); });
    cam(s, 3.6, 3.0, 1.6); var beacon = add(s, new T.SphereGeometry(0.1, 16, 12), basic("#5a1a10"), 4.95, 2.75, -0.4, true);
    /* 值班人員 */
    K.person(s, 0.1, 0.5, "#1c2a4a", "#6a625a").rotation.y = Math.PI;
    /* 缺失物件（只在 mess 出現） */
    var hz = new T.Group(); hz.visible = false; s.add(hz);
    [[-0.3, 0.3, 1.5, 0.1], [0.4, 0.3, 1.7, -0.2], [0.0, 0.88, 1.55, 0.3], [-0.9, 0.22, 1.9, 0.5]].forEach(function (p) { var b = add(hz, R(0.62, p[1] > 0.25 ? 0.58 : 0.44, 0.52, 0.02), p[1] > 0.5 ? "#c98d52" : "#d9a066", p[0], p[1], p[2]); b.rotation.y = p[3]; add(hz, B(0.1, 0.01, 0.5), "#f2e6c9", p[0], p[1] + (p[1] > 0.25 ? 0.292 : 0.222), p[2], true).rotation.y = p[3]; });
    var wedge = add(hz, B(0.3, 0.12, 0.16), RED, 5.45, 0.06, 1.9); wedge.rotation.y = 0.5;
    var cart = new T.Group(); cart.position.set(1.7, 0, 0.6); hz.add(cart); add(cart, R(0.7, 0.04, 0.5, 0.01), "#c4cad0", 0, 0.9, 0); add(cart, R(0.7, 0.04, 0.5, 0.01), "#c4cad0", 0, 0.3, 0); [[-.32, -.22], [.32, -.22], [-.32, .22], [.32, .22]].forEach(function (p) { add(cart, B(0.03, 0.9, 0.03), "#6d7682", p[0], 0.46, p[1]); });
    add(cart, C(0.05, 0.14, 16), "#ffffff", 0.15, 0.99, 0.05); add(cart, C(0.052, 0.02, 16), "#7a4a22", 0.15, 1.065, 0.05); add(cart, C(0.006, 0.12), RED, 0.17, 1.12, 0.05); laptop(cart, -0.12, 0.92, 0, 0.2);
    tube(hz, [[-5, 0.03, 2.7], [-4, 0.03, 2.9], [-3.1, 0.03, 2.3], [-2.4, 0.03, 0.6], [-2.2, 0.03, -0.9]], 0.022, ORG); add(hz, R(0.4, 0.06, 0.12, 0.02), "#f4f5f6", -2.2, 0.04, -0.85);
    var key = new T.Group(); key.position.set(-1.4, 1.0, -1.06); hz.add(key); add(key, C(0.012, 0.07), "#c4cad0", 0, 0, 0.02).rotation.x = Math.PI / 2; add(key, new T.TorusGeometry(0.035, 0.008, 8, 16), "#c4cad0", 0, -0.045, 0.06); add(key, B(0.05, 0.08, 0.008), RED, 0.02, -0.12, 0.06);
    var HZ = { box: 1, prop: 1, drink: 1, cord: 1, key: 1 };
    var sp = spotsOf("dc", { door: [5.25, 1.75, 2.4], log: [4.55, 1.15, 3.0], cctv: [3.6, 2.85, 1.6], rack: [-3.6, 2.3, -1.1], cool: [1.5, 2.2, -2.7], env: [3.35, 1.4, -3.4], leak: [1.5, 0.25, -2.1], ups: [-4.4, 1.7, 1.2], pdu: [-4.9, 2.05, -0.95], fire: [4.55, 1.95, -2.9], smoke: [-2.5, 2.9, 0.2], tray: [-0.6, 2.9, -1.5], box: [0, 1.4, 1.6], prop: [5.25, 2.75, 1.2], drink: [1.85, 1.55, 0.65], cord: [-3.3, 0.3, 2.5], key: [-1.4, 1.2, -1.0] });
    return {
      scene: s, fov: 36, near: 1.4, far: 24, maxPolar: 1.5, spots: sp,
      views: { overview: { p: [1.5, 6.4, 10.2], t: [-0.1, 0.9, -0.6] }, door: { p: [9.4, 2.9, 5.6], t: [5, 1.2, 1.7] }, rack: { p: [-1.2, 2.1, 2.4], t: [-2.3, 1.15, -1.6], k: 0.6 }, env: { p: [2.6, 2.9, 3.0], t: [1.7, 1.1, -2.8] }, power: { p: [-0.9, 2.7, 3.4], t: [-4.7, 1.1, 0.2] }, fire: { p: [1.4, 3.0, 1.4], t: [4.3, 1.5, -2.9] }, cable: { p: [0.6, 4.3, 3.2], t: [-2.3, 2.5, -1.4] }, mess: { p: [2.6, 6.2, 10.4], t: [0.2, 0.9, 0.2] } },
      cue: function (c) { st.mode = c; hz.visible = c === "mess"; return { heat: "env", out: "overview" }[c] || (this.views[c] ? c : "overview"); },
      update: function (dt, t) {
        var mess = st.mode === "mess", heat = st.mode === "heat", out = st.mode === "out", blink = Math.sin(t * 7) > 0;
        sp.forEach(function (p) { if (HZ[p.id] && !mess) p.on = false; });
        leds.forEach(function (l) { l.m.visible = Math.sin(t * l.f + l.p) > -0.35; }); card.visible = Math.sin(t * 2) > -0.6;
        leaf.rotation.y = ease(leaf.rotation.y, mess ? 1.35 : 0, dt, 4);
        beacon.material.color.set(heat && blink ? "#ff3b1f" : "#5a1a10"); beacon.scale.setScalar(heat && blink ? 1.5 : 1);
        envD.material.color.set(heat ? (blink ? "#ff3b1f" : "#7a1408") : "#35e07f"); crac[0].material.color.set(heat ? "#ff3b1f" : "#7fe3ff");
        upsD.material.color.set(out ? (blink ? YEL : "#7a5a00") : "#35e07f");
        lights.forEach(function (o) { o.l.intensity = ease(o.l.intensity, o.k * (out ? 0.16 : 1), dt, 2.5); }); s.environmentIntensity = ease(s.environmentIntensity, out ? 0.12 : 0.55, dt, 2.5); s.background.lerp(out ? bg1 : bg0, Math.min(1, dt * 2.5));
      }
    };
  });

  /* ════════ equip：設備管理區 ════════ */
  G3.def("equip", function () {
    var s = K.base("#e3e8eb", [-4, 13, 9, 11]), tx = faces(), st = { mode: "", t: 0 };
    floorBox(s, 12.4, 8.4, "tile", 20, 14, 0, 0); add(s, B(12.4, 3.1, 0.14), "#fbfcfc", 0, 1.55, -4.1); add(s, B(0.14, 3.1, 8.4), "#fbfcfc", -6.2, 1.55, 0); add(s, B(12.4, 0.22, 0.03), RED, 0, 2.62, -4.02, true);
    /* 機櫃、推車上的新伺服器與資產標籤、維護廠商 */
    rack(s, -5.0, -2.2, U5[1]); rack(s, -4.34, -2.2, U5[3], true);
    var cart = new T.Group(); cart.position.set(-3.3, 0, 0.9); s.add(cart); add(cart, R(1.3, 0.05, 0.9, 0.02), "#c4cad0", 0, 0.8, 0); add(cart, R(1.3, 0.05, 0.9, 0.02), "#c4cad0", 0, 0.25, 0); [[-.6, -.4], [.6, -.4], [-.6, .4], [.6, .4]].forEach(function (p) { add(cart, B(0.04, 0.8, 0.04), "#6d7682", p[0], 0.42, p[1]); add(cart, C(0.06, 0.05, 12), INK, p[0], 0.05, p[1]).rotation.z = Math.PI / 2; });
    var sv = faced(cart, 1.06, 0.2, 0.74, "server", 0, 0.93, 0); sv.rotation.y = 0; add(cart, new T.PlaneGeometry(0.5, 0.25), lit(tx.tag), 0.2, 1.032, 0.1, true).rotation.x = -Math.PI / 2;
    var ven = K.person(s, -3.7, -1.3, ORG, "#2b2320"); ven.rotation.y = Math.PI; add(ven, new T.SphereGeometry(0.17, 20, 10, 0, 6.3, 0, 1.6), YEL, 0, 1.56, 0); add(s, R(0.5, 0.28, 0.24, 0.03), RED, -3.1, 0.14, -1.5); add(s, B(0.3, 0.03, 0.04), INK, -3.1, 0.31, -1.5);
    K.person(s, -2.6, -0.9, "#1c2a4a", "#4c3426").rotation.y = -2.2;
    /* 媒體保管櫃、桌上的可攜式媒體 */
    add(s, R(1.1, 1.9, 0.8, 0.04), "#39414b", -0.9, 0.95, -3.5); add(s, B(0.95, 1.7, 0.02), "#20262e", -0.9, 0.97, -3.09, true); var wh = add(s, new T.TorusGeometry(0.13, 0.025, 8, 24), "#c4cad0", -0.6, 1.0, -3.06); add(s, C(0.03, 0.06), "#c4cad0", -0.6, 1.0, -3.06).rotation.x = Math.PI / 2; add(s, B(0.3, 0.12, 0.01), basic(YEL), -1.1, 1.55, -3.075, true);
    add(s, R(1.2, 0.05, 0.6, 0.02), "#f2f0ea", 0.55, 0.74, -3.5); [[0, -.25], [1.1, -.25], [0, .25], [1.1, .25]].forEach(function (p) { add(s, B(0.05, 0.72, 0.05), "#6d7682", p[0], 0.36, -3.5 + p[1]); });
    [[0.2, RED], [0.4, BLUE], [0.6, GREEN]].forEach(function (p, k) { add(s, R(0.06, 0.02, 0.16, 0.006), p[1], p[0], 0.78, -3.45 + k * 0.04).rotation.y = k * 0.4; }); add(s, R(0.24, 0.05, 0.34, 0.01), INK, 0.95, 0.795, -3.5); [0, 1, 2].forEach(function (k) { add(s, R(0.2, 0.045, 0.2, 0.006), "#8b94a0", 0.05, 0.79 + k * 0.05, -3.62); });
    /* 攜出檯：筆電、放行單、警衛 */
    add(s, R(1.8, 0.95, 0.7, 0.04), "#f2f0ea", 0.5, 0.48, 2.5); add(s, B(1.84, 0.06, 0.74), RED, 0.5, 0.98, 2.5); laptop(s, 0.1, 1.01, 2.5, Math.PI, "lock"); add(s, B(0.26, 0.012, 0.36), lit(tx.form), 0.95, 1.02, 2.5).rotation.y = Math.PI + 0.15;
    add(s, R(0.44, 0.32, 0.1, 0.04), "#3a4350", -0.6, 0.2, 2.2); K.person(s, 0.5, 3.3, "#1c2a4a", "#1d1d22").rotation.y = Math.PI; K.person(s, 0.3, 1.5, "#2a9aa8", "#4c3426");
    /* 送修箱 */
    add(s, B(1, 0.12, 0.8), "#b08b5a", 2.3, 0.06, 0.9); add(s, R(0.8, 0.6, 0.6, 0.02), "#d9a066", 2.3, 0.42, 0.9); add(s, B(0.36, 0.2, 0.01), "#ffffff", 2.3, 0.45, 1.205, true); add(s, B(0.1, 0.012, 0.6), "#f2e6c9", 2.3, 0.725, 0.9, true);
    /* 抹除工作站、硬碟破壞機 */
    desk(s, 2.6, -3.3, { screen: "wipe" }); add(s, R(0.3, 0.1, 0.22, 0.02), INK, 2.15, 0.82, -3.2); var hd = add(s, R(0.2, 0.04, 0.28, 0.01), mat("#c4cad0", { metalness: 0.7, roughness: 0.3 }), 2.15, 0.9, -3.2);
    add(s, R(0.9, 1.3, 0.8, 0.04), "#39414b", 4.5, 0.65, -3.3); add(s, B(0.9, 0.12, 0.02), lit(rep(tx.hazard, 2, 1)), 4.5, 1.2, -2.89, true); add(s, B(0.5, 0.06, 0.4), "#111418", 4.5, 1.31, -3.3); var jaw = add(s, B(0.46, 0.2, 0.36), mat("#8b94a0", { metalness: 0.7, roughness: 0.3 }), 4.5, 1.6, -3.3); add(s, C(0.05, 0.5), "#c4cad0", 4.5, 1.95, -3.3);
    add(s, B(0.9, 0.9, 0.04), "#39414b", 4.5, 1.75, -3.68); var lamp = add(s, C(0.05, 0.03), basic("#35e07f"), 4.2, 1.05, -2.89, true); lamp.rotation.x = Math.PI / 2;
    add(s, R(0.4, 0.3, 0.3, 0.02), BLUE, 5.3, 0.15, -2.9); var bits = [0, 1, 2].map(function (k) { var b = add(s, B(0.12, 0.02, 0.1), "#8b94a0", 5.22 + k * 0.08, 0.32, -2.9 + (k - 1) * 0.06); b.rotation.set(k, k * 2, 0.3); return b; });
    /* 待報廢籠 */
    var cg = new T.Group(); cg.position.set(4.3, 0, 1.9); s.add(cg); var cm = new T.MeshStandardMaterial({ map: rep(tx.mesh, 8, 7), transparent: true, side: T.DoubleSide, alphaTest: 0.3, roughness: 0.6 });
    [[0, 1.1, 0], [0, -1.1, 0], [1.2, 0, 1], [-1.2, 0, 1]].forEach(function (p) { var m = add(cg, new T.PlaneGeometry(p[2] ? 2.2 : 2.4, 2), cm, p[0], 1, p[1], true); m.rotation.y = p[2] ? Math.PI / 2 : 0; });
    [[-1.2, -1.1], [1.2, -1.1], [-1.2, 1.1], [1.2, 1.1]].forEach(function (p) { add(cg, B(0.06, 2.05, 0.06), "#5c6672", p[0], 1.02, p[1]); }); add(cg, B(2.46, 0.06, 0.06), "#5c6672", 0, 2.03, 1.1); add(cg, B(2.46, 0.06, 0.06), "#5c6672", 0, 2.03, -1.1);
    add(cg, R(0.1, 0.14, 0.05, 0.02), YEL, 0.3, 1.05, 1.14); add(cg, B(0.4, 0.25, 0.01), "#ffffff", -0.5, 1.5, 1.12, true); add(cg, B(0.3, 0.05, 0.012), RED, -0.5, 1.55, 1.125, true);
    [[-0.6, 0.25, -0.4, 0], [-0.6, 0.72, -0.4, 0.2], [0.3, 0.25, -0.5, 0.1], [0.5, 0.2, 0.4, 0.5]].forEach(function (p) { add(cg, R(0.5, 0.44, 0.48, 0.02), "#d7dbde", p[0], p[1], p[2]).rotation.y = p[3]; });
    add(cg, R(0.56, 0.4, 0.05, 0.01), INK, 0.3, 0.68, -0.5).rotation.x = -0.2; faced(cg, 0.53, 0.1, 0.8, "server", -0.3, 0.1, 0.45).rotation.y = 0.4;
    plant(s, -5.6, 3.5); cam(s, 5.4, 2.85, -3.8);
    var H0 = V(2.15, 0.9, -3.2), H1 = V(3.4, 1.9, -3.25), H2 = V(4.5, 1.4, -3.3);
    return {
      scene: s, fov: 36, near: 1.4, far: 24, maxPolar: 1.5,
      spots: spotsOf("equip", { tag: [-3.1, 1.3, 1.0], server: [-4.7, 2.3, -1.8], maint: [-3.7, 1.95, -1.3], laptop: [0.1, 1.4, 2.5], pass: [0.95, 1.25, 2.5], media: [-0.9, 2.15, -3.1], usb: [0.45, 1.05, -3.4], repair: [2.3, 1.0, 0.9], wipe: [2.6, 1.55, -3.4], crush: [4.5, 2.35, -3.2], scrap: [4.3, 2.35, 1.9] }),
      views: { overview: { p: [0.4, 7, 10.8], t: [0, 0.8, -0.6] }, asset: { p: [-2.9, 3.1, 3.6], t: [-3.2, 0.95, 0.9], k: 0.6 }, maint: { p: [-1.4, 2.9, 2.6], t: [-4.2, 1.1, -1.8] }, offsite: { p: [2.6, 3.1, 6.6], t: [0.4, 1, 2.4] }, media: { p: [0.9, 2.8, 0.6], t: [-0.3, 1.1, -3.5] }, dispose: { p: [2.4, 3.3, 1.4], t: [3.6, 1.1, -3.2] }, scrap: { p: [8, 3.8, 6.4], t: [4.2, 0.9, 1.6] } },
      cue: function (c) { st.mode = c; st.t = 0; return this.views[c] ? c : "overview"; },
      update: function (dt, t) {
        wh.rotation.z = Math.sin(t * 0.6) * 0.4; var on = st.mode === "dispose", k = 0, crush = 0;
        if (on) { st.t = (st.t + dt) % 6; k = st.t; crush = k > 3.2 && k < 4.2 ? 1 : 0; }
        if (!on || k < 1) hd.position.copy(H0); else if (k < 2) hd.position.lerpVectors(H0, H1, k - 1); else if (k < 3) hd.position.lerpVectors(H1, H2, k - 2); else hd.position.copy(H2);
        hd.visible = !on || k < 3.6; hd.scale.y = crush ? 0.4 : 1; jaw.position.y = ease(jaw.position.y, crush ? 1.44 : 1.6, dt, 14);
        lamp.material.color.set(crush ? "#ff3b1f" : "#35e07f"); bits.forEach(function (b) { b.visible = !on || k > 3.8; });
      }
    };
  });
})();
