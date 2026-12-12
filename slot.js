/* Efeito caça-níquel nos números: quando um número aparece ou muda, e também depois de rolar a página mais de 15 linhas,
   os dígitos giram e travam da esquerda para a direita. O texto real fica no lugar (invisível durante o giro);
   por cima, o ::after mostra os dígitos sorteados, passados pela variável --slot. */
(function () {
  "use strict";
  if (!("MutationObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var PULA = "script,style,svg,canvas,textarea,input,select,option,.cadeia,.satoshi,.idioma-menu,.pv-pt,.pv-status";
  var DIG = /\d/, LINHAS15 = 300, ult = new WeakMap(), ativos = new Map(), pend = new Set(), ag = false, uq = 0;

  function alvo(no) {
    var el = no.nodeType === 3 ? no.parentElement : no;
    if (!el || !el.isConnected || el.children.length || el.closest(PULA)) return null;
    var t = el.textContent; return DIG.test(t) && t.length <= 26 ? el : null;
  }
  function coleta(no, dest) {
    if (no.nodeType === 1 && no.children.length) { var w = document.createTreeWalker(no, NodeFilter.SHOW_TEXT); for (var n = w.nextNode(); n; n = w.nextNode()) { var a = alvo(n); if (a) dest.add(a); } }
    else { var e = alvo(no); if (e) dest.add(e); }
  }
  function sorteia(f, trav) { var s = "", k = 0; for (var i = 0; i < f.length; i++) { var c = f[i]; if (DIG.test(c)) { s += k < trav ? c : String(Math.floor(Math.random() * 10)); k++; } else s += c; } return s; }
  function poe(el, s) { el.style.setProperty("--slot", JSON.stringify(s)); }
  function gira(el, forca) {
    if (!el.isConnected) return; var f = el.textContent;
    if (!DIG.test(f) || (!forca && ult.get(el) === f)) return; ult.set(el, f);
    if (forca && ativos.has(el)) return;
    var nd = (f.match(/\d/g) || []).length;
    if (!ativos.has(el)) { el.style.setProperty("--slot-c", getComputedStyle(el).color); poe(el, sorteia(f, 0)); el.classList.add("slot-on"); }
    ativos.set(el, { f: f, nd: nd, t0: performance.now() + Math.random() * 200, dur: 1500 });
  }
  function fim(el) {
    ativos.delete(el); el.classList.remove("slot-on"); el.style.removeProperty("--slot"); el.style.removeProperty("--slot-c");
    if (el.isConnected) { el.classList.remove("slot-fim"); void el.offsetWidth; el.classList.add("slot-fim"); setTimeout(function () { el.classList.remove("slot-fim"); }, 500); }
  }
  var rodando = false;
  function passo(t) {
    if (t - uq < 70) { requestAnimationFrame(passo); return; } uq = t;
    ativos.forEach(function (s, el) {
      if (!el.isConnected || el.textContent !== s.f) { fim(el); return; }
      var p = (t - s.t0) / s.dur; if (p < 0) return; if (p >= 1) { fim(el); return; }
      poe(el, sorteia(s.f, p < 0.4 ? 0 : Math.floor((p - 0.4) / 0.6 * (s.nd + 1))));
    });
    if (ativos.size) requestAnimationFrame(passo); else rodando = false;
  }
  function roda() { if (!rodando && ativos.size) { rodando = true; requestAnimationFrame(passo); } }
  function inicia() { ag = false; pend.forEach(function (el) { gira(el, false); }); pend.clear(); roda(); }
  var base = document.body;
  new MutationObserver(function (recs) {
    recs.forEach(function (r) { if (r.type === "characterData") coleta(r.target, pend); else r.addedNodes.forEach(function (n) { if (n.nodeType === 1 || n.nodeType === 3) coleta(n, pend); }); });
    if (pend.size && !ag) { ag = true; requestAnimationFrame(inicia); }
  }).observe(base, { childList: true, characterData: true, subtree: true });

  // Rolagem: depois de andar mais de 15 linhas (para cima ou para baixo), gira de novo os números visíveis quando a rolagem para
  var pos = new WeakMap(), acum = 0, espera = 0, se = document.scrollingElement || document.documentElement;
  pos.set(se, se.scrollTop);
  function visiveis() {
    var s = new Set(), H = innerHeight, W = innerWidth; coleta(base, s);
    s.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < H && r.right > 0 && r.left < W && r.width > 0) gira(el, true); });
    roda();
  }
  document.addEventListener("scroll", function (e) {
    var t = e.target === document ? (document.scrollingElement || document.documentElement) : e.target;
    if (!t || t.scrollTop == null) return;
    var y = t.scrollTop, a = pos.has(t) ? pos.get(t) : y; pos.set(t, y); acum += Math.abs(y - a);
    clearTimeout(espera);
    espera = setTimeout(function () { if (acum > LINHAS15) visiveis(); acum = 0; }, 180);
  }, { capture: true, passive: true });

  coleta(base, pend); if (pend.size) { ag = true; requestAnimationFrame(inicia); }
})();
