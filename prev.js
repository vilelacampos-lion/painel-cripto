// Apostas dos mercados de previsão (Polymarket e Kalshi) sobre o BTC tocar US$ 100 mil e US$ 40/35/30 mil.
// As duas APIs não liberam CORS para o navegador; uma GitHub Action lê as duas a cada 2 horas e grava data/prev.json.
(function () {
  "use strict";
  var ALVOS = [["alta", 100000], ["baixa", 40000], ["baixa", 35000], ["baixa", 30000]];
  var FONTES = ["Polymarket", "Kalshi"];
  var dados = null, preco = null;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function pc(p) { return p == null ? "—" : p < 0.01 ? "<1%" : (p * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%"; }
  function mil(v) { return "US$ " + (v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mil"; }
  function sinal(v, d) { return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function dataBR(iso) { var p = iso.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function dias(iso) { return Math.max(0, Math.ceil((Date.parse(iso + "T23:59:59-05:00") - Date.now()) / 864e5)); }

  // variação em pontos percentuais contra a leitura de ~7 dias atrás (exige pelo menos 5 dias de histórico)
  function delta(l) {
    var h = (dados.hist || {})[l.id]; if (!h || h.length < 2) return null;
    var alvo = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10), ref = null;
    h.forEach(function (x) { if (x[0] <= alvo) ref = x; });
    if (!ref) { ref = h[0]; if ((Date.now() - Date.parse(ref[0])) / 864e5 < 5) return null; }
    return (l.p - ref[1]) * 100;
  }

  function linhasDe(dir, alvo) { return (dados.linhas || []).filter(function (l) { return l.dir === dir && l.alvo === alvo; }); }

  function bloco(dir, alvo) {
    var ls = linhasDe(dir, alvo), box = el("div", "pv-bloco" + (dir === "alta" ? " pv-largo" : ""));
    var cab = el("div", "pv-cab");
    cab.append(el("span", "pv-dir " + (dir === "alta" ? "up" : "dn"), dir === "alta" ? "↑ Tocar" : "↓ Tocar"), el("b", "pv-alvo", mil(alvo)));
    if (preco) cab.appendChild(el("span", "pv-dist", (dir === "alta" ? "precisa subir " : "precisa cair ") + sinal((alvo / preco - 1) * 100, 1) + "%"));
    box.appendChild(cab);
    if (!ls.length) { box.appendChild(el("p", "pv-vazio", "Sem mercado aberto para este preço.")); return box; }
    var prazos = Array.from(new Set(ls.map(function (l) { return l.prazo; }))).sort().slice(0, 5);
    var cx = el("div", "pv-prazos"); box.appendChild(cx);
    prazos.forEach(function (pz) {
      var g = el("div", "pv-prazo");
      var t = el("div", "pv-pt"); t.append(el("span", null, "até " + dataBR(pz)), el("span", "pv-dias", dias(pz) + " dias")); g.appendChild(t);
      FONTES.forEach(function (f) {
        var l = ls.filter(function (x) { return x.fonte === f && x.prazo === pz; })[0], r = el("div", "pv-lin pv-" + f.toLowerCase());
        r.appendChild(el("span", "pv-f", f));
        var barra = el("span", "pv-barra"), i = el("i"); i.style.setProperty("--w", l ? Math.max(0.6, l.p * 100) + "%" : "0%"); barra.appendChild(i); r.appendChild(barra);
        r.appendChild(el("b", "pv-p", l ? pc(l.p) : "—"));
        if (!l) r.classList.add("pv-sem");
        var d = l ? delta(l) : null, dv = el("span", "pv-d" + (d == null ? "" : Math.abs(d) < 0.5 ? "" : d > 0 ? (dir === "alta" ? " up" : " dn") : (dir === "alta" ? " dn" : " up")), d == null ? "" : sinal(d, 1) + " p.p. 7d");
        r.appendChild(dv);
        if (l) { r.title = l.titulo || ""; }
        g.appendChild(r);
      });
      cx.appendChild(g);
    });
    return box;
  }

  function maisProx(dir, alvo, fonte) {
    var ls = linhasDe(dir, alvo).filter(function (l) { return !fonte || l.fonte === fonte; }).sort(function (a, b) { return a.prazo < b.prazo ? -1 : 1; });
    return ls[0] || null;
  }

  function cruza() {
    var box = $("pv-cruza"); if (!box || !dados) return;
    var out = [];
    // 1. Concordância entre as casas no prazo comum mais curto
    var div = [];
    ALVOS.forEach(function (a) {
      var ls = linhasDe(a[0], a[1]), pol = {}, kal = {};
      ls.forEach(function (l) { (l.fonte === "Kalshi" ? kal : pol)[l.prazo] = l; });
      var comum = Object.keys(pol).filter(function (k) { return kal[k]; }).sort()[0];
      if (comum) div.push([a[1], comum, pol[comum].p, kal[comum].p]);
    });
    if (div.length) {
      var fortes = div.filter(function (x) { return Math.abs(x[2] - x[3]) >= 0.05; });
      out.push(["Polymarket × Kalshi", fortes.length
        ? fortes.map(function (x) { return mil(x[0]) + " até " + dataBR(x[1]) + ": " + pc(x[2]) + " × " + pc(x[3]); }).join("; ") + ". Diferença de 5 p.p. ou mais: as regras de apuração não são iguais (fonte de preço, toque de 1 minuto) e a liquidez muda de uma casa para a outra. Vale a média, com cautela."
        : "As duas casas estão a menos de 5 p.p. uma da outra nos prazos em comum: o preço das apostas é consistente.", fortes.length ? "warn" : "good"]);
    }
    // 2. Assimetria queda × alta no mesmo prazo
    var up = maisProx("alta", 100000), dn = null;
    if (up) dn = linhasDe("baixa", 40000).filter(function (l) { return l.prazo === up.prazo; }).sort(function (a, b) { return b.vol - a.vol; })[0];
    if (up && dn) {
      var r = dn.p / Math.max(up.p, 0.005);
      out.push(["Queda × alta no mesmo prazo", "Até " + dataBR(up.prazo) + ", tocar US$ 40 mil (" + pc(dn.p) + ") é " + (r >= 10 ? "mais de 10" : r.toLocaleString("pt-BR", { maximumFractionDigits: 1 })) + " vezes mais provável que tocar US$ 100 mil (" + pc(up.p) + "), segundo as apostas. A cauda que o mercado paga para se proteger é a de baixa.", r > 3 ? "bad" : ""]);
    }
    // 3. US$ 100 mil no prazo mais longo
    var longe = linhasDe("alta", 100000).sort(function (a, b) { return a.prazo < b.prazo ? 1 : -1; })[0];
    if (longe) out.push(["Recuperação dos US$ 100 mil", "No prazo mais longo listado (até " + dataBR(longe.prazo) + ", " + longe.fonte + "), a chance é de " + pc(longe.p) + ". " + (longe.p < 0.35 ? "Recuperação para os seis dígitos não é o cenário base das apostas." : longe.p > 0.6 ? "As apostas já tratam a volta aos seis dígitos como cenário base." : "As apostas tratam a volta aos seis dígitos como possível, mas sem consenso."), longe.p < 0.35 ? "bad" : longe.p > 0.6 ? "good" : ""]);
    // 4. Heatmap de liquidações
    var lq = window.painelLiq;
    if (lq && lq.ativo === "BTC" && lq.abaixo && lq.abaixo.length && preco) {
      var l1 = lq.abaixo[0], k40 = maisProx("baixa", 40000), a40 = k40 ? linhasDe("baixa", 40000).filter(function (l) { return l.prazo === k40.prazo; }) : [];
      out.push(["Heatmap de liquidações (" + lq.faixa + ")", "A maior faixa estimada de longs está em US$ " + Math.round(l1.p).toLocaleString("pt-BR") + " (" + sinal((l1.p / preco - 1) * 100, 1) + "%). " +
        (l1.p > 40000 ? "Ela fica entre o preço e US$ 40 mil: para chegar lá o BTC precisa atravessá-la, e liquidações forçadas nessa faixa podem acelerar a queda. Se ela for varrida sem o preço afundar, é sinal de que os vendedores perderam força." : "Ela fica abaixo de US$ 40 mil: um toque em 40 mil ainda não dispararia a maior cascata estimada.") +
        (a40.length ? " Aposta em US$ 40 mil até " + dataBR(k40.prazo) + ": " + a40.map(function (l) { return l.fonte + " " + pc(l.p); }).join(" · ") + "." : ""), "warn"]);
    }
    // 5. Placar
    var d = window.painelUltimo;
    if (d && d.a === "BTC" && d.vies && dn) out.push(["Viés Curto Prazo do placar", d.vies.curtoLab.charAt(0).toUpperCase() + d.vies.curtoLab.slice(1) + (d.vies.curto <= -0.33 ? ": placar técnico e apostas apontam para o mesmo lado, mais risco de baixa no curto prazo." : d.vies.curto >= 0.33 ? ": o placar técnico melhorou, mas as apostas ainda pagam caro a proteção de baixa. Divergência a observar." : ": o placar técnico não aponta direção; quem carrega o viés de baixa são as apostas."), ""]);
    box.replaceChildren();
    out.forEach(function (l) {
      var li = el("li", l[2] || null); li.append(el("b", null, l[0]), el("span", null, l[1])); box.appendChild(li);
    });
  }

  function desenha() {
    var g = $("pv-grade"); if (!g || !dados) return;
    g.replaceChildren();
    ALVOS.forEach(function (a) { g.appendChild(bloco(a[0], a[1])); });
    var f = dados.fontes || {}, st = $("pv-status");
    if (st) {
      var at = new Date(dados.atualizado), falha = FONTES.filter(function (x) { return f[x] && f[x].ok === false; });
      st.textContent = "Leitura das " + at.toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }) + " de " + at.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) + " (Brasília)." + (falha.length ? " Sem leitura nova de " + falha.join(" e ") + ": mostrando a última disponível." : "");
      st.className = "pv-status" + (falha.length || Date.now() - at > 6 * 36e5 ? " warn" : "");
    }
    cruza();
  }

  function carrega() {
    var h = Math.floor(Date.now() / 9e5);
    Promise.all([
      fetch("data/prev.json?t=" + h).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }),
      fetch("https://fapi.binance.com/fapi/v1/ticker/price?symbol=BTCUSDT").then(function (r) { return r.json(); }).catch(function () { return null; })
    ]).then(function (x) {
      dados = x[0];
      if (x[1] && isFinite(+x[1].price)) preco = +x[1].price;
      else if (window.painelUltimo && window.painelUltimo.a === "BTC") preco = window.painelUltimo.p;
      desenha();
    }).catch(function () { var st = $("pv-status"); if (st) { st.textContent = "Não foi possível carregar as apostas agora."; st.className = "pv-status warn"; } });
  }

  function inicia() {
    if (!$("pv-grade")) return;
    carrega(); setInterval(carrega, 15 * 6e4);
    addEventListener("painel:liq", cruza); addEventListener("painel:leitura", cruza);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicia); else inicia();
})();
