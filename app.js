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
  var COR = ["var(--c0)", "var(--c1)", "var(--c2)"], CORHEX = ["#f7931a", "#ffffff", "#8c8c8c"];

  // Moedas ligadas no seletor. ETH, SOL e XRP estão desativados por enquanto (15/12/2026); para religar, volte a pô-los aqui.
  var ATIVOS_ON = ["BTC"];
  var st = (function () { var m = (location.hash || "").match(/^#(BTC|ETH|SOL|XRP)-(D|W|M)$/); return { ativo: m && ATIVOS_ON.indexOf(m[1]) >= 0 ? m[1] : "BTC", periodo: m ? m[2] : "D" }; })();
  var base = { hist: [], ref: null, topos: null, mk: {}, fng: null, fx: null, eurusd: null, fxh: { brl: [], eur: [] }, erros: [] };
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
      j("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=" + ids + ",pax-gold&price_change_percentage=24h,7d,30d", true),
      j("data/cmc.json", true),
      j("https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-USD,EUR-BRL", true)
    ];
    if (primeira) reqs.push(j("data/hist.json"), j("data/ref.json"), j("data/topos.json"), j("https://economia.awesomeapi.com.br/json/daily/USD-BRL/360", true), j("https://economia.awesomeapi.com.br/json/daily/EUR-USD/360", true));
    var iGl = reqs.push(j("https://api.coingecko.com/api/v3/global", true)) - 1;
    var iUsdt = reqs.push(j("https://api.binance.com/api/v3/ticker/24hr?symbol=USDTBRL", true)) - 1;
    return Promise.allSettled(reqs).then(function (r) {
      base.erros = [];
      if (r[iGl].status === "fulfilled" && r[iGl].value.data && r[iGl].value.data.total_market_cap) { var G = r[iGl].value.data; base.glob = { v: +G.total_market_cap.usd, p: +G.market_cap_change_percentage_24h_usd }; }
      base.usdt = r[iUsdt].status === "fulfilled" && r[iUsdt].value.lastPrice ? { v: +r[iUsdt].value.lastPrice, p: +r[iUsdt].value.priceChangePercent } : null;
      if (r[0].status === "fulfilled") { base.mk = {}; r[0].value.forEach(function (m) { base.mk[m.id] = m; }); } else base.erros.push("CoinGecko");
      if (r[1].status === "fulfilled" && r[1].value.fear_greed) base.fng = r[1].value; else base.erros.push("Fear & Greed (CoinMarketCap)");
      if (r[2].status === "fulfilled") { base.fx = +r[2].value.USDBRL.bid; base.eurusd = r[2].value.EURUSD ? +r[2].value.EURUSD.bid : null; var q = r[2].value; base.pares = { usd: { v: +q.USDBRL.bid, p: +q.USDBRL.pctChange }, eur: q.EURBRL ? { v: +q.EURBRL.bid, p: +q.EURBRL.pctChange } : null }; } else base.erros.push("dólar");
      if (primeira) {
        if (r[3].status === "fulfilled") base.hist = expandeHist(r[3].value); else base.erros.push("histórico");
        if (r[4].status === "fulfilled") base.ref = r[4].value; else base.erros.push("referência on-chain");
        if (r[5].status === "fulfilled") base.topos = r[5].value; else base.erros.push("topos históricos");
        function serieFx(x) { return x.status === "fulfilled" && Array.isArray(x.value) ? x.value.map(function (q) { return [+q.timestamp * 1000, +q.bid]; }).sort(function (a, b) { return a[0] - b[0]; }) : []; }
        base.fxh = { brl: serieFx(r[6]), eur: serieFx(r[7]) };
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
      j("https://api.bybit.com/v5/market/tickers?category=linear&symbol=" + A.by, true),
      j(cb + "/candles?granularity=3600", true)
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
      o.horas = r[6].status === "fulfilled" && Array.isArray(r[6].value) ? r[6].value.map(function (k) { return [k[0] * 1000 + 3600e3, +k[4]]; }).sort(function (x, y) { return x[0] - y[0]; }) : [];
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

    var C = base.fng || {}, dp = (C.deep || {})[a] || {}, mac = C.macro || {}, merc = C.mercado || {};
    var dados = { a: a, A: A, cfg: cfg, p: p, s: s, t: t, o: o, mk: mk, px7: px7, prem: prem, fg: fg, fgLab: fgLab, fgMes: fgMes, fgData: fgData, v: v, dp: dp, mac: mac, merc: merc,
      ytd: ok(fimAno) ? (p / fimAno - 1) * 100 : null, brl: ok(base.fx) && ok(p) ? p * base.fx : null };
    dados.ci = ciclo(a, p, dados.brl, dia);
    dados.vars = variacoes(p, o, dia);
    dados.placar = placar(dados); dados.vies = vies(dados.placar);
    return dados;
  }
  // Arco-Íris: log10(preço) = 2,6521 × ln(dias desde 09/01/2009) − 18,163; 9 faixas de 0,15 em log10
  var ARCO = [[-Infinity, -0.20, "Liquidação total"], [-0.20, -0.05, "Compra"], [-0.05, 0.10, "Acumular"], [0.10, 0.25, "Ainda barato"], [0.25, 0.40, "HODL"],
    [0.40, 0.55, "Isso é uma bolha?"], [0.55, 0.70, "FOMO aumentando"], [0.70, 0.85, "Venda"], [0.85, Infinity, "Bolha máxima"]];
  function arco(p) {
    var n = (Date.now() - Date.UTC(2009, 0, 9)) / 864e5, centro = Math.pow(10, 2.6521 * Math.log(n) - 18.163), r = Math.log10(p / centro), i = 0;
    while (i < ARCO.length - 1 && r >= ARCO[i][1]) i++;
    var deq = new Date(Date.UTC(2009, 0, 9) + Math.exp((Math.log10(p) + 18.163) / 2.6521) * 864e5);
    return { idx: i + 1, faixa: ARCO[i][2], centro: centro, pos: (p / centro - 1) * 100, hi: isFinite(ARCO[i][1]) ? centro * Math.pow(10, ARCO[i][1]) : null,
      dataEq: ("0" + (deq.getUTCMonth() + 1)).slice(-2) + "/" + deq.getUTCFullYear(), nota: i <= 1 ? 1 : i === 2 ? 0.5 : i <= 4 ? 0 : i <= 6 ? -0.5 : -1 };
  }
  // Power Law (Santostasi): valor justo = 1,0117e-17 × dias desde 03/01/2009 ^ 5,82; suporte ×0,355 e resistência ×3,61 (razões do Bitbo)
  function powerLaw(p) {
    var d = (Date.now() - Date.UTC(2009, 0, 3)) / 864e5, justo = 1.0117e-17 * Math.pow(d, 5.82), sup = justo * 0.355, res = justo * 3.61, pos = Math.log(p / sup) / Math.log(res / sup) * 100;
    return { justo: justo, sup: sup, res: res, pos: pos, dist: (p / justo - 1) * 100, nota: pos < 20 ? 1 : pos < 40 ? 0.5 : pos < 60 ? 0 : pos < 80 ? -0.5 : -1 };
  }
  function br(iso) { return iso ? iso.split("-").reverse().join("/") : ""; }
  function ciclo(a, p, pBrl, dia) {
    var T = base.topos || {}, ath = (T.ath || {})[a] || {}, au = (T.ath || {}).OURO || {}, bo = T.btc_ouro || {}, hoje = new Date().toISOString().slice(0, 10);
    var cd = dia.map(function (r) { return r.c; }), sm = sma(cd, 200), m = ok(sm) && ok(p) ? p / sm : null, btc = a === "BTC";
    var s111 = btc ? sma(cd, 111) : null, s350 = btc ? sma(cd, 350) : null, s730 = btc ? sma(cd, 730) : null, pi = ok(s111) && ok(s350) ? s111 / (2 * s350) : null, m2 = ok(s730) ? p / s730 : null;
    var pl = btc && ok(p) ? powerLaw(p) : null, ar = btc && ok(p) ? arco(p) : null, l5 = ok(m2) ? Math.log(m2) / Math.log(5) : null;
    function topo(v, d, at) { v = +v; if (!ok(v) || !ok(at)) return null; if (at > v) { v = at; d = hoje; } return { v: v, d: br(d), dd: (at / v - 1) * 100, falta: v - at, alta: (v / at - 1) * 100 }; }
    var ouro = (base.mk["pax-gold"] || {}).current_price, oz = a === "BTC" && ok(ouro) ? p / ouro : null, ozAth = ok(oz) && ok(+bo.oz) ? Math.max(+bo.oz, oz) : null;
    var dom = base.fng && base.fng.dominancia_btc ? base.fng.dominancia_btc : {};
    return { sma200: sm, mayer: m, mayerZona: m == null ? null : m < 0.8 ? "historicamente barato" : m < 1 ? "abaixo da média de 200 dias" : m < 1.5 ? "neutro" : m < 2.4 ? "aquecido" : "sobreaquecido",
      mayerNota: m == null ? null : m < 0.8 ? 1 : m < 1 ? 0.5 : m < 1.5 ? 0 : m < 2.4 ? -0.5 : -1,
      arco: ar, pl: pl, modeloNota: ar && pl ? (ar.nota + pl.nota) / 2 : null,
      s111: s111, s2x350: ok(s350) ? 2 * s350 : null, pi: pi, piStatus: pi == null ? null : pi >= 1 ? "acionado (sinal de topo)" : pi >= 0.9 ? "perto do sinal de topo" : "longe do sinal de topo", piNota: pi == null ? null : pi >= 1 ? -1 : pi >= 0.9 ? -0.5 : null,
      ma2a: s730, m2: m2, m2Zona: m2 == null ? null : m2 < 1 ? "abaixo da média de 2 anos" : m2 >= 5 ? "acima de 5× a média" : l5 >= 0.5 ? "metade de cima do canal" : "metade de baixo do canal", m2Nota: m2 == null ? null : m2 < 1 ? 1 : m2 >= 5 ? -1 : l5 >= 0.5 ? -0.5 : 0, usd: topo(ath.usd, ath.usd_data, p), brl: topo(ath.brl, ath.brl_data, pBrl), ouro: ouro, ouroTopo: topo(au.usd, au.usd_data, ouro),
      oz: oz, ozAth: ozAth, ozData: ok(oz) ? br(oz > +bo.oz ? hoje : bo.data) : "", ozDd: ok(ozAth) ? (oz / ozAth - 1) * 100 : null, eqUsd: ok(ozAth) ? ozAth * ouro : null, eqAlta: ok(ozAth) ? (ozAth / oz - 1) * 100 : null,
      dom: dom.atual, domOntem: dom.ontem, domSem: dom.semana, domMes: dom.mes, dom3m: dom.tres_meses, dom3mData: dom.tres_meses_data ? br(dom.tres_meses_data) : "", dom3mFonte: dom.tres_meses_fonte || "" };
  }
  // Variações dia, semana, mês e no ano em US$, € e R$ (euro e real pelo câmbio histórico da AwesomeAPI)
  function antes(serie, ts) { var v = null; for (var i = 0; i < serie.length && serie[i][0] <= ts; i++) v = serie[i][1]; return v; }
  function variacoes(p, o, dia) {
    var agora = Date.now(), h = o.horas || [], fxB = base.fx, fxE = ok(base.eurusd) ? 1 / base.eurusd : null;
    function diaEm(iso) { var v = null; for (var i = 0; i < dia.length && dia[i].data <= iso; i++) v = dia[i].c; return v; }
    function isoMenos(n) { return new Date(agora - n * 864e5).toISOString().slice(0, 10); }
    var fimAno = (new Date().getUTCFullYear() - 1) + "-12-31", tsAno = Date.parse(fimAno + "T23:59:59Z");
    var janelas = [["D", antes(h, agora - 24 * 3600e3), agora - 24 * 3600e3], ["S", diaEm(isoMenos(7)), agora - 7 * 864e5],
      ["M", diaEm(isoMenos(30)), agora - 30 * 864e5], ["YTD", diaEm(fimAno), tsAno]];
    function moeda(fxAgora, serieFx, inv) {
      return janelas.map(function (j) {
        var pu = j[1], fx = !serieFx ? 1 : j[3] ? fxAgora : antes(serieFx, j[2]);
        if (serieFx && !j[3] && fx != null && inv) fx = 1 / fx;
        if (!ok(pu) || !ok(p) || (serieFx && !ok(fx))) return [j[0], null];
        var agoraM = p * (serieFx ? fxAgora : 1), antesM = pu * (serieFx ? fx : 1);
        return [j[0], (agoraM / antesM - 1) * 100];
      });
    }
    return { usd: moeda(1, null), eur: ok(fxE) ? moeda(fxE, base.fxh.eur, true) : null, brl: ok(fxB) ? moeda(fxB, base.fxh.brl) : null, eur_preco: ok(fxE) && ok(p) ? p * fxE : null };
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
    // Derivativos, Fluxo institucional e Macro e liquidez: mesmas regras e mesmas fontes do painel privado (relatórios do CoinMarketCap, cópia diária em data/cmc.json)
    var PT = { shorts_pressing: "Vendidos pressionando", longs_unwinding: "Comprados saindo", shorts_covering: "Vendidos recomprando", longs_building: "Comprados entrando" };
    var dp = d.dp || {}, relK = null, oi7 = ok(dp.oi_7d) ? +dp.oi_7d : d.o.oi7, oiFonte = ok(dp.oi_7d) ? "CMC" : "Bybit";
    if (d.a === "BTC" && dp.perp_relation) relK = dp.perp_relation;
    else if (ok(oi7) && ok(d.px7)) { var up = d.px7 > 0, oiUp = oi7 > 0; relK = !up && oiUp ? "shorts_pressing" : !up ? "longs_unwinding" : !oiUp ? "shorts_covering" : "longs_building"; }
    var rel = !relK ? null : (relK === "shorts_pressing" || relK === "longs_unwinding") ? -1 : (relK === "shorts_covering" || relK === "longs_building") ? 1 : 0;
    var relPt = relK ? (PT[relK] || dp.perp_pt || String(relK).replace(/_/g, " ")) : null;
    d.perp = relPt; d.oi7 = oi7;
    rows.push({ bloco: "Derivativos", sinal: rel, h: cp, leitura: rel != null ? itens([relPt, ok(oi7) ? "Open interest " + pct(oi7) + " em 7 dias (" + oiFonte + ")" : null, ok(d.merc.funding_pct) ? "Funding médio do mercado em " + dc(d.merc.funding_pct, 4) + "%" : ok(d.o.funding) ? "Funding " + dc(d.o.funding, 4) + "% por período (Bybit)" : null]) : "Sem dado de derivativos" });
    var e5 = ok(dp.etf_5d) ? +dp.etf_5d : null, cbp = ok(dp.cb_premium) ? +dp.cb_premium : d.prem, flx = null;
    if (d.a === "BTC") flx = e5 == null || !ok(cbp) ? null : (e5 < 0 && cbp < 0) ? -1 : (e5 > 0 && cbp > 0) ? 1 : 0;
    else if (e5 != null) flx = e5 < 0 ? -1 : e5 > 0 ? 1 : 0;
    d.cbp = cbp;
    rows.push({ bloco: "Fluxo institucional", sinal: flx, h: cp, leitura: e5 != null ? itens(["ETFs " + (e5 < 0 ? "−" : "+") + "US$ " + n0(Math.abs(e5) / 1e6) + " mi em 5 pregões", d.a === "BTC" ? "Prêmio Coinbase " + (ok(cbp) ? pct(cbp, 3) : "—") : null])
      : d.a === "XRP" ? "Sem fluxo de ETF acompanhado para XRP nesta fonte" : "Sem dado de ETFs" });
    var lq = d.mac.liquidez || "";
    rows.push({ bloco: "Macro e liquidez", sinal: !lq ? null : /tight/.test(lq) ? -1 : /eas/.test(lq) ? 1 : 0, h: cp,
      leitura: lq ? itens(["Liquidez do mercado: " + (d.mac.liquidez_pt || "—"), ok(d.mac.corr_nasdaq) ? "Correlação BTC × Nasdaq (30 dias): " + dc(d.mac.corr_nasdaq, 2) : null]) : "Sem dado" });
    rows.push({ bloco: "Sentimento (contrário)", sinal: ok(d.fg) ? (d.fg <= 20 ? 1 : d.fg >= 80 ? -1 : 0) : null, h: ml,
      leitura: ok(d.fg) ? itens(["Fear & Greed do CoinMarketCap em " + d.fg + " (" + d.fgLab + "), leitura de " + d.fgData, ok(d.fgMes) ? "Há um mês: " + d.fgMes : null]) : "Sem dado" });
    var m = d.v.mvrv, sm = d.v.sth;
    rows.push({ bloco: "Valuation on-chain", sinal: ok(m) ? (m < 1 ? 1 : m > 2.5 ? -1 : sm < 0.9 ? 0.5 : sm > 1.3 ? -0.5 : 0) : null, h: ml,
      leitura: ok(m) ? itens(["MVRV " + dc(m, 2), "STH-MVRV " + dc(sm, 2), "LTH-MVRV " + dc(d.v.lth, 2)]) : d.a === "BTC" ? "Sem dado" : "MVRV acompanhado só para o BTC; fora da média" });
    var ci = d.ci, notas = [ci.mayerNota, ci.m2Nota, ci.modeloNota, ci.piNota].filter(function (x) { return x != null; });
    rows.push({ bloco: "Ciclo (médias e modelos)", sinal: notas.length ? r2(d3.mean(notas)) : null, h: "Médio/longo prazo",
      leitura: notas.length ? itens([ok(ci.mayer) ? "Mayer Multiple " + dc(ci.mayer, 2) + " (" + ci.mayerZona + ")" : null,
        ok(ci.m2) ? "Média de 2 anos: preço " + dc(ci.m2, 2) + "× (" + ci.m2Zona + ")" : null, ci.piStatus ? "Pi Cycle: " + ci.piStatus : null,
        ci.arco ? "Arco-Íris: faixa “" + ci.arco.faixa + "” (" + ci.arco.idx + " de 9)" : null,
        ci.pl ? "Power Law: " + dc(ci.pl.pos, 0) + "% do corredor, " + dc(Math.abs(ci.pl.dist), 0) + "% " + (ci.pl.dist < 0 ? "abaixo" : "acima") + " do valor justo" : null,
        d.a !== "BTC" ? "Média de 2 anos, Pi Cycle, Arco-Íris e Power Law só para o BTC" : null]) : "Sem dado" });
    return rows;
  }
  function vies(rows) {
    var okr = rows.filter(function (r) { return r.sinal != null; }), lg = okr.filter(function (r) { return /longo/.test(r.h); }), cr = okr.filter(function (r) { return /Curto/.test(r.h); });
    var c = cr.length ? d3.mean(cr, function (r) { return r.sinal; }) : null, l = lg.length ? d3.mean(lg, function (r) { return r.sinal; }) : null;
    var cv = c == null ? null : c <= -0.33 ? -1 : c >= 0.33 ? 1 : 0, lv = l == null || lg.length < 2 ? null : l >= 0.5 ? 1 : l >= 0 ? 0 : -1;
    var comb = lv == null ? ["Sem leitura de valor confiável", "Só a tendência de curto prazo tem base aqui."]
      : lv === 1 ? (cv === 1 ? ["Tendência e preço a favor", "Combinação que, historicamente, antecedeu os melhores retornos de longo prazo."]
        : cv === 0 ? ["Preço descontado, tendência indefinida", "Historicamente, fase de acumulação; a tendência de curto prazo ainda não confirma virada."]
        : ["Preço descontado, tendência ainda negativa", "Historicamente, fase de acumulação gradual, com risco de novas quedas no curto prazo."])
      : lv === 0 ? (cv === 1 ? ["Tendência a favor, preço justo", "Sem desconto relevante; a tendência de curto prazo é positiva."] : cv === 0 ? ["Sem vantagem clara de momento", "Nem desconto relevante nem tendência definida."] : ["Tendência negativa, preço justo", "Sem desconto relevante e com tendência de curto prazo negativa."])
      : (cv === 1 ? ["Tendência a favor, preço esticado", "Historicamente, risco de correção elevado."] : ["Preço esticado sem tendência a favor", "Historicamente, combinação desfavorável."]);
    return { curto: c, n: cr.length, comb: comb[0], combTxt: comb[1], curtoLab: c == null ? "sem dado" : c <= -0.33 ? "negativo" : c >= 0.33 ? "positivo" : "neutro",
      longo: l, longoLab: l == null ? "sem dado" : lg.length < 2 ? "inconclusivo, só sentimento" : l >= 0.5 ? "descontado" : l >= 0 ? "neutro" : "esticado",
      longoBase: lg.map(function (r) { return /^Ciclo/.test(r.bloco) ? "ciclo" : /^Sentimento/.test(r.bloco) ? "sentimento" : "valuation on-chain"; }).join(", ").replace(/, ([^,]*)$/, " e $1") };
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
    add("Oportunidade", "Mayer Multiple abaixo de 0,8", ok(d.ci.sma200) ? d.ci.sma200 * 0.8 : null, ok(d.ci.mayer) ? d.ci.mayer < 0.8 : null);
    if (d.a === "BTC") {
      add("Oportunidade", "Preço abaixo da média de 2 anos", d.ci.ma2a, ok(d.ci.m2) ? d.ci.m2 < 1 : null);
      if (d.ci.pl) { add("Oportunidade", "Power Law: preço nos 20% de baixo do corredor", d.ci.pl.sup * Math.pow(d.ci.pl.res / d.ci.pl.sup, 0.2), d.ci.pl.pos < 20);
        add("Baixa", "Preço abaixo do suporte do Power Law (modelo invalidado)", d.ci.pl.sup, p < d.ci.pl.sup); }
      add("Baixa", "Pi Cycle Top acionado (média de 111 dias acima de 2× a de 350)", d.ci.s2x350, ok(d.ci.pi) ? d.ci.pi >= 1 : null);
    }
    var lq = window.painelLiq;
    if (lq && lq.ativo === d.a) {
      if (lq.acima[0]) add("Alta", "Preço acima da maior faixa de liquidação de shorts (heatmap, " + lq.faixa + ")", lq.acima[0].p, p > lq.acima[0].p);
      if (lq.abaixo[0]) add("Baixa", "Preço abaixo da maior faixa de liquidação de longs (heatmap, " + lq.faixa + ")", lq.abaixo[0].p, p < lq.abaixo[0].p);
    }
    if (d.ci.arco) add("Oportunidade", "Arco-Íris nas faixas “Compra” ou “Liquidação total”", d.ci.arco.centro * Math.pow(10, -0.05), d.ci.arco.idx <= 2);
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
    var fora = ["ema200w", "ma200w", "ema300w", "ma300w", "liq_long_1w", "liq_short_1w", "liq_long_deep"], ci = d.ci;
    if (ci.usd) out.push({ nivel: "Topo histórico", preco: ci.usd.v, fonte: "CoinGecko (" + ci.usd.d + ")", nota: "" });
    if (ok(ci.sma200) && d.cfg !== PER.D) out.push({ nivel: "Média simples de 200 dias", preco: ci.sma200, fonte: f, nota: "Base do Mayer Multiple" });
    if (ok(ci.ma2a)) out.push({ nivel: "Média de 2 anos (730 dias)", preco: ci.ma2a, fonte: f, nota: "" });
    if (ok(ci.s2x350)) out.push({ nivel: "Pi Cycle: 2× média de 350 dias", preco: ci.s2x350, fonte: f, nota: "" });
    if (ci.pl) { out.push({ nivel: "Power Law: valor justo", preco: ci.pl.justo, fonte: "Modelo de Santostasi", nota: "" }); out.push({ nivel: "Power Law: suporte", preco: ci.pl.sup, fonte: "Modelo de Santostasi", nota: "" }); }
    if (ci.arco) { out.push({ nivel: "Arco-Íris: linha de tendência", preco: ci.arco.centro, fonte: "Regressão logarítmica do painel", nota: "" }); if (ok(ci.arco.hi)) out.push({ nivel: "Arco-Íris: topo da faixa “" + ci.arco.faixa + "”", preco: ci.arco.hi, fonte: "Regressão logarítmica do painel", nota: "" }); }
    if (d.a === "BTC" && base.ref) base.ref.rows.filter(function (r) { return r.grupo === "nivel" && r.valor != null && fora.indexOf(r.id) < 0; }).forEach(function (r) { out.push({ nivel: r.rotulo, preco: +r.valor, fonte: r.fonte + " (" + r.data.split("-").reverse().join("/") + ")", nota: r.nota || "" }); });
    var lq = window.painelLiq;
    if (lq && lq.ativo === d.a) {
      lq.acima.slice(0, 2).forEach(function (f, i) { out.push({ nivel: "Liquidações de shorts " + (i ? "(2ª faixa)" : "(maior faixa)"), preco: f.p, fonte: "Heatmap do painel, Binance (" + lq.faixa + ")", nota: "Estimativa de US$ " + n1(f.v / 1e6) + " mi", liq: true }); });
      lq.abaixo.slice(0, 2).forEach(function (f, i) { out.push({ nivel: "Liquidações de longs " + (i ? "(2ª faixa)" : "(maior faixa)"), preco: f.p, fonte: "Heatmap do painel, Binance (" + lq.faixa + ")", nota: "Estimativa de US$ " + n1(f.v / 1e6) + " mi", liq: true }); });
    }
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
      var tom = x[2] || (/^(tiles-ath|tiles-ouro|tiles-ciclo|tiles-modelos)$/.test(id) && /^[+−-]\d/.test(x[1]) ? (x[1].charAt(0) === "+" ? "good" : "bad") : "");
      d.className = "tile"; l.className = "l"; v.className = "v" + (tom ? " " + tom : "");
      l.textContent = x[0]; v.textContent = x[1]; d.append(l, v); box.appendChild(d);
    });
  }
  // Gráfico desenhado em movimento: as linhas avançam da esquerda para a direita sempre que o quadro entra na tela
  var animRaf = 0, grafVisivel = false, chaveG = "", calmoG = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function animaGrafico() {
    var el = $("chart"), a = el && el._anim; if (!a || calmoG) return;
    cancelAnimationFrame(animRaf);
    var t0 = performance.now(), dur = 2400;
    function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
    a.etqs.style("opacity", 0); a.scan.style("opacity", 1);
    (function quadro(t) {
      var p = Math.min(1, (t - t0) / dur), e = ease(p), xx = a.x0 + (a.x1 - a.x0) * e;
      a.clip.attr("width", p >= 1 ? a.w : xx);
      a.scan.attr("x1", xx).attr("x2", xx).style("opacity", p < 0.92 ? 0.85 : Math.max(0, (1 - p) / 0.08 * 0.85));
      a.etqs.style("opacity", p < 0.85 ? 0 : (p - 0.85) / 0.15);
      if (p < 1) animRaf = requestAnimationFrame(quadro);
    })(t0);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting && !grafVisivel) { grafVisivel = true; animaGrafico(); } else if (!en.isIntersecting) grafVisivel = false; });
    }, { threshold: 0.35 }).observe(document.getElementById("grafico"));
  }
  function refRow(id) { return base.ref && base.ref.rows ? base.ref.rows.filter(function (r) { return r.id === id; })[0] || null : null; }
  function etfGrafico(d) {
    var el = $("etf-ch"), C = base.fng || {}, rows = (C.etf_diario_btc || []).slice(-30); if (!el) return;
    el.replaceChildren();
    if (d.a !== "BTC") { txt("etf-nota", d.a === "XRP" ? "Sem fluxo de ETF acompanhado para o XRP nesta fonte." : "O fluxo diário fica só para o BTC; para esta moeda, a soma de 5 pregões está em “Fluxo institucional e macro”."); return; }
    txt("etf-nota", "Fluxo líquido diário dos ETFs spot de BTC nos EUA, só pregões já liquidados (CoinMarketCap, cópia diária). Passe o mouse ou toque nas barras.");
    if (!rows.length) { el.textContent = "Sem dado."; return; }
    var w = el.clientWidth || 320, h = 220, m = { t: 18, r: 8, b: 28, l: 46 };
    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + w + " " + h).attr("role", "img").attr("aria-label", "Fluxo líquido diário dos ETFs spot de bitcoin, em milhões de dólares");
    var x = d3.scaleBand().domain(rows.map(function (r) { return r.data; })).range([m.l, w - m.r]).padding(0.25);
    var ext = d3.extent(rows, function (r) { return r.fluxo / 1e6; });
    var y = d3.scaleLinear().domain([Math.min(0, ext[0]), Math.max(0, ext[1])]).nice().range([h - m.b, m.t]);
    svg.append("g").attr("class", "ax").attr("transform", "translate(" + m.l + ",0)").call(d3.axisLeft(y).ticks(4).tickFormat(function (v) { return n0(v); })).call(function (g) { g.select(".domain").remove(); });
    svg.append("line").attr("x1", m.l).attr("x2", w - m.r).attr("y1", y(0)).attr("y2", y(0)).attr("class", "zero");
    var tip = document.createElement("div"); tip.className = "etf-tip"; tip.hidden = true; el.appendChild(tip);
    svg.selectAll("rect").data(rows).join("rect").attr("x", function (r) { return x(r.data); }).attr("width", x.bandwidth())
      .attr("y", function (r) { return y(Math.max(0, r.fluxo / 1e6)); }).attr("height", function (r) { return Math.abs(y(r.fluxo / 1e6) - y(0)); })
      .attr("class", function (r) { return r.fluxo < 0 ? "neg" : "pos"; })
      .on("mouseenter click", function (ev, r) { tip.textContent = r.data.split("-").reverse().join("/") + ": " + (r.fluxo < 0 ? "−" : "+") + "US$ " + n1(Math.abs(r.fluxo) / 1e6) + " mi"; tip.hidden = false; tip.style.left = Math.min(x(r.data), w - 180) + "px"; })
      .on("mouseleave", function () { tip.hidden = true; });
    var every = Math.ceil(rows.length / Math.max(1, Math.floor((w - m.l) / 52)));
    svg.selectAll("text.xl").data(rows.filter(function (r, i) { return i % every === 0; })).join("text").attr("class", "xl")
      .attr("x", function (r) { return x(r.data) + x.bandwidth() / 2; }).attr("y", h - 8).attr("text-anchor", "middle").text(function (r) { var p = r.data.split("-"); return p[2] + "/" + p[1]; });
  }
  function polyBarras(d) {
    var el = $("poly-bars"); if (!el) return; el.replaceChildren();
    var dp = d.dp || {}, P = dp.poly || {}, rows = [];
    if (d.a === "BTC" && P.dips) rows = P.dips.slice().sort(function (a, b) { return b.preco - a.preco; }).map(function (x) { return { rot: "≤ " + usd(x.preco), p: x.p * 100 }; });
    else if (P.p != null && P.preco != null) rows = [{ rot: (P.dir === "dip" ? "≤ " : "≥ ") + usd(P.preco), p: P.p * 100 }];
    if (!rows.length) { el.textContent = "Sem mercado acompanhado para esta moeda agora."; return; }
    rows.forEach(function (r) {
      var row = document.createElement("div"), a = document.createElement("span"), tr = document.createElement("span"), fl = document.createElement("i"), c = document.createElement("b");
      row.className = "poly-row"; a.textContent = r.rot; tr.className = "poly-tr"; fl.style.width = Math.max(1, r.p) + "%"; tr.appendChild(fl);
      c.textContent = n1(r.p) + "%"; row.append(a, tr, c); el.appendChild(row);
    });
    var tit = d.a === "BTC" ? P.titulo : P.pergunta, fim = P.fim ? String(P.fim).slice(0, 10).split("-").reverse().join("/") : null;
    txt("poly-nota", (tit ? "“" + tit + "”" + (fim ? ", vence em " + fim : "") + ". " : "") + "Mercados de previsão refletem apostas, não fundamentos. Fonte: Polymarket, via relatório do CoinMarketCap (cópia diária).");
  }
  function agenda() {
    var C = base.fng || {}, ev = ((C.macro || {}).eventos || []).filter(function (e) { return Date.parse(e.ts) > Date.now() - 36e5; });
    var tb = $("t-agenda"); if (!tb) return; tb.replaceChildren();
    if (!ev.length) { var tr0 = document.createElement("tr"), td0 = document.createElement("td"); td0.colSpan = 3; td0.textContent = "Sem eventos na agenda copiada."; tr0.appendChild(td0); tb.appendChild(tr0); return; }
    ev.forEach(function (e) {
      var tr = document.createElement("tr"), dt = new Date(e.ts);
      [dt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), e.evento, e.importancia === 3 ? "Alta" : e.importancia === 2 ? "Média" : "Baixa"]
        .forEach(function (v) { var td = document.createElement("td"); td.textContent = v; tr.appendChild(td); });
      tb.appendChild(tr);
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
    var cv = d.a === "BTC" ? refRow("cvdd") : null, cvv = cv && ok(+cv.valor) ? +cv.valor : null;
    if (cvv) { var spc = document.createElement("span"), swc = document.createElement("i"); swc.className = "sw"; swc.style.background = "#3ccf8e"; spc.append(swc, document.createTextNode("CVDD (" + cv.data.split("-").reverse().join("/") + ")")); leg.appendChild(spc); }
    var vals = []; rows.forEach(function (r) { [r.c, r.a, r.b].forEach(function (v) { if (ok(v) && v > 0) vals.push(v); }); }); if (cvv) vals.push(cvv);
    var ex = d3.extent(vals), y = logy ? d3.scaleLog().domain([ex[0] / 1.08, ex[1] * 1.08]) : d3.scaleLinear().domain(ex).nice();
    y.range([h - m.b, m.t]);
    var x = d3.scaleUtc().domain(d3.extent(rows, function (r) { return r.dt; })).range([m.l, w - m.r]);
    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + w + " " + h).attr("role", "img").attr("aria-label", "Preço e médias simples");
    var ay = d3.axisLeft(y).tickFormat(function (v) { return "US$ " + px(v); });
    if (logy) { var dm = y.domain(); ay.tickValues(d3.range(5).map(function (i) { return +(dm[0] * Math.pow(dm[1] / dm[0], i / 4)).toPrecision(2); })); } else ay.ticks(5);
    svg.append("g").attr("transform", "translate(" + m.l + ",0)").call(ay).call(function (g) { g.select(".domain").remove(); g.selectAll("line").style("stroke", "var(--line)"); });
    svg.append("g").attr("transform", "translate(0," + (h - m.b) + ")").call(d3.axisBottom(x).ticks(Math.max(2, Math.floor(w / 110))).tickFormat(function (v) { return st.periodo === "D" ? d3.utcFormat("%m/%y")(v) : d3.utcFormat("%Y")(v); }))
      .call(function (g) { g.selectAll("line,.domain").style("stroke", "var(--ref)"); });
    var cid = "clip-linhas-" + Date.now();
    var clipR = svg.append("defs").append("clipPath").attr("id", cid).append("rect").attr("x", 0).attr("y", 0).attr("width", w).attr("height", h);
    var linhas = svg.append("g").attr("class", "linhas").attr("clip-path", "url(#" + cid + ")");
    series.forEach(function (s, i) {
      var ln = d3.line().defined(function (r) { return ok(r[s[0]]) && r[s[0]] > 0; }).x(function (r) { return x(r.dt); }).y(function (r) { return y(r[s[0]]); });
      linhas.append("path").datum(rows).attr("d", ln).style("fill", "none").style("stroke", COR[i]).style("stroke-width", i ? 1.4 : 1.7).style("stroke-dasharray", i === 0 ? null : i === 1 ? "5 3" : "2 3");
    });
    if (cvv) linhas.append("line").attr("x1", m.l).attr("x2", w - m.r).attr("y1", y(cvv)).attr("y2", y(cvv)).style("stroke", "#3ccf8e").style("stroke-width", 1.4).style("stroke-dasharray", "7 4");
    var last = rows[rows.length - 1], tags = [];
    series.forEach(function (s, i) { var v = last[s[0]]; if (ok(v) && v > 0) tags.push({ v: v, y: y(v), cor: CORHEX[i] }); });
    if (cvv) tags.push({ v: cvv, y: y(cvv), cor: "#3ccf8e" });
    tags.sort(function (p, q) { return p.y - q.y; });
    for (var k = 1; k < tags.length; k++) if (tags[k].y - tags[k - 1].y < 19) tags[k].y = tags[k - 1].y + 19;
    var etqs = svg.append("g").attr("class", "etqs");
    var scan = svg.append("line").attr("class", "scan").attr("y1", m.t).attr("y2", h - m.b).style("stroke", "#f7931a").style("stroke-width", 2).style("opacity", 0);
    el._anim = { clip: clipR, etqs: etqs, scan: scan, x0: m.l, x1: w - m.r, w: w };
    tags.forEach(function (tt) {
      var g = etqs.append("g").attr("transform", "translate(" + (w - m.r + 4) + "," + tt.y + ")");
      g.append("rect").attr("y", -9).attr("width", m.r - 6).attr("height", 18).attr("rx", 3).style("fill", tt.cor);
      g.append("text").attr("x", 6).attr("y", 4).style("fill", tt.cor === "#ffffff" || tt.cor === "#3ccf8e" ? "#0a0a0a" : "#fff").style("font-size", "11px").style("font-weight", "600").text("US$ " + px(tt.v));
    });
    var guide = svg.append("line").attr("y1", m.t).attr("y2", h - m.b).style("stroke", "var(--ref)").style("display", "none");
    var bis = d3.bisector(function (r) { return r.dt; }).center;
    svg.on("mousemove pointerdown", function (ev) {
      var pt = d3.pointer(ev, svg.node()), sx = pt[0] * (w / (svg.node().getBoundingClientRect().width || w)), r = rows[bis(rows, x.invert(sx))];
      if (!r) return; guide.attr("x1", x(r.dt)).attr("x2", x(r.dt)).style("display", null);
      showTip(ev, [r.data.split("-").reverse().join("/"), "Preço: " + usd(r.c), series[1][1] + ": " + usd(r.a), series[2][1] + ": " + usd(r.b)].concat(cvv ? ["CVDD hoje: " + usd(cvv)] : []));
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
  // ---------- Blocos encadeados: hash de cada cartão leva o hash do anterior ----------
  var ultimo = null, tip = null;
  function fnv(str, seed) { var h = seed >>> 0; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ("0000000" + h.toString(16)).slice(-8); }
  function hash(str) { return fnv(str, 2166136261) + fnv(str, 3735928559); }
  function curto(hx) { return hx ? hx.slice(0, 6) + "…" + hx.slice(-6) : "—"; }
  function blocos(d) {
    if (!d) return;
    var prev = tip ? tip.id : "0".repeat(64), conteudo = [
      [d.a, d.p, (d.vars || {}).eur_preco, d.brl].join("|"),
      [d.vies.curtoLab, d.vies.curto, d.cfg.nome].join("|"),
      [d.vies.longoLab, d.vies.longo, d.vies.comb].join("|")];
    conteudo.forEach(function (c, i) {
      var hx = hash(prev + "|" + c), el = $("h" + (i + 1)), card = el && el.closest(".bloco");
      txt("p" + (i + 1), curto(prev));
      if (el && el.dataset.hx !== hx) { el.dataset.hx = hx; el.textContent = curto(hx); if (card) { card.classList.remove("minerado"); void card.offsetWidth; card.classList.add("minerado"); } }
      prev = hx;
    });
    [["tx-curto", /Curto/], ["tx-longo", /longo/]].forEach(function (x) {
      var box = $(x[0]); if (!box) return; box.replaceChildren();
      d.placar.filter(function (r) { return x[1].test(r.h); }).forEach(function (r) {
        var c = document.createElement("span"), n = document.createElement("span"), v = document.createElement("b");
        c.className = "txi"; n.textContent = r.bloco;
        v.textContent = r.sinal == null ? "—" : (r.sinal > 0 ? "+" : r.sinal < 0 ? "−" : "") + String(Math.abs(r.sinal)).replace(".", ",");
        if (r.sinal) v.className = r.sinal > 0 ? "good" : "bad";
        c.append(n, v); box.appendChild(c);
      });
    });
  }
  function rede() {
    return j("https://mempool.space/api/v1/blocks", true).then(function (l) {
      if (!Array.isArray(l) || !l.length) return;
      var b = l[0], novo = !tip || tip.height !== b.height; tip = b;
      txt("rede-h", "#" + n0(b.height)); txt("rede-hash", curto(b.id));
      txt("rede-min", String(Math.max(0, Math.round((Date.now() / 1000 - b.timestamp) / 60))));
      var bar = $("rede-bar"); if (novo && bar) { bar.classList.remove("pulso"); void bar.offsetWidth; bar.classList.add("pulso"); }
      blocos(ultimo); halving();
    }).catch(function () { txt("rede-h", "—"); });
  }
  // Market cap da moeda escolhida e participação no mercado total de cripto (CoinGecko)
  function abv(v, pre) { if (!ok(v)) return "—"; var a = Math.abs(v); return pre + (a >= 1e12 ? n2(v / 1e12) + " tri" : a >= 1e9 ? n1(v / 1e9) + " bi" : n0(v / 1e6) + " mi"); }
  function mcap(d) {
    var m = base.mk && d.A ? base.mk[d.A.cg] : null, mc = m ? +m.market_cap : null, g = base.glob || null;
    var tot = g && ok(g.v) ? g.v : null, sh = ok(mc) && tot ? mc / tot * 100 : null;
    txt("mc-ativo", d.a); txt("mc-usd", abv(mc, "US$ ")); txt("mc-brl", abv(ok(mc) && ok(base.fx) ? mc * base.fx : null, "R$ "));
    var ch = m ? +m.market_cap_change_percentage_24h : null; txt("mc-var", pct(ch), tone(ch));
    txt("mc-rank", m && m.market_cap_rank ? "#" + m.market_cap_rank : "—");
    txt("mc-pct", ok(sh) ? L.format(",.1f")(sh) + "%" : "—");
    txt("mc-total", abv(tot, "US$ ")); txt("mc-total-var", g && ok(g.p) ? pct(g.p) : "", g ? tone(g.p) : null);
    var b = $("mc-prog"); if (b) b.style.width = ok(sh) ? Math.min(100, sh).toFixed(2) + "%" : "0";
  }
  // Próximo halving: bloco 1.050.000; tempo pelo intervalo médio recente dos blocos (mempool.space), 10 min se faltar
  var HALV = 1050000, EPOCA = 210000, tMedio = 600, tMedioEm = 0;
  function halving() {
    if (!tip) return;
    if (Date.now() - tMedioEm > 10 * 60e3) {
      tMedioEm = Date.now();
      j("https://mempool.space/api/v1/difficulty-adjustment", true).then(function (d) {
        if (d && d.timeAvg > 60000 && d.timeAvg < 1800000) { tMedio = d.timeAvg / 1000; halving(); }
      }).catch(function () {});
    }
    var falta = Math.max(0, HALV - tip.height), seg = falta * tMedio;
    var dias = Math.floor(seg / 86400), horas = Math.floor((seg % 86400) / 3600);
    var quando = new Date(tip.timestamp * 1000 + seg * 1000);
    var feito = (EPOCA - falta) / EPOCA * 100;
    txt("hv-blocos", n0(falta)); txt("hv-dias", n0(dias)); txt("hv-horas", String(horas)); txt("hv-dias-u", dias === 1 ? "dia e" : "dias e"); txt("hv-horas-u", horas === 1 ? "hora" : "horas");
    txt("hv-data", ("0" + (quando.getMonth() + 1)).slice(-2) + "/" + quando.getFullYear());
    txt("hv-pct", feito.toFixed(1).replace(".", ",") + "%");
    var pr = $("hv-prog"); if (pr) pr.style.width = Math.min(100, Math.max(0, feito)).toFixed(2) + "%";
  }
  rede(); setInterval(function () { if (document.visibilityState === "visible") rede(); }, 60e3);
  setInterval(function () { if (tip) txt("rede-min", String(Math.max(0, Math.round((Date.now() / 1000 - tip.timestamp) / 60)))); }, 20e3);

  // Data de cada bloco que vem do CoinMarketCap (data/cmc.json). Sem data própria, vale a da leitura global (referente).
  function dCmc(v) {
    if (!v) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v.split("-").reverse().join("/");
    var t = new Date(v); return isNaN(t) ? null : t.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  }
  function datasCmc() {
    var C = base.fng || {}, r = C.referente, fg = dCmc((C.fear_greed || {}).data || r), dom = dCmc((C.dominancia_btc || {}).data || r),
      fu = dCmc((C.mercado || {}).data || r), rel = dCmc(((C.deep || {}).BTC || {}).as_of);
    function de(x) { return x ? "Dados do CoinMarketCap de " + x + "." : ""; }
    txt("fg-data", de(fg)); txt("dom-data", de(dom)); txt("flx-data", de(rel)); txt("etf-data", de(rel)); txt("poly-data", de(rel)); txt("agenda-data", de(rel));
    var der = [fg && "Fear & Greed de " + fg, fu && "funding de " + fu, rel && "relatório de BTC de " + rel].filter(Boolean);
    txt("der-data", der.length ? "Dados do CoinMarketCap: " + der.join(" · ") + "." : "");
  }

  function desenha() {
    var d = calcula(), A = d.A, t = d.t;
    ultimo = d; blocos(d); mcap(d); datasCmc();
    document.querySelectorAll("[data-ativo]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.ativo === st.ativo)); });
    document.querySelectorAll("[data-periodo]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.periodo === st.periodo)); });
    txt("lead-nome", A.nome); txt("lead-per", d.cfg.nome); txt("lead-curto", d.vies.curtoLab); txt("lead-longo", d.vies.longoLab); txt("lead-comb", d.vies.comb); ["lead-curto", "lead-longo"].forEach(function (id, i) { var v = i ? d.vies.longo : d.vies.curto; var e = $(id); if (e) { e.dataset.tom = !ok(v) ? "" : v <= -0.33 ? "neg" : v >= 0.33 ? "pos" : "neu"; var ln = e.closest(".hx-linha"); if (ln && ok(v)) ln.style.setProperty("--v", ((Math.max(-1, Math.min(1, v)) + 1) / 2).toFixed(3)); } }); txt("comb-lab", d.vies.comb); txt("comb-txt", d.vies.combTxt);
    var v24 = null; (d.vars.usd || []).forEach(function (q) { if (q[0] === "D") v24 = q[1]; });
    txt("hx-ativo", d.a); txt("hx-preco", usd(d.p)); txt("hx-var", pct(v24), tone(v24));
    txt("px-ativo", d.a); txt("px-usd", usd(d.p)); txt("px-brl", brl(d.brl)); txt("usdbrl", ok(base.fx) ? "R$ " + n3(base.fx) : "—"); txt("eurusd", ok(base.eurusd) ? "US$ " + n3(base.eurusd) : "—");
    txt("px-eur", ok(d.vars.eur_preco) ? "€ " + px(d.vars.eur_preco) : "—");
    [["var-usd", d.vars.usd], ["var-eur", d.vars.eur], ["var-brl", d.vars.brl]].forEach(function (x) {
      var box = $(x[0]); if (!box) return; box.replaceChildren();
      (x[1] || []).forEach(function (v) {
        var c = document.createElement("span"), l = document.createElement("i"), b = document.createElement("b");
        c.className = "var"; l.textContent = v[0]; b.textContent = pct(v[1]); var tm = tone(v[1]); if (tm) b.className = tm;
        c.append(l, b); box.appendChild(c);
      });
    });
    txt("curto-lab", d.vies.curtoLab); txt("n-blocos", String(d.vies.n)); txt("curto-per", d.cfg.nome); txt("curto-val", ok(d.vies.curto) ? sign(d.vies.curto) + n2(Math.abs(d.vies.curto)) : "—");
    txt("longo-lab", d.vies.longoLab); txt("longo-base", d.vies.longoBase); txt("longo-val", ok(d.vies.longo) ? sign(d.vies.longo) + n2(Math.abs(d.vies.longo)) : "—");
    gauge("g-curto", d.vies.curto); gauge("g-longo", d.vies.longo);
    tabela("t-placar", d.placar, [
      function (td, r) { td.textContent = r.bloco; },
      function (td, r) { var s = r.sinal; if (s == null) chip(td, "sem dado", ""); else chip(td, (s > 0 ? "▲ +" : s < 0 ? "▼ −" : "● ") + String(Math.abs(s)).replace(".", ","), s > 0 ? "good" : s < 0 ? "bad" : "warn"); },
      function (td, r) { td.className = "lst"; td.textContent = r.leitura; },
      function (td, r) { td.textContent = r.h; }
    ]);
    grafico(d); var kG = st.ativo + st.periodo; if (grafVisivel && kG !== chaveG) animaGrafico(); chaveG = kG;
    tabela("t-gat", gatilhos(d), [
      function (td, r) { chip(td, r.tipo, r.tipo === "Alta" ? "good" : r.tipo === "Baixa" ? "bad" : "warn"); },
      function (td, r) { td.textContent = r.g; },
      function (td, r) { td.textContent = ok(r.nivel) ? usd(r.nivel) : "—"; },
      function (td, r) { chip(td, r.st, r.st === "Ativo" ? "good" : r.st === "Não" ? "bad" : ""); }
    ]);
    mapa(d);
    txt("tec-per", d.cfg.nome);
    tiles("tiles-tec", [["RSI 14 (" + d.cfg.nome + ")", ok(t.rsi) ? dc(t.rsi, 1) : "—"], ["Histograma MACD", ok(t.macd) ? sign(t.macd) + px(Math.abs(t.macd)) : "—", tone(t.macd)],
      ["Média simples de " + t.rc, usd(t.smc)], ["EMA de " + t.rc, usd(t.emc)], ["Média simples de " + t.rl, usd(t.sml)], ["EMA de " + t.rl, usd(t.eml)],
      ["Preço ÷ média curta", ok(t.smc) ? n2(d.p / t.smc) : "—"], ["Mínima de " + t.rj, usd(t.min)]]);
    var M = d.merc || {}, F0 = base.fng && base.fng.fear_greed, dp = d.dp || {}, mac = d.mac || {}, BTC0 = d.a === "BTC";
    tiles("tiles-der", [["Fear & Greed (mercado)", ok(d.fg) ? String(d.fg) : "—"], ["Fear & Greed há 1 mês", ok(d.fgMes) ? String(d.fgMes) : "—"],
      ["Posicionamento em perpétuos", d.perp || "—"], ["Open interest em 7 dias", pct(d.oi7), tone(d.oi7)], ["Funding médio (mercado)", ok(M.funding_pct) ? dc(M.funding_pct, 4) + "%" : "—"]]);
    function mi(v) { return ok(v) ? (v < 0 ? "−" : "+") + "US$ " + n1(Math.abs(v) / 1e6) + " mi" : "—"; }
    var fed = refRow("fed_hike");
    tiles("tiles-flx", (d.a !== "XRP" ? [["ETFs: fluxo de 5 pregões", mi(dp.etf_5d), tone(dp.etf_5d)]] : [])
      .concat(BTC0 ? [["Sequência de pregões", ok(dp.etf_streak) ? (dp.etf_streak > 0 ? "+" : dp.etf_streak < 0 ? "−" : "") + Math.abs(dp.etf_streak) : "—", tone(dp.etf_streak)], ["Prêmio Coinbase", pct(d.cbp, 3), tone(d.cbp)]] : [])
      .concat([["Regime de liquidez (mercado)", mac.liquidez_pt || "—"], ["Correlação BTC × Nasdaq (30d)", ok(mac.corr_nasdaq) ? n2(mac.corr_nasdaq) : "—"],
        ["Prob. de alta do Fed" + (fed ? " (" + fed.data.split("-").reverse().join("/") + ")" : ""), fed && ok(fed.valor) ? n1(fed.valor) + "%" : "—"]]));
    txt("flx-nota", d.a === "XRP" ? "Para o XRP não há fluxo de ETF acompanhado nesta fonte." : "ETFs, prêmio Coinbase e liquidez do relatório do CoinMarketCap" + (dp.etf_as_of ? " (pregões até " + dp.etf_as_of.split("-").reverse().join("/") + ")" : "") + ", copiados uma vez por dia. Fed pela referência semanal (CME).");
    etfGrafico(d); polyBarras(d); agenda();
    if (d.a === "BTC" && base.ref) {
      tiles("tiles-onc", [["MVRV (preço ÷ Realized Price)", dc(d.v.mvrv, 2)], ["STH-MVRV (holders curtos)", dc(d.v.sth, 2)], ["LTH-MVRV (holders longos)", dc(d.v.lth, 2)],
        ["Distância do Realized Price", pct(d.v.drp)], ["Oferta parada há mais de 1 ano", ok(refv("hodl_1y")) ? n1(refv("hodl_1y")) + "%" : "—"], ["Oferta em prejuízo", ok(refv("supply_loss")) ? n0(refv("supply_loss")) + "%" : "—"],
        ["Stablecoins vs pico de 2026", ok(refv("stable_now")) && ok(refv("stable_peak")) ? pct((refv("stable_now") / refv("stable_peak") - 1) * 100) : "—", ok(refv("stable_now")) && ok(refv("stable_peak")) ? tone(refv("stable_now") - refv("stable_peak")) : null]]);
      txt("onc-nota", "Custos on-chain da referência de " + base.ref.atualizado.split("-").reverse().join("/") + ", atualizada semanalmente; os MVRV usam o preço ao vivo.");
    } else { tiles("tiles-onc", []); txt("onc-nota", "MVRV e custos on-chain acompanhados só para o BTC. Para esta moeda, o Viés Médio/Longo Prazo usa sentimento e Mayer Multiple."); }
    var ci = d.ci, BTC = d.a === "BTC";
    tiles("tiles-ath", [["Topo em US$" + (ci.usd ? " (" + ci.usd.d + ")" : ""), ci.usd ? usd(ci.usd.v) : "—"], ["Distância do topo em US$", ci.usd ? pct(ci.usd.dd) : "—"],
      ["Falta até o topo em US$", ci.usd ? usd(ci.usd.falta) : "—"], ["Alta necessária em US$", ci.usd ? pct(ci.usd.alta) : "—"],
      ["Topo em R$" + (ci.brl ? " (" + ci.brl.d + ")" : ""), ci.brl ? brl(ci.brl.v) : "—"], ["Distância do topo em R$", ci.brl ? pct(ci.brl.dd) : "—"],
      ["Falta até o topo em R$", ci.brl ? brl(ci.brl.falta) : "—"], ["Alta necessária em R$", ci.brl ? pct(ci.brl.alta) : "—"]]);
    tiles("tiles-ouro", (BTC ? [["BTC em onças de ouro", ok(ci.oz) ? n2(ci.oz) + " oz" : "—"], ["Recorde em ouro (" + ci.ozData + ")", ok(ci.ozAth) ? n2(ci.ozAth) + " oz" : "—"],
      ["Distância do recorde em ouro", pct(ci.ozDd)], ["BTC no recorde em ouro, ao ouro de hoje", usd(ci.eqUsd)], ["Alta necessária para isso", pct(ci.eqAlta)]] : [])
      .concat([["Ouro, 1 onça (PAXG)", usd(ci.ouro)], ["Topo do ouro" + (ci.ouroTopo ? " (" + ci.ouroTopo.d + ")" : ""), ci.ouroTopo ? usd(ci.ouroTopo.v) : "—"], ["Ouro: distância do topo", ci.ouroTopo ? pct(ci.ouroTopo.dd) : "—"]]));
    txt("ouro-nota", BTC ? "Ouro pelo PAX Gold (1 PAXG = 1 onça troy), em dólar. “BTC no recorde em ouro” é quanto o BTC valeria se voltasse a comprar as mesmas onças do recorde, com o ouro no preço de hoje." : "A relação com o ouro é acompanhada só para o BTC; o ouro aparece como referência.");
    tiles("tiles-ciclo", [["Mayer Multiple", ok(ci.mayer) ? n2(ci.mayer) : "—"], ["Zona do Mayer", ci.mayerZona || "—"], ["Média simples de 200 dias", usd(ci.sma200)]]
      .concat(BTC ? [["Preço ÷ média de 2 anos", ok(ci.m2) ? n2(ci.m2) : "—"], ["Média de 2 anos (730 dias)", usd(ci.ma2a)], ["5× a média de 2 anos", ok(ci.ma2a) ? usd(5 * ci.ma2a) : "—"],
        ["Pi Cycle: média de 111 dias", usd(ci.s111)], ["Pi Cycle: 2× média de 350 dias", usd(ci.s2x350)], ["Pi Cycle", ci.piStatus || "—"]] : []));
    txt("ciclo-nota", "Mayer: abaixo de 0,8 historicamente barato; acima de 2,4 sobreaquecido." + (BTC ? " Média de 2 anos: abaixo dela, zona historicamente barata; acima de 5×, zona de topo. Pi Cycle: sinal de topo quando a média de 111 dias cruza para cima de 2× a de 350; não sinaliza fundo." : " Média de 2 anos e Pi Cycle só para o BTC."));
    tiles("tiles-modelos", ci.arco && ci.pl ? [["Arco-Íris: faixa", ci.arco.faixa], ["Distância da linha do Arco-Íris", pct(ci.arco.pos)], ["Linha do Arco-Íris hoje", usd(ci.arco.centro)],
      ["Power Law: valor justo", usd(ci.pl.justo)], ["Distância do valor justo", pct(ci.pl.dist)], ["Posição no corredor", n0(ci.pl.pos) + "%"], ["Power Law: suporte", usd(ci.pl.sup)], ["Power Law: resistência", usd(ci.pl.res)], ["Arco-Íris: linha valia este preço em", ci.arco.dataEq]] : []);
    txt("modelos-nota", BTC ? "Os dois modelos dividem o peso no placar. Power Law de Giovanni Santostasi (suporte e resistência proporcionais aos do Bitbo); preço abaixo do suporte invalidaria o modelo. Arco-Íris com calibração própria. Preço perto do piso dos dois pode ser fundo histórico ou sinal de que os modelos estão perdendo aderência." : "Arco-Íris e Power Law existem só para o BTC.");
    medoGanancia();
    var dbox = $("tiles-dom"); dbox.replaceChildren();
    [["Agora", ci.dom, ci.domOntem, "desde ontem"], ["Há 1 semana", ci.domSem, ci.domSem, "até hoje"], ["Há 1 mês", ci.domMes, ci.domMes, "até hoje"], ["Há 3 meses" + (ci.dom3mData ? " (" + ci.dom3mData + ")" : ""), ci.dom3m, ci.dom3m, "até hoje"]].forEach(function (x) {
      var t = document.createElement("div"), l = document.createElement("span"), v = document.createElement("span"), a = document.createElement("span"), rf = document.createElement("span");
      t.className = "tile dom-t"; l.className = "l"; v.className = "v"; a.className = "dom-seta"; rf.className = "dom-ref";
      l.textContent = x[0]; v.textContent = ok(x[1]) ? n1(x[1]) + "%" : "—";
      var dl = ok(ci.dom) && ok(x[2]) ? Math.round((ci.dom - x[2]) * 10) / 10 : null;
      a.textContent = dl == null ? "—" : (dl > 0 ? "▲ +" : dl < 0 ? "▼ −" : "● ") + n1(Math.abs(dl)) + " p.p."; if (dl) a.classList.add(dl > 0 ? "good" : "bad");
      rf.textContent = x[3]; t.append(l, v, a, rf); dbox.appendChild(t);
    });
    txt("dom-3m-fonte", ci.dom3mFonte ? "Há 3 meses: " + ci.dom3mFonte + "." : "");
    try { window.dispatchEvent(new CustomEvent("painel:dados", { detail: { mk: base.mk, fx: base.fx, pares: base.pares, usdt: base.usdt, ativo: d.a, preco: d.p, ids: Object.keys(ATIVOS).map(function (k) { return [k, ATIVOS[k].cg]; }) } })); } catch (e) {}
    window.painelUltimo = d; window.painelNiveis = niveis(d).filter(function (x) { return !x.liq; });
    try { window.dispatchEvent(new CustomEvent("painel:leitura")); } catch (e) {}
    var erros = base.erros.concat((porAtivo[d.a] || {}).erros || []);
    txt("status", "Atualizado às " + new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }) + " (Brasília)." + (erros.length ? " Não carregou: " + erros.join(", ") + "." : ""), erros.length ? "warn" : null);
  }

  // ---------- Fear & Greed: medidor, valores históricos e máxima e mínima do ano ----------
  var FGF = [[25, "Medo extremo", "#ea3943"], [46, "Medo", "#ea8c00"], [54, "Neutro", "#f3d42f"], [75, "Ganância", "#93d900"], [100, "Ganância extrema", "#16c784"]];
  function fgFaixa(v) { for (var i = 0; i < FGF.length; i++) if (v <= FGF[i][0]) return FGF[i]; return FGF[4]; }
  function medoGanancia() {
    var F = base.fng && base.fng.fear_greed, g = $("fg-gauge"); if (!g) return;
    if (!F || !ok(+F.atual)) { g.textContent = "—"; return; }
    var v = +F.atual, ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), cx = 120, cy = 120, R = 92, ini = 0;
    svg.setAttribute("viewBox", "0 0 240 150"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Fear & Greed em " + v + ", " + fgFaixa(v)[1]);
    function pt(x, rr) { var a = Math.PI * (1 - x / 100); return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)]; }
    FGF.forEach(function (f) {
      var a = pt(ini + 1.5, R), b = pt(f[0] - 1.5, R), pa = document.createElementNS(ns, "path");
      pa.setAttribute("d", "M" + a[0] + " " + a[1] + " A " + R + " " + R + " 0 0 1 " + b[0] + " " + b[1]);
      pa.setAttribute("fill", "none"); pa.setAttribute("stroke", f[2]); pa.setAttribute("stroke-width", "11"); pa.setAttribute("stroke-linecap", "round"); pa.setAttribute("opacity", fgFaixa(v) === f ? "1" : ".35");
      svg.appendChild(pa); ini = f[0] + 1;
    });
    var k = pt(v, R), c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", k[0]); c.setAttribute("cy", k[1]); c.setAttribute("r", "9"); c.setAttribute("fill", "#fff"); c.setAttribute("stroke", "#0a0a0a"); c.setAttribute("stroke-width", "3"); c.setAttribute("class", "fg-dot"); svg.appendChild(c);
    var t1 = document.createElementNS(ns, "text"); t1.setAttribute("x", cx); t1.setAttribute("y", cy - 14); t1.setAttribute("text-anchor", "middle"); t1.setAttribute("class", "fg-num"); t1.textContent = v; svg.appendChild(t1);
    var t2 = document.createElementNS(ns, "text"); t2.setAttribute("x", cx); t2.setAttribute("y", cy + 12); t2.setAttribute("text-anchor", "middle"); t2.setAttribute("class", "fg-lab"); t2.textContent = fgFaixa(v)[1]; svg.appendChild(t2);
    g.replaceChildren(svg);
    function linhas(id, arr) {
      var box = $(id); if (!box) return; box.replaceChildren();
      arr.forEach(function (l) {
        var row = document.createElement("div"), a = document.createElement("span"), b = document.createElement("b");
        row.className = "fg-row"; a.textContent = l[0] + (l[2] ? " (" + l[2].split("-").reverse().join("/") + ")" : "");
        if (!ok(l[1])) b.textContent = "—"; else { var f = fgFaixa(+l[1]); b.textContent = f[1] + " · " + l[1]; b.style.background = f[2]; b.className = "fg-pill" + (+l[1] > 46 && +l[1] <= 54 ? " fg-escuro" : ""); }
        row.append(a, b); box.appendChild(row);
      });
    }
    linhas("fg-hist", [["Ontem", F.ontem], ["Semana passada", F.semana], ["Mês passado", F.mes]]);
    var mx = F.max_ano || {}, mn = F.min_ano || {};
    linhas("fg-ano", [["Máxima anual", mx.valor, mx.data], ["Mínima anual", mn.valor, mn.data]]);
  }

  // ---------- Controle ----------
  function vai(forcar) {
    history.replaceState(null, "", "#" + st.ativo + "-" + st.periodo);
    var o = porAtivo[st.ativo];
    if (!forcar && o && Date.now() - o.t < 5 * 60e3) return Promise.resolve(desenha());
    txt("status", "Carregando " + st.ativo + "…");
    return carregaAtivo(st.ativo).then(desenha);
  }
  document.querySelectorAll("[data-ativo]").forEach(function (b) {
    if (ATIVOS_ON.indexOf(b.dataset.ativo) < 0) { b.hidden = true; b.style.display = "none"; return; }
    b.addEventListener("click", function () { st.ativo = b.dataset.ativo; vai(false); });
  });
  document.querySelectorAll("[data-periodo]").forEach(function (b) { b.addEventListener("click", function () { st.periodo = b.dataset.periodo; vai(false); }); });
  $("atualizar").addEventListener("click", function () { carregaBase(false).then(function () { return vai(true); }); });
  window.addEventListener("painel:liq", function () { if (porAtivo[st.ativo]) desenha(); });
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (porAtivo[st.ativo]) desenha(); }, 200); });
  setInterval(function () { if (document.visibilityState === "visible") carregaBase(false).then(function () { return vai(true); }); }, 5 * 60e3);
  carregaBase(true).then(function () { return vai(true); }).catch(function (e) { txt("status", "Erro ao carregar: " + e.message, "bad"); });
})();
