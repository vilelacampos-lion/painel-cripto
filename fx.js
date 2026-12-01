// Efeitos visuais do painel: rede de blocos ao fundo, luz que segue o cursor, moeda 3D,
// cartões com inclinação 3D, revelação ao rolar, faixa de cotações e destaque de mudança de preço.
(function () {
  "use strict";
  var calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
  function $(id) { return document.getElementById(id); }
  var L = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
  function px(v) { var a = Math.abs(v); return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: a >= 1000 ? 0 : a >= 10 ? 2 : 4 }).format(v); }

  // ---------- Rede de blocos (canvas) ----------
  var cv = $("rede"), cx = cv && cv.getContext("2d"), nos = [], W = 0, H = 0, dpr = 1, mouse = { x: -999, y: -999 }, raf = 0;
  function dimensiona() {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.min(90, Math.round(W * H / 21000));
    while (nos.length < n) nos.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, s: 2 + Math.random() * 2.5, b: Math.random() < .18 });
    nos.length = n;
  }
  function quadro() {
    cx.clearRect(0, 0, W, H);
    for (var i = 0; i < nos.length; i++) {
      var a = nos[i];
      if (!calmo) { a.x += a.vx; a.y += a.vy; if (a.x < 0 || a.x > W) a.vx *= -1; if (a.y < 0 || a.y > H) a.vy *= -1; }
      for (var j = i + 1; j < nos.length; j++) {
        var b = nos[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < 19600) { cx.strokeStyle = "rgba(247,147,26," + (0.16 * (1 - d2 / 19600)) + ")"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); }
      }
      var mx = a.x - mouse.x, my = a.y - mouse.y, m2 = mx * mx + my * my;
      if (m2 < 32400) { cx.strokeStyle = "rgba(255,255,255," + (0.35 * (1 - m2 / 32400)) + ")"; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(mouse.x, mouse.y); cx.stroke(); }
      cx.fillStyle = a.b ? "rgba(255,255,255,.75)" : "rgba(247,147,26,.8)";
      cx.save(); cx.translate(a.x, a.y); cx.rotate(Math.PI / 4); cx.fillRect(-a.s / 2, -a.s / 2, a.s, a.s); cx.restore();
    }
    if (!calmo) raf = requestAnimationFrame(quadro);
  }
  if (cx) {
    dimensiona(); quadro();
    addEventListener("resize", function () { dimensiona(); if (calmo) quadro(); });
    document.addEventListener("visibilitychange", function () { if (calmo) return; cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(quadro); });
  }

  // ---------- Seletores: indicador que desliza até a opção ativa ----------
  function ajustaSeg() {
    document.querySelectorAll(".seg").forEach(function (sg) {
      var ind = sg.querySelector(".seg-ind"), at = sg.querySelector('button[aria-pressed="true"]'); if (!ind || !at) return;
      ind.style.width = at.offsetWidth + "px"; ind.style.transform = "translateX(" + at.offsetLeft + "px)";
    });
  }
  if ("MutationObserver" in window) new MutationObserver(ajustaSeg).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
  addEventListener("resize", ajustaSeg); if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustaSeg); setTimeout(ajustaSeg, 400);

  // ---------- Fale conosco: monta o e-mail só no clique (dificulta a coleta por robôs de spam) ----------
  var fale = $("fale-conosco");
  if (fale) {
    var montaMail = function () { fale.href = "mailto:" + fale.dataset.u + "@" + fale.dataset.d + "?subject=" + encodeURIComponent("Painel cripto"); };
    fale.addEventListener("pointerdown", montaMail); fale.addEventListener("focus", montaMail); fale.addEventListener("click", montaMail);
  }

  // ---------- Luz que segue o cursor ----------
  var luz = $("luz");
  addEventListener("pointermove", function (e) {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (luz) { luz.style.setProperty("--lx", e.clientX + "px"); luz.style.setProperty("--ly", e.clientY + "px"); }
  }, { passive: true });
  document.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });

  // ---------- Moeda 3D ----------
  var wrap = $("coin-wrap"), coin = $("coin"), hero = $("topo");
  if (coin) {
    for (var k = 0; k < 25; k++) { var e = document.createElement("i"); e.style.transform = "translateZ(" + (-6.6 + k * 0.55).toFixed(2) + "px)"; coin.insertBefore(e, coin.firstChild); }
    if (hero && fino && !calmo) {
      hero.addEventListener("pointermove", function (ev) {
        var r = hero.getBoundingClientRect(), fx = (ev.clientX - r.left) / r.width, fy = (ev.clientY - r.top) / r.height, dx = fx - .5, dy = fy - .5;
        wrap.style.transform = "rotateX(" + (-dy * 22) + "deg) rotateY(" + (dx * 30) + "deg)";
        hero.style.setProperty("--hx", (fx * 100).toFixed(1) + "%"); hero.style.setProperty("--hy", (fy * 100).toFixed(1) + "%");
        coin.style.setProperty("--sx", (30 + dx * 60).toFixed(1) + "%"); coin.style.setProperty("--sy", (24 + dy * 50).toFixed(1) + "%");
      });
      hero.addEventListener("pointerleave", function () { wrap.style.transform = ""; coin.style.removeProperty("--sx"); coin.style.removeProperty("--sy"); });
      wrap.style.transition = "transform .45s cubic-bezier(.2,.8,.2,1)";
    }
    wrap.addEventListener("click", function () {
      if (!calmo) { coin.classList.remove("turbo"); void coin.offsetWidth; coin.classList.add("turbo"); }
      chuva();
    });
    coin.addEventListener("animationend", function (ev) { if (ev.animationName === "turbo" || ev.animationName === "hx-turbo") coin.classList.remove("turbo"); });
  }
  function chuva() {
    if (calmo || !wrap) return;
    var r = wrap.getBoundingClientRect(), cxp = r.left + r.width / 2, cyp = r.top + r.height / 2;
    for (var i = 0; i < 18; i++) {
      var s = document.createElement("span"), ang = Math.random() * Math.PI * 2, dist = 80 + Math.random() * 160, tam = 14 + Math.random() * 22;
      s.textContent = "₿"; s.setAttribute("aria-hidden", "true");
      s.style.cssText = "position:fixed;left:" + cxp + "px;top:" + cyp + "px;z-index:50;pointer-events:none;font:700 " + tam + "px/1 'Space Grotesk',sans-serif;color:" + (i % 3 ? "#f7931a" : "#fff") + ";text-shadow:0 0 12px rgba(247,147,26,.8)";
      document.body.appendChild(s);
      s.animate([{ transform: "translate(-50%,-50%) scale(.4) rotate(0)", opacity: 1 },
        { transform: "translate(calc(-50% + " + Math.cos(ang) * dist + "px), calc(-50% + " + (Math.sin(ang) * dist + 120) + "px)) scale(1) rotate(" + (Math.random() * 540 - 270) + "deg)", opacity: 0 }],
        { duration: 1100 + Math.random() * 600, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = (function (el) { return function () { el.remove(); }; })(s);
    }
  }

  // ---------- Cartões: inclinação 3D e revelação ao rolar ----------
  var cards = Array.prototype.slice.call(document.querySelectorAll(".pc > .card, .pc > .grid > .card, .pc > .grid-w > .card"));
  if (fino && !calmo) cards.forEach(function (c) {
    c.addEventListener("pointermove", function (ev) {
      var r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height, f = r.width > 700 ? 2.2 : 6;
      c.style.setProperty("--ry", ((x - .5) * f) + "deg"); c.style.setProperty("--rx", (-(y - .5) * f) + "deg");
      c.style.setProperty("--mx", (x * 100) + "%"); c.style.setProperty("--my", (y * 100) + "%");
    });
    c.addEventListener("pointerleave", function () { c.style.setProperty("--ry", "0deg"); c.style.setProperty("--rx", "0deg"); });
  });
  if ("IntersectionObserver" in window && !calmo) {
    var io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }); }, { threshold: 0.08 });
    cards.forEach(function (c, i) { c.classList.add("revela"); c.style.transitionDelay = (i % 4) * 60 + "ms"; io.observe(c); setTimeout(function () { c.style.transitionDelay = ""; }, 1500); });
  }

  // ---------- Botão Atualizar ----------
  var bt = $("atualizar");
  if (bt) bt.addEventListener("click", function () { bt.classList.add("girando"); });

  // ---------- Faixa de cotações e destaque de preço ----------
  var ultimo = {};
  addEventListener("painel:dados", function (ev) {
    var d = ev.detail || {}, mk = d.mk || {}, itens = [];
    (d.ids || []).concat([["Ouro (oz)", "pax-gold"]]).forEach(function (p) {
      var m = mk[p[1]]; if (!m || m.current_price == null) return;
      var v = m.price_change_percentage_24h_in_currency != null ? m.price_change_percentage_24h_in_currency : m.price_change_percentage_24h;
      itens.push('<span class="tk"><b>' + p[0] + "</b>US$ " + px(m.current_price) + (v != null ? ' <span class="' + (v >= 0 ? "good" : "bad") + '">' + (v >= 0 ? "▲ +" : "▼ −") + L.format(Math.abs(v)) + "%</span>" : "") + "</span>");
    });
    function par(nome, q) {
      if (!q || !isFinite(q.v)) return;
      var v = q.p;
      itens.push('<span class="tk"><b>' + nome + "</b>R$ " + q.v.toFixed(3).replace(".", ",") + (isFinite(v) ? ' <span class="' + (v >= 0 ? "good" : "bad") + '">' + (v >= 0 ? "▲ +" : "▼ −") + L.format(Math.abs(v)) + "%</span>" : "") + "</span>");
    }
    var pr = d.pares || {};
    if (pr.usd) par("USD/BRL", pr.usd); else if (d.fx) par("USD/BRL", { v: d.fx });
    par("USDT/BRL", d.usdt);
    par("EUR/BRL", pr.eur);
    var tr = $("ticker-track");
    if (tr && itens.length) tr.innerHTML = itens.join("") + itens.join("");
    if (bt) bt.classList.remove("girando");
    var el = $("px-usd"), ant = ultimo[d.ativo];
    if (el && ant && d.preco && d.preco !== ant) { el.classList.remove("flash-up", "flash-dn"); void el.offsetWidth; el.classList.add(d.preco > ant ? "flash-up" : "flash-dn"); }
    if (d.preco) ultimo[d.ativo] = d.preco;
  });
})();
