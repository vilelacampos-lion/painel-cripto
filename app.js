// Painel cripto — roda inteiro no navegador de quem abre, buscando dados em APIs públicas.
(function () {
  "use strict";
  var L = d3.formatLocale({ decimal: ",", thousands: ".", grouping: [3], currency: ["US$ ", ""] });
  var n0 = L.format(",.0f"), n1 = L.format(",.1f"), n2 = L.format(",.2f"), n3 = L.format(",.3f"), n4 = L.format(",.4f");
  function ok(v) { return v != null && isFinite(v); }
  function sign(v) { return v > 0 ? "+" : v < 0 ? "−" : ""; }
  function px(x) { var a = Math.abs(x); return a >= 1000 ? n0(x) : a >= 10 ? n2(x) : a >= 1 ? n3(x) : n4(x); }
  function usd(v) { return ok(v) ? "US$ " + px(v) : "—"; }
  function brl(v) { return ok(v) ? "R$ " + px(v) : "—"; }
  function pct(v, k) { return ok(v) ? sign(v) + L.format(",." + (k == null ? 1 : k) + "f")(Math.abs(v)) + "%" : "—"; }
  function dc(v, k) { return ok(v) ? (v < 0 ? "−" : "") + L.format(",." + k + "f")(Math.abs(v)) : "—"; }
  function r1(x) { return ok(x) ? Math.round(x * 10) / 10 : null; }
  function r2(x) { return ok(x) ? Math.round(x * 100) / 100 : null; }
  function $(id) { return document.getElementById(id); }
  function txt(id, s, cls) { var e = $(id); if (!e) return; e.textContent = s; e.classList.remove("good", "bad", "warn"); if (cls) e.classList.add(cls); }
  function tone(v) { return !ok(v) || v === 0 ? null : v > 0 ? "good" : "bad"; }

  var ATIVOS = {
    BTC: { nome: "Bitcoin", cg: "bitcoin", cb: "BTC-USD", okx: "BTC-USDT", by: "BTCUSDT" },
    ETH: { nome: "Ethereum", cg: "ethereum", cb: "ETH-USD", okx: "ETH-USDT", by: "ETHUSDT" },
    SOL: { nome: "Solana", cg: "solana", cb: "SOL-USD", okx: "SOL-USDT", by: "SOLUSDT" },
    XRP: { nome: "XRP", cg: "ripple", cb: "XRP-USD", okx: "XRP-USDT", by: "XRPUSDT" }
  };
  var PER = {
    D: { nome: "diário", un: "dias", curta: 200, longa: 300, janela: 30, max: 365 },
    W: { nome: "semanal", un: "semanas", curta: 200, longa: 300, janela: 52, max: 520 },
    M: { nome: "mensal", un: "meses", curta: 20, longa: 50, janela: 12, max: 240 }
  };
  var COR = ["var(--c0)", "var(--c1)", "var(--c2)"], CORHEX = ["#4c8df6", "#e8743b", "#3fae8c"];

  var st = (function () { var m = (location.hash || "").match(/^#(BTC|ETH|SOL|XRP)-(D|W|M)$/); return { ativo: m ? m[1] : "BTC", periodo: m ? m[2] : "D" }; })();
  var base = { hist: [], ref: null, mk: {}, fng: null, fx: null, erros: [] };
  var porAtivo = {};

  // ---------- Busca ----------
  function j(u, fresh) { return fetch(u, fresh ? { cache: "no-store" } : {}).then(function (r) { if (!r.ok) throw new Error(new URL(u, location.href).host + " " + r.status); return r.json(); }); }
  function expandeHist(doc) {
    var s = (doc && doc.series) || {}, out = [];
    Object.keys(s).forEach(function (a) {
      [["d", "D", 1], ["w", "W", 7], ["m", "M", 0]].forEach(function (p) {
        var b = s[a][p[0]]; if (!b) return;
        var d0 = new Date(b.s + "T00:00:00Z");
        b.c.forEach(function (c, i) { var d = new Date(d0); if (p[2]) d.setUTCDate(d.getUTCDate() + i * p[2]); else d.setUTCMonth(d.getUTCMonth() + i); out.push({ ativo: a, periodo: p[1], data: d.toISOString().slice(0, 10), c: c }); });
      });
    });
    return out;
  }
  function carregaBase(primeira) {
    var ids = Object.keys(ATIVOS).map(function (k) { return ATIVOS[k].cg; }).join(",");
    var reqs = [
      j("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=" + ids + "&price_change_percentage=24h,7d,30d", true),
      j("data/cmc.json", true),
      j("https://economia.awesomeapi.com.br/json/last/USD-BRL", true)
    ];
    if (primeira) reqs.push(j("data/hist.json"), j("data/ref.json"));
    return Promise.allSettled(reqs).then(function (r) {
      base.erros = [];
      if (r[0].status === "fulfilled") { base.mk = {}; r[0].value.forEach(function (m) { base.mk[m.id] = m; }); } else base.erros.push("CoinGecko");
      if (r[1].status === "fulfilled" && r[1].value.fear_greed) base.fng = r[1].value; else base.erros.push("Fear & Greed (CoinMarketCap)");
      if (r[2].status === "fulfilled") base.fx = +r[2].value.USDBRL.bid; else base.erros.push("dólar");
      if (primeira) {
        if (r[3].status === "fulfilled") base.hist = expandeHist(r[3].value); else base.erros.push("histórico");
        if (r[4].status === "fulfilled") base.ref = r[4].value; else base.erros.push("referência on-chain");
      }
    });
  }
  function carregaAtivo(a) {
    var A = ATIVOS[a], now = Date.now(), iso = function (t) { return new Date(t).toISOString(); };
    var cb = "https://api.exchange.coinbase.com/products/" + A.cb;
    return Promise.allSettled([
      j(cb + "/candles?granularity=86400&start=" + iso(now - 299 * 864e5) + "&end=" + iso(now), true),
      j(cb + "/candles?granularity=86400&start=" + iso(now - 598 * 864e5) + "&end=" + iso(now - 299 * 864e5), true),
      j(cb + "/ticker", true),
      j("https://www.okx.com/api/v5/market/ticker?instId=" + A.okx, true),
      j("https://api.bybit.com/v5/market/open-interest?category=linear&symbol=" + A.by + "&intervalTime=1d&limit=8", true),
      j("https://api.bybit.com/v5/market/tickers?category=linear&symbol=" + A.by, true)
    ]).then(function (r) {
      var o = { t: Date.now(), erros: [] }, m = new Map();
      [r[0], r[1]].forEach(function (x) { if (x.status === "fulfilled" && Array.isArray(x.value)) x.value.forEach(function (k) { m.set(new Date(k[0] * 1000).toISOString().slice(0, 10), +k[4]); }); });
      o.diario = Array.from(m, function (e) { return { data: e[0], c: e[1] }; }).sort(function (x, y) { return x.data < y.data ? -1 : 1; });
      if (!o.diario.length) o.erros.push("Coinbase (candles)");
      o.preco = r[2].status === "fulfilled" ? +r[2].value.price : null;
      if (!ok(o.preco)) { o.erros.push("Coinbase (preço)"); o.preco = o.diario.length ? o.diario[o.diario.length - 1].c : null; }
      o.okx = r[3].status === "fulfilled" && r[3].value.data && r[3].value.data[0] ? +r[3].value.data[0].last : null;
      if (!ok(o.okx)) o.erros.push("OKX");
      if (r[4].status === "fulfilled" && r[4].value.result && r[4].value.result.list && r[4].value.result.list.length >= 8) {
        var l = r[4].value.result.list; o.oi7 = (+l[0].openInterest / +l[7].openInterest - 1) * 100;
      } else { o.oi7 = null; o.erros.push("Bybit (open interest)"); }
      o.funding = r[5].status === "fulfilled" && r[5].value.result && r[5].value.result.list && r[5].value.result.list[0] ? +r[5].value.result.list[0].fundingRate * 100 : null;
      porAtivo[a] = o;
    });
  }

  // ---------- Cálculos ----------
  function semana(iso) { var d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); }
  function chave(per, iso) { return per === "W" ? semana(iso) : per === "M" ? iso.slice(0, 7) + "-01" : iso; }
  function serie(a, per, diario, preco) {
    var b = base.hist.filter(function (r) { return r.ativo === a && r.periodo === per; }).map(function (r) { return { data: r.data, c: +r.c }; }).sort(function (x, y) { return x.data < y.data ? -1 : 1; });
    var fim = b.length ? b[b.length - 1].data : "", m = new Map();
    diario.forEach(function (r) { var k = chave(per, r.data); if (k > fim) m.set(k, r.c); });
    var s = b.concat(Array.from(m, function (e) { return { data: e[0], c: e[1] }; }));
    var hoje = chave(per, new Date().toISOString().slice(0, 10));
    if (ok(preco)) { if (s.length && s[s.length - 1].data === hoje) s[s.length - 1].c = preco; else s.push({ data: hoje, c: preco }); }
    return s;
  }
  function sma(c, n) { if (c.length < n) return null; var t = 0; for (var i = c.length - n; i < c.length; i++) t += c[i]; return t / n; }
  function emaS(c, n) { var out = new Array(c.length).fill(null); if (c.length < n) return out; var e = 0, i; for (i = 0; i < n; i++) e += c[i]; e /= n; out[n - 1] = e; var a = 2 / (n + 1); for (i = n; i < c.length; i++) { e += a * (c[i] - e); out[i] = e; } return out; }
  function ema(c, n) { var s = emaS(c, n); return s[s.length - 1]; }
  function smaS(c, n) { var out = new Array(c.length).fill(null), t = 0; for (var i = 0; i < c.length; i++) { t += c[i]; if (i >= n) t -= c[i - n]; if (i >= n - 1) out[i] = t / n; } return out; }
  function rsi(c, n) { if (c.length <= n) return null; var g = 0, l = 0, i, d; for (i = 1; i <= n; i++) { d = c[i] - c[i - 1]; if (d > 0) g += d; else l -= d; } g /= n; l /= n; for (i = n + 1; i < c.length; i++) { d = c[i] - c[i - 1]; g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; } return l === 0 ? 100 : 100 - 100 / (1 + g / l); }
  function macdHist(c) { if (c.length < 35) return null; var a = emaS(c, 12), b = emaS(c, 26), m = []; for (var i = 25; i < c.length; i++) m.push(a[i] - b[i]); var s = emaS(m, 9); return m[m.length - 1] - s[s.length - 1]; }
  function refv(id) { var r = base.ref && base.ref.rows.filter(function (x) { return x.id === id; })[0]; return r ? +r.valor : null; }

  function calcula() {
    var a = st.ativo, cfg = PER[st.periodo], A = ATIVOS[a], o = porAtivo[a] || { diario: [] }, mk = base.mk[A.cg] || {};
    var p = ok(o.preco) ? o.preco : mk.current_price;
    var dia = serie(a, "D", o.diario, p);
    var s = st.periodo === "D" ? dia : serie(a, st.periodo, o.diario, p), c = s.map(function (r) { return r.c; });
    var t = { rc: cfg.curta + " " + cfg.un, rl: cfg.longa + " " + cfg.un, rj: cfg.janela + " " + cfg.un };
    t.smc = sma(c, cfg.curta); t.emc = ema(c, cfg.curta); t.sml = sma(c, cfg.longa); t.eml = ema(c, cfg.longa);
    t.rsi = rsi(c, 14); t.macd = macdHist(c); var jan = c.slice(-cfg.janela); t.min = d3.min(jan); t.max = d3.max(jan);
    var ano = new Date().getUTCFullYear() + "-01-01", antes = dia.filter(function (r) { return r.data < ano; }), fimAno = antes.length ? antes[antes.length - 1].c : null;
    var px7 = dia.length > 7 ? (p / dia[dia.length - 8].c - 1) * 100 : mk.price_change_percentage_7d_in_currency;
    var prem = ok(o.preco) && ok(o.okx) ? (o.preco / o.okx - 1) * 100 : null;
    var F = base.fng ? base.fng.fear_greed : null, fg = F ? +F.atual : null, fgLab = F ? F.rotulo : "", fgMes = F && F.mes != null ? +F.mes : null;
    var fgData = base.fng ? base.fng.referente.split("-").reverse().join("/") : "";
    var v = {};
    if (a === "BTC" && base.ref) { var rp = refv("rp"), sth = refv("sth_rp"), lth = refv("lth_rp"); v = { mvrv: p / rp, sth: p / sth, lth: p / lth, drp: (p / rp - 1) * 100 }; }

    var dados = { a: a, A: A, cfg: cfg, p: p, s: s, t: t, o: o, mk: mk, px7: px7, prem: prem, fg: fg, fgLab: fgLab, fgMes: fgMes, fgData: fgData, v: v,
      ytd: ok(fimAno) ? (p / fimAno - 1) * 100 : null, brl: ok(base.fx) && ok(p) ? p * base.fx : null };
    dados.placar = placar(dados); dados.vies = vies(dados.placar);
    return dados;
  }
  function itens(a) { return a.filter(Boolean).map(function (x) { return "• " + x; }).join("\n"); }
  function placar(d) {
    var p = d.p, t = d.t, rows = [], cp = "Curto prazo", ml = "Curto e médio/longo prazo";
    function faixa(x, y) { if (!ok(x) || !ok(y)) return null; var lo = Math.min(x, y), hi = Math.max(x, y); return p < lo ? -1 : p > hi ? 1 : 0; }
    function lado(m) { return p < m ? "abaixo" : "acima"; }
    rows.push({ bloco: "Técnico (" + t.rc + ")", sinal: faixa(t.smc, t.emc), h: cp,
      leitura: ok(t.smc) ? itens(["Preço " + lado(t.smc) + " da média simples de " + t.rc + " (" + usd(t.smc) + ")", "EMA de " + t.rc + " em " + usd(t.emc), ok(t.rsi) ? "RSI 14 (" + d.cfg.nome + ") em " + dc(t.rsi, 1) + (t.rsi < 30 ? ", sobrevendido" : t.rsi > 70 ? ", sobrecomprado" : "") : null]) : "Histórico insuficiente para a média de " + t.rc });
    rows.push({ bloco: "Técnico (" + t.rl + ")", sinal: faixa(t.sml, t.eml), h: cp,
      leitura: ok(t.sml) ? itens(["Preço " + lado(t.sml) + " da média simples de " + t.rl + " (" + usd(t.sml) + ")", "EMA de " + t.rl + " em " + usd(t.eml), ok(t.macd) ? "Histograma MACD (" + d.cfg.nome + ") em " + sign(t.macd) + px(Math.abs(t.macd)) : null]) : "Histórico insuficiente para a média de " + t.rl });
    var rel = null, relPt = null;
    if (ok(d.o.oi7) && ok(d.px7)) {
      var up = d.px7 > 0, oiUp = d.o.oi7 > 0;
      rel = !up && oiUp ? -1 : !up && !oiUp ? -1 : 1;
      relPt = !up && oiUp ? "Vendidos pressionando" : !up && !oiUp ? "Comprados saindo" : up && !oiUp ? "Vendidos recomprando" : "Comprados entrando";
    }
    d.perp = relPt;
    rows.push({ bloco: "Derivativos", sinal: rel, h: cp, leitura: rel != null ? itens([relPt, "Preço " + pct(d.px7) + " e open interest " + pct(d.o.oi7) + " em 7 dias", ok(d.o.funding) ? "Funding " + dc(d.o.funding, 4) + "% por período (Bybit)" : null]) : "Sem dado de derivativos" });
    rows.push({ bloco: "Demanda nos EUA", sinal: ok(d.prem) ? (d.prem > 0.02 ? 1 : d.prem < -0.02 ? -1 : 0) : null, h: cp,
      leitura: ok(d.prem) ? itens(["Prêmio Coinbase de " + pct(d.prem, 3), d.prem < -0.02 ? "Compradores dos EUA pagando menos que o resto do mercado" : d.prem > 0.02 ? "Compradores dos EUA pagando mais que o resto do mercado" : "Sem diferença relevante"]) : "Sem dado" });
    rows.push({ bloco: "Sentimento (contrário)", sinal: ok(d.fg) ? (d.fg <= 20 ? 1 : d.fg >= 80 ? -1 : 0) : null, h: ml,
      leitura: ok(d.fg) ? itens(["Fear & Greed do CoinMarketCap em " + d.fg + " (" + d.fgLab + "), leitura de " + d.fgData, ok(d.fgMes) ? "Há um mês: " + d.fgMes : null]) : "Sem dado" });
    var m = d.v.mvrv, sm = d.v.sth;
    rows.push({ bloco: "Valuation on-chain", sinal: ok(m) ? (m < 1 ? 1 : m > 2.5 ? -1 : sm < 0.9 ? 0.5 : sm > 1.3 ? -0.5 : 0) : null, h: ml,
      leitura: ok(m) ? itens(["MVRV " + dc(m, 2), "STH-MVRV " + dc(sm, 2), "LTH-MVRV " + dc(d.v.lth, 2)]) : d.a === "BTC" ? "Sem dado" : "MVRV acompanhado só para o BTC; fora da média" });
    return rows;
  }
  function vies(rows) {
    var okr = rows.filter(function (r) { return r.sinal != null; }), lg = okr.filter(function (r) { return /longo/.test(r.h); });
    var c = okr.length ? d3.mean(okr, function (r) { return r.sinal; }) : null, l = lg.length ? d3.mean(lg, function (r) { return r.sinal; }) : null;
    return { curto: c, n: okr.length, curtoLab: c == null ? "sem dado" : c <= -0.33 ? "negativo" : c >= 0.33 ? "positivo" : "neutro",
      longo: l, longoLab: l == null ? "sem dado" : lg.length < 2 ? "inconclusivo, só sentimento" : l >= 0.5 ? "descontado" : l >= 0 ? "neutro" : "esticado",
      longoBase: lg.length > 1 ? "sentimento e valuation on-chain" : "sentimento (sem on-chain para esta moeda)" };
  }
  function gatilhos(d) {
    var p = d.p, t = d.t, out = [];
    function add(tipo, g, nivel, on) { out.push({ tipo: tipo, g: g, nivel: nivel, st: on == null ? "Sem dado" : on ? "Ativo" : "Não" }); }
    add("Alta", "Preço acima da EMA de " + t.rc, t.emc, ok(t.emc) ? p > t.emc : null);
    add("Alta", "Preço acima da média simples de " + t.rc, t.smc, ok(t.smc) ? p > t.smc : null);
    add("Alta", "Preço acima da EMA de " + t.rl, t.eml, ok(t.eml) ? p > t.eml : null);
    if (d.a === "BTC") add("Alta", "Preço acima do custo dos holders de curto prazo (STH-MVRV > 1)", refv("sth_rp"), ok(d.v.sth) ? d.v.sth > 1 : null);
    add("Alta", "Prêmio Coinbase positivo (demanda dos EUA)", null, ok(d.prem) ? d.prem > 0 : null);
    add("Baixa", "Preço abaixo da média simples de " + t.rl, t.sml, ok(t.sml) ? p < t.sml : null);
    if (d.a === "BTC") add("Baixa", "Preço abaixo do fechamento de 30/06/2026 (fundo do ano)", refv("jun_close"), p < refv("jun_close"));
    add("Oportunidade", "RSI 14 (" + d.cfg.nome + ") abaixo de 30", null, ok(t.rsi) ? t.rsi < 30 : null);
    if (d.a === "BTC") {
      add("Oportunidade", "MVRV abaixo de 1 (preço abaixo do Realized Price)", refv("rp"), ok(d.v.mvrv) ? d.v.mvrv < 1 : null);
      add("Oportunidade", "Preço abaixo do custo dos holders de longo prazo", refv("lth_rp"), p < refv("lth_rp"));
    }
    return out;
  }
  function niveis(d) {
    var t = d.t, out = [], f = "Calculado: Binance (histórico) e Coinbase (ao vivo)";
    [["Média simples de " + t.rc, t.smc], ["EMA de " + t.rc, t.emc], ["Média simples de " + t.rl, t.sml], ["EMA de " + t.rl, t.eml], ["Mínima de " + t.rj, t.min], ["Máxima de " + t.rj, t.max]]
      .forEach(function (x) { if (ok(x[1])) out.push({ nivel: x[0], preco: x[1], fonte: f, nota: "" }); });
    if (d.a === "BTC" && base.ref) base.ref.rows.filter(function (r) { return r.grupo === "nivel" && r.valor != null; }).forEach(function (r) { out.push({ nivel: r.rotulo, preco: +r.valor, fonte: r.fonte + " (" + r.data.split("-").reverse().join("/") + ")", nota: r.nota || "" }); });
    out.forEach(function (x) { x.dist = (x.preco / d.p - 1) * 100; });
    return out.sort(function (x, y) { return y.preco - x.preco; });
  }

  // ---------- Desenho ----------
  var tip = $("tip");
  function showTip(ev, linhas) {
    tip.replaceChildren();
    linhas.forEach(function (l, i) { var e = document.createElement(i ? "span" : "b"); e.textContent = l; tip.appendChild(e); });
    tip.hidden = false;
    var x = Math.min(ev.clientX + 14, window.innerWidth - tip.offsetWidth - 8), y = Math.min(ev.clientY + 14, window.innerHeight - tip.offsetHeight - 8);
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  function hideTip() { tip.hidden = true; }
  function gauge(id, v) {
    var el = $(id), svg = d3.select(el); svg.selectAll("*").remove();
    var w = el.clientWidth || 300, h = 46, m = 8, x = d3.scaleLinear().domain([-1, 1]).range([m, w - m]);
    svg.attr("viewBox", "0 0 " + w + " " + h);
    [[-1, -0.33, "var(--bad)"], [-0.33, 0.33, "var(--ref)"], [0.33, 1, "var(--ok)"]].forEach(function (s) { svg.append("rect").attr("x", x(s[0])).attr("width", x(s[1]) - x(s[0])).attr("y", 14).attr("height", 10).attr("rx", 2).style("fill", s[2]).style("opacity", 0.6); });
    if (ok(v)) svg.append("line").attr("x1", x(v)).attr("x2", x(v)).attr("y1", 8).attr("y2", 30).style("stroke", "var(--fg)").style("stroke-width", 3);
    [[-1, "Negativo", "start"], [0, "Neutro", "middle"], [1, "Positivo", "end"]].forEach(function (l) { svg.append("text").attr("x", x(l[0])).attr("y", 43).attr("text-anchor", l[2]).style("fill", "var(--muted)").style("font-size", "12px").text(l[1]); });
  }
  function chip(td, s, cls) { var c = document.createElement("span"); c.className = "chip " + (cls || ""); c.textContent = s; td.appendChild(c); }
  function tabela(id, rows, cols) {
    var tb = $(id); tb.replaceChildren();
    rows.forEach(function (r) { var tr = document.createElement("tr"); cols.forEach(function (f) { var td = document.createElement("td"); f(td, r); tr.appendChild(td); }); tb.appendChild(tr); });
  }
  function tiles(id, list) {
    var box = $(id); box.replaceChildren();
    list.forEach(function (x) {
      var d = document.createElement("div"), l = document.createElement("span"), v = document.createElement("span");
      d.className = "tile"; l.className = "l"; v.className = "v" + (x[2] ? " " + x[2] : "");
      l.textContent = x[0]; v.textContent = x[1]; d.append(l, v); box.appendChild(d);
    });
  }
  function grafico(d) {
    var el = $("chart"), leg = $("leg"); el.replaceChildren(); leg.replaceChildren();
    var cfg = d.cfg, c = d.s.map(function (r) { return r.c; }), a = smaS(c, cfg.curta), b = smaS(c, cfg.longa), ini = Math.max(0, d.s.length - cfg.max);
    var rows = d.s.slice(ini).map(function (r, i) { return { dt: new Date(r.data + "T00:00:00Z"), data: r.data, c: r.c, a: a[i + ini], b: b[i + ini] }; });
    if (!rows.length) { el.textContent = "Sem dados de preço."; return; }
    var series = [["c", "Preço"], ["a", "Média simples de " + d.t.rc], ["b", "Média simples de " + d.t.rl]];
    series.forEach(function (s, i) { var sp = document.createElement("span"), sw = document.createElement("i"); sw.className = "sw"; sw.style.background = COR[i]; sp.append(sw, document.createTextNode(s[1])); leg.appendChild(sp); });
    var logy = st.periodo !== "D", w = el.clientWidth || 700, h = 320, m = { t: 12, r: 106, b: 26, l: 88 };
    var vals = []; rows.forEach(function (r) { [r.c, r.a, r.b].forEach(function (v) { if (ok(v) && v > 0) vals.push(v); }); });
    var ex = d3.extent(vals), y = logy ? d3.scaleLog().domain([ex[0] / 1.08, ex[1] * 1.08]) : d3.scaleLinear().domain(ex).nice();
    y.range([h - m.b, m.t]);
    var x = d3.scaleUtc().domain(d3.extent(rows, function (r) { return r.dt; })).range([m.l, w - m.r]);
    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + w + " " + h).attr("role", "img").attr("aria-label", "Preço e médias simples");
    var ay = d3.axisLeft(y).tickFormat(function (v) { return "US$ " + px(v); });
    if (logy) { var dm = y.domain(); ay.tickValues(d3.range(5).map(function (i) { return +(dm[0] * Math.pow(dm[1] / dm[0], i / 4)).toPrecision(2); })); } else ay.ticks(5);
    svg.append("g").attr("transform", "translate(" + m.l + ",0)").call(ay).call(function (g) { g.select(".domain").remove(); g.selectAll("line").style("stroke", "var(--line)"); });
    svg.append("g").attr("transform", "translate(0," + (h - m.b) + ")").call(d3.axisBottom(x).ticks(Math.max(2, Math.floor(w / 110))).tickFormat(function (v) { return st.periodo === "D" ? d3.utcFormat("%m/%y")(v) : d3.utcFormat("%Y")(v); }))
      .call(function (g) { g.selectAll("line,.domain").style("stroke", "var(--ref)"); });
    series.forEach(function (s, i) {
      var ln = d3.line().defined(function (r) { return ok(r[s[0]]) && r[s[0]] > 0; }).x(function (r) { return x(r.dt); }).y(function (r) { return y(r[s[0]]); });
      svg.append("path").datum(rows).attr("d", ln).style("fill", "none").style("stroke", COR[i]).style("stroke-width", i ? 1.4 : 1.7).style("stroke-dasharray", i === 0 ? null : i === 1 ? "5 3" : "2 3");
    });
    var last = rows[rows.length - 1], tags = [];
    series.forEach(function (s, i) { var v = last[s[0]]; if (ok(v) && v > 0) tags.push({ v: v, y: y(v), cor: CORHEX[i] }); });
    tags.sort(function (p, q) { return p.y - q.y; });
    for (var k = 1; k < tags.length; k++) if (tags[k].y - tags[k - 1].y < 19) tags[k].y = tags[k - 1].y + 19;
    tags.forEach(function (tt) {
      var g = svg.append("g").attr("transform", "translate(" + (w - m.r + 4) + "," + tt.y + ")");
      g.append("rect").attr("y", -9).attr("width", m.r - 6).attr("height", 18).attr("rx", 3).style("fill", tt.cor);
      g.append("text").attr("x", 6).attr("y", 4).style("fill", "#fff").style("font-size", "11px").style("font-weight", "600").text("US$ " + px(tt.v));
    });
    var guide = svg.append("line").attr("y1", m.t).attr("y2", h - m.b).style("stroke", "var(--ref)").style("display", "none");
    var bis = d3.bisector(function (r) { return r.dt; }).center;
    svg.on("mousemove pointerdown", function (ev) {
      var pt = d3.pointer(ev, svg.node()), sx = pt[0] * (w / (svg.node().getBoundingClientRect().width || w)), r = rows[bis(rows, x.invert(sx))];
      if (!r) return; guide.attr("x1", x(r.dt)).attr("x2", x(r.dt)).style("display", null);
      showTip(ev, [r.data.split("-").reverse().join("/"), "Preço: " + usd(r.c), series[1][1] + ": " + usd(r.a), series[2][1] + ": " + usd(r.b)]);
    }).on("mouseleave", function () { hideTip(); guide.style("display", "none"); });
  }
  function mapa(d) {
    var el = $("levels"), rows = niveis(d); el.replaceChildren();
    var mx = d3.max(rows, function (r) { return Math.abs(r.dist); }) || 10, x = d3.scaleLinear().domain([-mx, mx]).range([0, 100]), feito = false;
    function agora() { var r = document.createElement("div"); r.className = "lv lv-now"; var a = document.createElement("span"); a.textContent = "Preço atual"; var b = document.createElement("span"); var c = document.createElement("span"); c.className = "lv-val"; c.textContent = usd(d.p); r.append(a, b, c); el.appendChild(r); }
    rows.forEach(function (r) {
      if (!feito && r.dist < 0) { agora(); feito = true; }
      var row = document.createElement("div"); row.className = "lv";
      var nm = document.createElement("span"); nm.className = "lv-name"; nm.textContent = r.nivel;
      var tr = document.createElement("span"); tr.className = "lv-track";
      var ax = document.createElement("span"); ax.className = "lv-axis"; ax.style.left = x(0) + "%";
      var bar = document.createElement("span"); bar.className = "lv-bar"; var x0 = x(Math.min(0, r.dist)), x1 = x(Math.max(0, r.dist));
      bar.style.left = x0 + "%"; bar.style.width = Math.max(0.6, x1 - x0) + "%"; bar.style.background = r.dist < 0 ? "var(--ok)" : "var(--bad)";
      tr.append(ax, bar);
      var vv = document.createElement("span"); vv.className = "lv-val"; vv.textContent = usd(r.preco) + "  " + pct(r.dist);
      row.append(nm, tr, vv);
      row.addEventListener("mousemove", function (ev) { showTip(ev, [r.nivel, usd(r.preco) + " (" + pct(r.dist) + " do preço)", "Fonte: " + r.fonte, r.nota].filter(Boolean)); });
      row.addEventListener("mouseleave", hideTip);
      el.appendChild(row);
    });
    if (!feito) agora();
  }
  function desenha() {
    var d = calcula(), A = d.A, t = d.t;
    document.querySelectorAll("[data-ativo]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.ativo === st.ativo)); });
    document.querySelectorAll("[data-periodo]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.periodo === st.periodo)); });
    txt("lead-nome", A.nome); txt("lead-per", d.cfg.nome); txt("lead-curto", d.vies.curtoLab); txt("lead-longo", d.vies.longoLab);
    txt("px-ativo", d.a); txt("px-usd", usd(d.p)); txt("px-brl", brl(d.brl)); txt("usdbrl", ok(base.fx) ? "R$ " + n3(base.fx) : "—");
    txt("v24", pct(d.mk.price_change_percentage_24h_in_currency), tone(d.mk.price_change_percentage_24h_in_currency));
    txt("v7", pct(d.mk.price_change_percentage_7d_in_currency), tone(d.mk.price_change_percentage_7d_in_currency));
    txt("v30", pct(d.mk.price_change_percentage_30d_in_currency), tone(d.mk.price_change_percentage_30d_in_currency));
    txt("vytd", pct(d.ytd), tone(d.ytd));
    txt("curto-lab", d.vies.curtoLab); txt("n-blocos", String(d.vies.n)); txt("curto-per", d.cfg.nome); txt("curto-val", ok(d.vies.curto) ? sign(d.vies.curto) + n2(Math.abs(d.vies.curto)) : "—");
    txt("longo-lab", d.vies.longoLab); txt("longo-base", d.vies.longoBase); txt("longo-val", ok(d.vies.longo) ? sign(d.vies.longo) + n2(Math.abs(d.vies.longo)) : "—");
    gauge("g-curto", d.vies.curto); gauge("g-longo", d.vies.longo);
    tabela("t-placar", d.placar, [
      function (td, r) { td.textContent = r.bloco; },
      function (td, r) { var s = r.sinal; if (s == null) chip(td, "sem dado", ""); else chip(td, (s > 0 ? "▲ +" : s < 0 ? "▼ −" : "● ") + String(Math.abs(s)).replace(".", ","), s > 0 ? "good" : s < 0 ? "bad" : "warn"); },
      function (td, r) { td.className = "lst"; td.textContent = r.leitura; },
      function (td, r) { td.textContent = r.h; }
    ]);
    grafico(d);
    tabela("t-gat", gatilhos(d), [
      function (td, r) { chip(td, r.tipo, r.tipo === "Alta" ? "good" : r.tipo === "Baixa" ? "bad" : "warn"); },
      function (td, r) { td.textContent = r.g; },
      function (td, r) { td.textContent = ok(r.nivel) ? usd(r.nivel) : "—"; },
      function (td, r) { chip(td, r.st, r.st === "Ativo" ? "good" : ""); }
    ]);
    mapa(d);
    txt("tec-per", d.cfg.nome);
    tiles("tiles-tec", [["RSI 14 (" + d.cfg.nome + ")", ok(t.rsi) ? dc(t.rsi, 1) : "—"], ["Histograma MACD", ok(t.macd) ? sign(t.macd) + px(Math.abs(t.macd)) : "—", tone(t.macd)],
      ["Média simples de " + t.rc, usd(t.smc)], ["EMA de " + t.rc, usd(t.emc)], ["Média simples de " + t.rl, usd(t.sml)], ["EMA de " + t.rl, usd(t.eml)],
      ["Preço ÷ média curta", ok(t.smc) ? n2(d.p / t.smc) : "—"], ["Mínima de " + t.rj, usd(t.min)]]);
    tiles("tiles-der", [["Posicionamento em perpétuos", d.perp || "—"], ["Open interest em 7 dias", pct(d.o.oi7), tone(d.o.oi7)], ["Funding por período", ok(d.o.funding) ? dc(d.o.funding, 4) + "%" : "—"],
      ["Prêmio Coinbase", pct(d.prem, 3), tone(d.prem)], ["Fear & Greed (CoinMarketCap)", ok(d.fg) ? String(d.fg) : "—"], ["Fear & Greed há 1 mês", ok(d.fgMes) ? String(d.fgMes) : "—"]]);
    if (d.a === "BTC" && base.ref) {
      tiles("tiles-onc", [["MVRV (preço ÷ Realized Price)", dc(d.v.mvrv, 2)], ["STH-MVRV (holders curtos)", dc(d.v.sth, 2)], ["LTH-MVRV (holders longos)", dc(d.v.lth, 2)],
        ["Distância do Realized Price", pct(d.v.drp)], ["Oferta parada há mais de 1 ano", ok(refv("hodl_1y")) ? n1(refv("hodl_1y")) + "%" : "—"], ["Oferta em prejuízo", ok(refv("supply_loss")) ? n0(refv("supply_loss")) + "%" : "—"]]);
      txt("onc-nota", "Custos on-chain da referência de " + base.ref.atualizado.split("-").reverse().join("/") + ", atualizada semanalmente; os MVRV usam o preço ao vivo.");
    } else { tiles("tiles-onc", []); txt("onc-nota", "MVRV e custos on-chain acompanhados só para o BTC. Para esta moeda, o Viés Médio/Longo Prazo conta só o sentimento."); }
    var erros = base.erros.concat((porAtivo[d.a] || {}).erros || []);
    txt("status", "Atualizado às " + new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }) + " (Brasília)." + (erros.length ? " Não carregou: " + erros.join(", ") + "." : ""), erros.length ? "warn" : null);
  }

  // ---------- Controle ----------
  function vai(forcar) {
    history.replaceState(null, "", "#" + st.ativo + "-" + st.periodo);
    var o = porAtivo[st.ativo];
    if (!forcar && o && Date.now() - o.t < 5 * 60e3) return Promise.resolve(desenha());
    txt("status", "Carregando " + st.ativo + "…");
    return carregaAtivo(st.ativo).then(desenha);
  }
  document.querySelectorAll("[data-ativo]").forEach(function (b) { b.addEventListener("click", function () { st.ativo = b.dataset.ativo; vai(false); }); });
  document.querySelectorAll("[data-periodo]").forEach(function (b) { b.addEventListener("click", function () { st.periodo = b.dataset.periodo; vai(false); }); });
  $("atualizar").addEventListener("click", function () { carregaBase(false).then(function () { return vai(true); }); });
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (porAtivo[st.ativo]) desenha(); }, 200); });
  setInterval(function () { if (document.visibilityState === "visible") carregaBase(false).then(function () { return vai(true); }); }, 5 * 60e3);
  carregaBase(true).then(function () { return vai(true); }).catch(function (e) { txt("status", "Erro ao carregar: " + e.message, "bad"); });
})();
