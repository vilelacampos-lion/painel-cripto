/* Efeito caça-níquel nos números: quando um número aparece ou muda, os dígitos giram e travam da esquerda para a direita.
   O texto real fica no lugar (só fica invisível durante o giro); por cima, um atributo data-slot mostra os dígitos sorteados. */
(function () {
  "use strict";
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var DIG = /\d/, PULA = "script,style,svg,canvas,textarea,input,select,option,.cadeia,.satoshi,.idioma-menu";
  var ultimo = new WeakMap(), ativos = new Map(), pend = new Set(), agendado = false;

  function alvoDe(no) {
    var el = no.nodeType === 3 ? no.parentElement : no;
    if (!el || !el.isConnected || el.children.length) return null;
    if (el.closest(PULA)) return null;
    var t = el.textContent;
    if (!DIG.test(t) || t.length > 26) return null;
    return el;
  }
  function coleta(no) {
    if (no.nodeType === 1 && no.children.length) {
      var w = document.createTreeWalker(no, NodeFilter.SHOW_TEXT);
      for (var n = w.nextNode(); n; n = w.nextNode()) { var a = alvoDe(n); if (a) pend.add(a); }
    } else { var e = alvoDe(no); if (e) pend.add(e); }
  }
  function sorteia(final, travados) {
    var s = "", k = 0;
    for (var i = 0; i < final.length; i++) {
      var c = final[i];
      if (DIG.test(c)) { s += k < travados ? c : String(Math.floor(Math.random() * 10)); k++; } else s += c;
    }
    return s;
  }
  function inicia() {
    agendado = false;
    pend.forEach(function (el) {
      if (!el.isConnected) return;
      var final = el.textContent;
      if (!DIG.test(final) || ultimo.get(el) === final) return;
      ultimo.set(el, final);
      var nd = (final.match(/\d/g) || []).length;
      if (!ativos.has(el)) { el.style.setProperty("--slot-c", getComputedStyle(el).color); el.setAttribute("data-slot", sorteia(final, 0)); el.classList.add("slot-on"); }
      ativos.set(el, { final: final, nd: nd, t0: performance.now() + Math.random() * 120, dur: 650 + nd * 55 });
    });
    pend.clear();
    if (ativos.size) requestAnimationFrame(passo);
  }
  var ultQuadro = 0;
  function passo(agora) {
    if (agora - ultQuadro < 45) { requestAnimationFrame(passo); return; }
    ultQuadro = agora;
    ativos.forEach(function (s, el) {
      if (!el.isConnected || el.textContent !== s.final) { termina(el); return; }
      var p = (agora - s.t0) / s.dur;
      if (p >= 1) { termina(el); return; }
      var trav = p < 0.45 ? 0 : Math.floor((p - 0.45) / 0.55 * (s.nd + 1));
      el.setAttribute("data-slot", sorteia(s.final, trav));
    });
    if (ativos.size) requestAnimationFrame(passo);
  }
  function termina(el) {
    ativos.delete(el); el.classList.remove("slot-on"); el.removeAttribute("data-slot"); el.style.removeProperty("--slot-c");
    if (el.isConnected) { el.classList.remove("slot-fim"); void el.offsetWidth; el.classList.add("slot-fim"); setTimeout(function () { el.classList.remove("slot-fim"); }, 500); }
  }
  var obs = new MutationObserver(function (recs) {
    recs.forEach(function (r) {
      if (r.type === "characterData") coleta(r.target);
      else r.addedNodes.forEach(function (n) { if (n.nodeType === 1 || n.nodeType === 3) coleta(n); });
    });
    if (pend.size && !agendado) { agendado = true; requestAnimationFrame(inicia); }
  });
  function liga() {
    obs.observe(document.body, { childList: true, characterData: true, subtree: true });
    coleta(document.body); if (pend.size) { agendado = true; requestAnimationFrame(inicia); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", liga); else liga();
})();
