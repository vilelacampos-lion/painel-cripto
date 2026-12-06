// Heatmap de liquidações (estimativa própria) — futuros perpétuos da Binance.
// Modelo: a cada candle em que o open interest (em moedas) sobe, novas posições entram no preço típico do candle.
// Elas se dividem entre compradas e vendidas pela proporção de contas long/short e entre faixas de alavancagem;
// cada faixa gera um preço de liquidação. Quando o preço passa por ele, a faixa é "varrida" e some; quando o open
// interest cai, todas as posições em aberto encolhem na mesma proporção. Não são ordens reais nem dados da CoinGlass.
(function () {
  "use strict";
  var API = "https://fapi.binance.com";
  var SIMB = { BTC: "BTCUSDT", ETH: "ETHUSDT", SOL: "SOLUSDT", XRP: "XRPUSDT" };
  var FAIXAS = {
    "12h": { iv: "5m", n: 144, ms: 300e3, rot: "12 horas" },
    "24h": { iv: "5m", n: 288, ms: 300e3, rot: "24 horas" },
    "3d": { iv: "15m", n: 288, ms: 900e3, rot: "3 dias" },
    "1s": { iv: "30m", n: 336, ms: 1800e3, rot: "1 semana" },
    "2s": { iv: "1h", n: 336, ms: 3600e3, rot: "2 semanas" },
    "1m": { iv: "2h", n: 360, ms: 7200e3, rot: "1 mês" }
  };
  // Alavancagem: [multiplicador, peso]
  var MODELOS = {
    baixa: [[5, 0.2], [10, 0.4], [25, 0.3], [50, 0.1]],
    padrao: [[10, 0.3], [25, 0.3], [50, 0.25], [100, 0.15]],
    alta: [[25, 0.25], [50, 0.35], [100, 0.4]]
  };
  var MMR = 0.005, LINHAS = 190;
  var PALETAS = {
    viridis: [[0, [38, 8, 64]], [0.25, [59, 82, 139]], [0.5, [33, 145, 140]], [0.75, [94, 201, 98]], [1, [253, 231, 37]]],
    bitcoin: [[0, [12, 8, 4]], [0.35, [110, 45, 0]], [0.65, [247, 147, 26]], [0.85, [255, 205, 130]], [1, [255, 255, 255]]]
  };
  var st = { faixa: "1s", modelo: "padrao", cor: "viridis", gama: 0.55, ativo: "BTC" };
  var cache = {}, atual = null, revelou = false, visivel = false, timer = 0;

  function $(id) { return document.getElementById(id); }
  var L = window.d3 ? d3.formatLocale({ decimal: ",", thousands: ".", grouping: [3] }) : null;
  function n0(v) { return L ? L.format(",.0f")(v) : String(Math.round(v)); }
  function n1(v) { return L ? L.format(",.1f")(v) : v.toFixed(1); }
  function px(v) { var a = Math.abs(v); return a >= 1000 ? n0(v) : a >= 10 ? (L ? L.format(",.2f")(v) : v.toFixed(2)) : (L ? L.format(",.4f")(v) : v.toFixed(4)); }
  function mi(v) { return v >= 1e9 ? n1(v / 1e9) + " bi" : v >= 1e6 ? n1(v / 1e6) + " mi" : n0(v / 1e3) + " mil"; }
  function n4(v) { return L ? L.format(",.4f")(v) : v.toFixed(4); }
  function pct(v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + n1(Math.abs(v)) + "%"; }
  function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function cor(t) {
    var p = PALETAS[st.cor], i = 1; t = Math.max(0, Math.min(1, t));
    while (i < p.length - 1 && t > p[i][0]) i++;
    var a = p[i - 1], b = p[i], k = (t - a[0]) / (b[0] - a[0] || 1);
    return [a[1][0] + (b[1][0] - a[1][0]) * k, a[1][1] + (b[1][1] - a[1][1]) * k, a[1][2] + (b[1][2] - a[1][2]) * k];
  }

  // ---------- Dados ----------
  function baixa(ativo, faixa) {
    var k = ativo + faixa, c = cache[k];
    if (c && Date.now() - c.t < 120e3) return Promise.resolve(c.d);
    var F = FAIXAS[faixa], s = SIMB[ativo], lim = Math.min(500, F.n * 2);
    return Promise.all([
      json(API + "/fapi/v1/klines?symbol=" + s + "&interval=" + F.iv + "&limit=" + lim),
      json(API + "/futures/data/openInterestHist?symbol=" + s + "&period=" + F.iv + "&limit=" + lim),
      json(API + "/futures/data/globalLongShortAccountRatio?symbol=" + s + "&period=" + F.iv + "&limit=" + lim).catch(function () { return []; })
    ]).then(function (r) {
      var d = { k: r[0].map(function (x) { return { t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4] }; }), oi: {}, ls: {} };
      r[1].forEach(function (x) { d.oi[+x.timestamp] = +x.sumOpenInterest; });
      r[2].forEach(function (x) { d.ls[+x.timestamp] = +x.longAccount; });
      cache[k] = { t: Date.now(), d: d };
      return d;
    });
  }

  // ---------- Modelo ----------
  function calcula(d, faixa, modelo) {
    var F = FAIXAS[faixa], tiers = MODELOS[modelo], k = d.k, n = k.length, ini = Math.max(1, n - F.n);
    var vis = k.slice(ini), lo = Infinity, hi = -Infinity;
    vis.forEach(function (c) { if (c.l < lo) lo = c.l; if (c.h > hi) hi = c.h; });
    var meio = (lo + hi) / 2, folga = Math.max((hi - lo) * 0.35, meio * 0.06);
    var pMin = lo - folga, pMax = hi + folga, passo = (pMax - pMin) / LINHAS;
    var ativos = [], mat = new Float32Array(vis.length * LINHAS), oiAnt = null, lsAnt = 0.5;
    function oiDe(c) { var v = d.oi[c.t + F.ms]; if (v == null) v = d.oi[c.t]; return v; }
    for (var i = 0; i < n; i++) {
      var c = k[i], oi = oiDe(c), ls = d.ls[c.t + F.ms] != null ? d.ls[c.t + F.ms] : d.ls[c.t] != null ? d.ls[c.t] : lsAnt; lsAnt = ls;
      // 1) liquidações: o candle varre os níveis que tocou
      if (ativos.length) ativos = ativos.filter(function (a) { return a.lado === "L" ? c.l > a.p : c.h < a.p; });
      if (oi != null && oiAnt != null) {
        var dOi = oi - oiAnt;
        if (dOi < 0 && oiAnt > 0) { var f = oi / oiAnt; ativos.forEach(function (a) { a.v *= f; }); }
        else if (dOi > 0) {
          var ent = (c.h + c.l + c.c) / 3, nocional = dOi * ent, sh = 0.5 + (ls - 0.5) * 0.5;
          tiers.forEach(function (tr) {
            var lev = tr[0], w = tr[1];
            ativos.push({ lado: "L", p: ent * (1 - 1 / lev + MMR), v: nocional * w * sh });
            ativos.push({ lado: "S", p: ent * (1 + 1 / lev - MMR), v: nocional * w * (1 - sh) });
          });
        }
      }
      if (oi != null) oiAnt = oi;
      // 2) retrato da coluna
      if (i >= ini) {
        var col = i - ini, base = col * LINHAS;
        for (var j = 0; j < ativos.length; j++) {
          var a = ativos[j], row = Math.floor((a.p - pMin) / passo);
          if (row >= 0 && row < LINHAS) mat[base + row] += a.v;
        }
      }
    }
    // Níveis atuais (última coluna) agrupados em faixas de ~0,5%
    var preco = vis[vis.length - 1].c, grupos = {};
    ativos.forEach(function (a) { var g = Math.round(Math.log(a.p) / 0.005); (grupos[g] = grupos[g] || { p: 0, v: 0, lado: a.lado, ps: 0 }); grupos[g].v += a.v; grupos[g].ps += a.p * a.v; });
    var lista = Object.keys(grupos).map(function (g) { var x = grupos[g]; return { p: x.ps / x.v, v: x.v }; }).filter(function (x) { return x.v > 0; });
    var acima = lista.filter(function (x) { return x.p > preco; }).sort(function (a, b) { return b.v - a.v; });
    var abaixo = lista.filter(function (x) { return x.p < preco; }).sort(function (a, b) { return b.v - a.v; });
    function soma(arr, lim) { return arr.reduce(function (s, x) { return s + (lim == null || Math.abs(x.p / preco - 1) <= lim ? x.v : 0); }, 0); }
    var mx = 0; for (var m = 0; m < mat.length; m++) if (mat[m] > mx) mx = mat[m];
    return { vis: vis, mat: mat, pMin: pMin, pMax: pMax, passo: passo, mx: mx, preco: preco,
      acima: acima.slice(0, 4).map(function (x) { x.dist = (x.p / preco - 1) * 100; return x; }),
      abaixo: abaixo.slice(0, 4).map(function (x) { x.dist = (x.p / preco - 1) * 100; return x; }),
      totS: soma(acima), totL: soma(abaixo), s10: soma(acima, 0.1), l10: soma(abaixo, 0.1) };
  }

  // ---------- Desenho ----------
  var cv, ctx, off, offCtx, cab, M = { l: 6, r: 74, t: 10, b: 26 };
  function desenha(rev) {
    if (!atual || !cv) return;
    var r = atual, W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    var nc = r.vis.length, pw = W - M.l - M.r, ph = H - M.t - M.b;
    off.width = nc; off.height = LINHAS;
    var img = offCtx.createImageData(nc, LINHAS), teto = r.mx * (1 - st.gama * 0.85) || 1;
    for (var col = 0; col < nc; col++) for (var row = 0; row < LINHAS; row++) {
      var v = r.mat[col * LINHAS + row] / teto, rgb = cor(Math.pow(Math.min(1, v), 0.55)), idx = ((LINHAS - 1 - row) * nc + col) * 4;
      img.data[idx] = rgb[0]; img.data[idx + 1] = rgb[1]; img.data[idx + 2] = rgb[2]; img.data[idx + 3] = 255;
    }
    offCtx.putImageData(img, 0, 0);
    var mostra = rev == null ? 1 : rev, wv = Math.max(1, Math.round(pw * mostra));
    ctx.save(); ctx.beginPath(); ctx.rect(M.l, M.t, wv, ph); ctx.clip();
    ctx.imageSmoothingEnabled = true; ctx.drawImage(off, M.l, M.t, pw, ph);
    // candles
    var y = function (p) { return M.t + ph * (1 - (p - r.pMin) / (r.pMax - r.pMin)); }, cw = pw / nc;
    r.vis.forEach(function (c, i) {
      var x = M.l + cw * (i + 0.5), up = c.c >= c.o;
      ctx.strokeStyle = up ? "#3ccf8e" : "#ff5c5c"; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y(c.h)); ctx.lineTo(x, y(c.l)); ctx.stroke();
      var bw = Math.max(1, cw * 0.6), y1 = y(Math.max(c.o, c.c)), y2 = y(Math.min(c.o, c.c));
      ctx.fillRect(x - bw / 2, y1, bw, Math.max(1, y2 - y1));
    });
    ctx.restore();
    // preço atual
    var yp = y(r.preco);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.moveTo(M.l, yp); ctx.lineTo(M.l + pw, yp); ctx.stroke(); ctx.setLineDash([]);
    // eixo de preço
    ctx.font = "11px 'JetBrains Mono', monospace"; ctx.fillStyle = "#9a9a9a"; ctx.textBaseline = "middle";
    var tk = window.d3 ? d3.scaleLinear().domain([r.pMin, r.pMax]).ticks(7) : [];
    tk.forEach(function (p) { ctx.fillText(px(p), M.l + pw + 8, y(p)); });
    ctx.fillStyle = "#fff"; ctx.fillRect(M.l + pw + 2, yp - 9, M.r - 4, 18); ctx.fillStyle = "#0a0a0a"; ctx.font = "600 11px 'JetBrains Mono', monospace"; ctx.fillText(px(r.preco), M.l + pw + 6, yp);
    // eixo de tempo
    ctx.fillStyle = "#9a9a9a"; ctx.font = "11px 'JetBrains Mono', monospace"; ctx.textBaseline = "alphabetic";
    var passos = 6, curto = FAIXAS[st.faixa].ms < 1800e3;
    for (var i = 0; i <= passos; i++) {
      var ci = Math.min(nc - 1, Math.round(i * (nc - 1) / passos)), dt = new Date(r.vis[ci].t), x = M.l + cw * (ci + 0.5);
      var s = curto ? ("0" + dt.getHours()).slice(-2) + ":" + ("0" + dt.getMinutes()).slice(-2) : ("0" + dt.getDate()).slice(-2) + "/" + ("0" + (dt.getMonth() + 1)).slice(-2);
      ctx.textAlign = i === 0 ? "left" : i === passos ? "right" : "center"; ctx.fillText(s, x, H - 8);
    }
    ctx.textAlign = "left";
  }
  function revela() {
    if (!atual) return;
    var t0 = performance.now(), dur = 1600;
    (function q(t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); desenha(e); if (p < 1) requestAnimationFrame(q); })(t0);
  }

  function lista() {
    var r = atual, box = $("lq-lista"); if (!box || !r) return; box.replaceChildren();
    var mx = Math.max.apply(null, r.acima.concat(r.abaixo).map(function (x) { return x.v; }).concat([1]));
    function bloco(tit, arr, cls) {
      var h = document.createElement("p"); h.className = "lq-sub " + cls; h.textContent = tit; box.appendChild(h);
      arr.forEach(function (x) {
        var row = document.createElement("div"); row.className = "lq-row";
        var a = document.createElement("b"); a.textContent = px(x.p);
        var tr = document.createElement("span"); tr.className = "lq-bar"; var i = document.createElement("i"); i.className = cls; i.style.width = Math.max(4, x.v / mx * 100) + "%"; tr.appendChild(i);
        var v = document.createElement("span"); v.className = "lq-v"; v.textContent = mi(x.v);
        var d = document.createElement("span"); d.className = "lq-d " + (x.dist > 0 ? "good" : "bad"); d.textContent = pct(x.dist);
        row.append(a, tr, v, d); box.appendChild(row);
      });
      if (!arr.length) { var e = document.createElement("p"); e.className = "muted"; e.textContent = "Sem faixas relevantes"; box.appendChild(e); }
    }
    bloco("Acima · liquidações de shorts", r.acima.slice().sort(function (a, b) { return b.p - a.p; }), "lq-s");
    bloco("Abaixo · liquidações de longs", r.abaixo.slice().sort(function (a, b) { return b.p - a.p; }), "lq-l");
    var tot = r.totL + r.totS || 1;
    var t = function (id, s) { var e = $(id); if (e) e.textContent = s; };
    t("lq-tot", "US$ " + mi(tot)); t("lq-totl", "US$ " + mi(r.totL) + " · " + n0(r.totL / tot * 100) + "%"); t("lq-tots", "US$ " + mi(r.totS) + " · " + n0(r.totS / tot * 100) + "%");
    var bl = $("lq-barl"); if (bl) bl.style.width = (r.totL / tot * 100).toFixed(1) + "%";
  }

  // ---------- Leitura cruzada com o resto do painel ----------
  function cruza() {
    var box = $("lq-cruza"), r = atual, d = window.painelUltimo; if (!box || !r) return;
    var linhas = [], s1 = r.acima[0], l1 = r.abaixo[0];
    var lado = r.s10 > r.l10 * 1.3 ? "S" : r.l10 > r.s10 * 1.3 ? "L" : "=";
    linhas.push(["Assimetria até ±10%", lado === "S" ? "Há mais liquidações de shorts acima (US$ " + mi(r.s10) + ") do que de longs abaixo (US$ " + mi(r.l10) + "). Faixas grandes costumam atrair o preço: o caminho de menor resistência estimado é para cima, com risco de short squeeze." : lado === "L" ? "Há mais liquidações de longs abaixo (US$ " + mi(r.l10) + ") do que de shorts acima (US$ " + mi(r.s10) + "). O caminho de menor resistência estimado é para baixo, com risco de cascata de liquidações de compradores." : "Liquidações equilibradas dos dois lados (US$ " + mi(r.l10) + " abaixo e US$ " + mi(r.s10) + " acima): sem ímã dominante.", lado === "S" ? "good" : lado === "L" ? "bad" : ""]);
    if (d && d.a === st.ativo) {
      var fund = d.o && d.o.funding, oi7 = d.o && d.o.oi7;
      if (fund != null && isFinite(fund)) linhas.push(["Funding", fund < 0 ? "Funding negativo (" + n4(fund) + "%): vendidos pagando para manter posição. Com faixas de shorts acima, isso reforça o risco de squeeze para cima." : fund > 0.03 ? "Funding alto (" + n4(fund) + "%): comprados alavancados e caros. Com faixas de longs abaixo, aumenta o risco de queda em cascata." : "Funding neutro: a alavancagem não está esticada para nenhum lado.", fund < 0 ? "good" : fund > 0.03 ? "bad" : ""]);
      if (oi7 != null && isFinite(oi7)) linhas.push(["Open interest em 7 dias", (oi7 > 0 ? "Subiu " : "Caiu ") + n1(Math.abs(oi7)) + "%: " + (oi7 > 0 ? "entrou alavancagem nova, e as faixas do mapa tendem a ficar mais fortes." : "houve desalavancagem; parte das faixas antigas já foi fechada ou liquidada."), ""]);
      if (d.vies) linhas.push(["Viés Curto Prazo do placar", d.vies.curtoLab + (lado === "S" && d.vies.curto <= -0.33 ? ": o placar pesa contra, mas o mapa aponta combustível para um repique de curto prazo." : lado === "L" && d.vies.curto <= -0.33 ? ": placar e mapa apontam na mesma direção, para baixo." : lado === "S" && d.vies.curto >= 0.33 ? ": placar e mapa apontam na mesma direção, para cima." : "."), ""]);
      // Confluência: faixas de liquidação perto de níveis do painel (até 1,5%)
      var nv = (window.painelNiveis || []).filter(function (x) { return x && isFinite(x.preco); }), conf = [];
      r.acima.concat(r.abaixo).forEach(function (f) {
        nv.forEach(function (x) { if (Math.abs(x.preco / f.p - 1) <= 0.015) conf.push(px(f.p) + " (" + (f.p > r.preco ? "shorts" : "longs") + ", US$ " + mi(f.v) + ") perto de " + x.nivel + " em " + px(x.preco)); });
      });
      linhas.push(["Confluências com o mapa de níveis", conf.length ? conf.slice(0, 4).join("; ") + ". Nível técnico e faixa de liquidação no mesmo lugar tendem a gerar reação mais forte (suporte ou resistência reforçados, ou aceleração se rompidos)." : "Nenhuma faixa principal coincide (até 1,5%) com médias, custos on-chain ou modelos do painel.", conf.length ? "warn" : ""]);
    }
    if (s1 && l1) linhas.push(["Faixas principais", "Maior faixa de shorts em " + px(s1.p) + " (" + pct(s1.dist) + ", US$ " + mi(s1.v) + "); maior de longs em " + px(l1.p) + " (" + pct(l1.dist) + ", US$ " + mi(l1.v) + ")."]);
    box.replaceChildren();
    linhas.forEach(function (l) {
      var li = document.createElement("li"), b = document.createElement("b"), s = document.createElement("span");
      b.textContent = l[0]; s.textContent = l[1]; if (l[2]) li.className = l[2]; li.append(b, s); box.appendChild(li);
    });
  }

  function publica() {
    var r = atual;
    window.painelLiq = r ? { ativo: st.ativo, faixa: FAIXAS[st.faixa].rot, preco: r.preco, acima: r.acima, abaixo: r.abaixo, s10: r.s10, l10: r.l10, totS: r.totS, totL: r.totL } : null;
    try { window.dispatchEvent(new CustomEvent("painel:liq")); } catch (e) {}
  }

  var pedido = 0;
  function carrega() {
    var meu = ++pedido, stt = $("lq-status");
    if (stt) { stt.textContent = "Calculando…"; stt.className = "lq-status"; }
    baixa(st.ativo, st.faixa).then(function (d) {
      if (meu !== pedido) return;
      atual = calcula(d, st.faixa, st.modelo);
      var t = $("lq-titulo"); if (t) t.textContent = "Binance " + SIMB[st.ativo];
      if (stt) { var h = new Date(); stt.textContent = "Atualizado às " + ("0" + h.getHours()).slice(-2) + ":" + ("0" + h.getMinutes()).slice(-2); stt.className = "lq-status ok"; }
      if (visivel && !revelou) { revelou = true; revela(); } else desenha();
      lista(); cruza(); publica();
    }).catch(function (e) {
      if (meu !== pedido) return;
      if (stt) { stt.textContent = "Binance não respondeu (" + (e && e.message || "erro") + "). Tente de novo em instantes."; stt.className = "lq-status erro"; }
    });
  }

  // ---------- Controles e eventos ----------
  function liga() {
    cv = $("lq-cv"); if (!cv) return;
    ctx = cv.getContext("2d"); off = document.createElement("canvas"); offCtx = off.getContext("2d");
    document.querySelectorAll("[data-lq]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.lq, v = b.dataset.v; st[k] = v;
        document.querySelectorAll('[data-lq="' + k + '"]').forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        if (k === "cor") { desenha(); return; }
        if (k === "modelo" && atual && cache[st.ativo + st.faixa]) { atual = calcula(cache[st.ativo + st.faixa].d, st.faixa, st.modelo); desenha(); lista(); cruza(); publica(); return; }
        carrega();
      });
    });
    var sl = $("lq-int"); if (sl) sl.addEventListener("input", function () { st.gama = +sl.value / 100; desenha(); });
    var at = $("lq-atualiza"); if (at) at.addEventListener("click", function () { cache = {}; carrega(); });
    // tooltip
    var tip = $("tip");
    cv.addEventListener("pointermove", function (ev) {
      if (!atual || !tip) return;
      var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, pw = r.width - M.l - M.r, ph = r.height - M.t - M.b;
      if (x < M.l || x > M.l + pw || y < M.t || y > M.t + ph) { tip.hidden = true; return; }
      var col = Math.min(atual.vis.length - 1, Math.floor((x - M.l) / pw * atual.vis.length)), row = Math.min(LINHAS - 1, Math.floor((1 - (y - M.t) / ph) * LINHAS));
      var preco = atual.pMin + (row + 0.5) * atual.passo, v = atual.mat[col * LINHAS + row], dt = new Date(atual.vis[col].t);
      tip.replaceChildren();
      var b = document.createElement("b"); b.textContent = "US$ " + px(preco); tip.appendChild(b);
      [("0" + dt.getDate()).slice(-2) + "/" + ("0" + (dt.getMonth() + 1)).slice(-2) + " " + ("0" + dt.getHours()).slice(-2) + ":" + ("0" + dt.getMinutes()).slice(-2), "Liquidações estimadas nesta faixa: US$ " + mi(v), preco > atual.preco ? "Acima do preço: shorts" : "Abaixo do preço: longs"].forEach(function (s) { var e = document.createElement("span"); e.textContent = s; tip.appendChild(e); });
      tip.hidden = false;
      tip.style.left = Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = Math.min(ev.clientY + 14, innerHeight - tip.offsetHeight - 8) + "px";
    });
    cv.addEventListener("pointerleave", function () { if (tip) tip.hidden = true; });
    addEventListener("resize", function () { desenha(); });
    // segue a moeda escolhida no cabeçalho
    function ativoTopo() { var b = document.querySelector('[data-ativo][aria-pressed="true"]'); return b ? b.dataset.ativo : "BTC"; }
    new MutationObserver(function () { var a = ativoTopo(); if (a !== st.ativo) { st.ativo = a; carrega(); } })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
    st.ativo = ativoTopo();
    addEventListener("painel:leitura", cruza);
    // carrega quando a seção chega perto da tela e revela o mapa da esquerda para a direita
    var sec = $("liquidacoes");
    if ("IntersectionObserver" in window && sec) {
      new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          visivel = en.isIntersecting;
          if (en.isIntersecting) { if (!atual) carrega(); else if (!revelou) { revelou = true; revela(); } }
          else revelou = false;
        });
      }, { threshold: 0.25 }).observe(sec);
      setTimeout(function () { if (!atual) carrega(); }, 2500);
    } else carrega();
    timer = setInterval(function () { if (!document.hidden) { delete cache[st.ativo + st.faixa]; carrega(); } }, 5 * 60e3);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", liga); else liga();
})();
