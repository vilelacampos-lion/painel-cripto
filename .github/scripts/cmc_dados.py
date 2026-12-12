"""Monta data/cmc.json e data/dom_hist.json a partir das respostas do CoinMarketCap salvas em arquivo
pela tarefa agendada diária. Usa as mesmas regras dos carregadores do painel privado (mkt_global, btc_deep,
eth_deep, sol_deep), para que o placar do site e o do painel leiam os mesmos números.

Uso: python .github/scripts/cmc_dados.py --global g.txt [--btc b.txt] [--eth e.txt] [--sol s.txt]
Cada arquivo pode ser a saída crua da ferramenta (a primeira linha é o JSON). Arquivo ausente ou com
erro mantém o bloco anterior de data/cmc.json."""
import argparse, json, re, sys
from datetime import date, datetime, timedelta, timezone

CMC, DOM = "data/cmc.json", "data/dom_hist.json"
ROT = {"extreme fear": "Medo extremo", "fear": "Medo", "neutral": "Neutro", "greed": "Ganância", "extreme greed": "Ganância extrema"}
PT = {"shorts_pressing": "Vendidos pressionando", "longs_unwinding": "Comprados saindo", "shorts_covering": "Vendidos recomprando",
      "longs_building": "Comprados entrando", "liquidity_tightening": "Apertando", "liquidity_easing": "Afrouxando",
      "unconfirmed_rally": "Alta sem confirmação", "unconfirmed_decline": "Queda sem confirmação", "unconfirmed_selloff": "Queda sem confirmação",
      "bearish": "baixista", "bullish": "altista", "neutral": "neutro", "defensive": "defensivo"}


def le(caminho):
    if not caminho:
        return None
    try:
        txt = open(caminho, encoding="utf-8").read().lstrip()
        obj, _ = json.JSONDecoder().raw_decode(txt)
        return obj
    except (OSError, ValueError) as e:
        print(f"{caminho}: {e}", file=sys.stderr)
        return None


def n(s):
    """'2.03 T', '+58.42%' -> número."""
    if s is None:
        return None
    t, mult = str(s).strip(), 1
    m = re.search(r"([TBM])$", t)
    if m:
        mult = {"T": 1e12, "B": 1e9, "M": 1e6}[m.group(1)]
        t = t[:-1]
    try:
        return float(re.sub(r"[%+,\s]", "", t)) * mult
    except ValueError:
        return None


def dia_antes(ts):
    """'27 August 2026 12:00 AM UTC+0' -> '2026-08-26' (o retrato das 00:00 UTC é do dia anterior)."""
    try:
        d = datetime.strptime(" ".join(str(ts).split()[:3]), "%d %B %Y").date()
        return (d - timedelta(days=1)).isoformat()
    except ValueError:
        return None


def pt(v):
    return None if v is None else PT.get(v, str(v).replace("_", " "))


def bloco_global(g, velho, hist):
    s = (g.get("sentiment") or {}).get("fear_greed") or {}
    cur, h, y = s.get("current") or {}, s.get("history") or {}, s.get("yearly") or {}
    fg = dict(velho.get("fear_greed") or {})
    if cur.get("index") is not None:
        fg.update({"atual": cur["index"], "rotulo": ROT.get(str(cur.get("value", "")).lower(), cur.get("value")),
                   "ontem": (h.get("yesterday") or {}).get("index"), "semana": (h.get("last_week") or {}).get("index"),
                   "mes": (h.get("last_month") or {}).get("index")})
        for k, chave in (("max", "max_ano"), ("min", "min_ano")):
            x = y.get(k) or {}
            if x.get("index") is not None:
                fg[chave] = {"valor": x["index"], "rotulo": ROT.get(str(x.get("value", "")).lower(), x.get("value")), "data": dia_antes(x.get("timestamp"))}
    dom = dict(velho.get("dominancia_btc") or {})
    b = (g.get("dominance") or {}).get("btc") or {}
    if n(b.get("current")) is not None:
        hb = b.get("history") or {}
        atual = n(b.get("current"))
        dom.update({"atual": round(atual, 1), "ontem": r1(n(hb.get("yesterday"))), "semana": r1(n(hb.get("last_week"))), "mes": r1(n(hb.get("last_month")))})
        hoje = date.today().isoformat()
        hist[:] = [x for x in hist if x["d"] != hoje] + [{"d": hoje, "v": round(atual, 2)}]
        hist[:] = hist[-120:]
        velhos = [x for x in hist if (date.today() - date.fromisoformat(x["d"])).days >= 88]
        if velhos:
            alvo = date.today() - timedelta(days=90)
            x = min(velhos, key=lambda x: abs((date.fromisoformat(x["d"]) - alvo).days))
            dom.update({"tres_meses": round(x["v"], 1), "tres_meses_data": x["d"], "tres_meses_fonte": "CoinMarketCap (leitura diária guardada pelo site)"})
    lev = g.get("leverage") or {}
    mercado = {"funding_pct": n(((lev.get("funding_rate") or {}).get("average") or {}).get("current")),
               "oi_total": n(((lev.get("open_interest") or {}).get("total") or {}).get("current"))}
    ref = None
    try:
        ref = datetime.strptime(" ".join(str(g.get("last_updated")).split()[:3]), "%d %B %Y").date().isoformat()
    except ValueError:
        pass
    return fg, dom, mercado, ref


def r1(v):
    return None if v is None else round(v, 1)


def bloco_btc(b):
    r = b.get("result", b)
    if r.get("ok") is False:
        raise ValueError("relatório de BTC com erro")
    d = r.get("data") or r
    d = d.get("data", d)
    L = d["lanes"]
    etf, cb, pp = L.get("etf_institutional_demand") or {}, L.get("coinbase_premium_index") or {}, L.get("perp_positioning") or {}
    cx, mc, pm = L.get("cross_asset_correlation") or {}, L.get("macro_regime") or {}, L.get("prediction_market_probability") or {}
    walls = pp.get("liq_walls") or {}
    nas = next((c for c in cx.get("correlations") or [] if c.get("asset") == "Nasdaq"), {})
    mt = (pm.get("medium_term") or [{}])[0] or {}
    rel = pp.get("price_oi_relation")
    ativo = {"perp_relation": rel, "perp_pt": pt(rel), "oi_7d": pp.get("oi_change_7d_pct"), "funding": pp.get("funding_rate_pct"),
             "etf_1d": etf.get("flow_1d_usd"), "etf_5d": etf.get("flow_5d_usd"), "etf_streak": etf.get("flow_streak_days"), "etf_as_of": etf.get("as_of_date"),
             "cb_premium": cb.get("premium_rate_pct"),
             "liq_acima": (walls.get("above") or {}).get("price"), "liq_abaixo": (walls.get("below") or {}).get("price"),
             "suporte": ((d.get("key_levels") or {}).get("decision") or {}).get("support", {}).get("price"),
             "resistencia": ((d.get("key_levels") or {}).get("decision") or {}).get("resistance", {}).get("price"),
             "poly": {"titulo": mt.get("event_title"), "fim": mt.get("end_date"),
                      "dips": [{"preco": l.get("strike_usd"), "p": l.get("yes_probability")} for l in mt.get("ladder") or [] if l.get("direction") == "dip"]}}
    macro = {"liquidez": cx.get("liquidity_regime"), "liquidez_pt": pt(cx.get("liquidity_regime")), "corr_nasdaq": nas.get("corr_30d"),
             "estado": mc.get("macro_state"),
             "eventos": [{"evento": e.get("event"), "ts": e.get("ts"), "importancia": e.get("importance_level")} for e in mc.get("upcoming_events") or []]}
    etf_diario = [{"data": x["date"], "fluxo": x["flow_usd"]} for x in etf.get("daily_flows") or [] if not x.get("pending")]
    return ativo, macro, etf_diario, d.get("as_of")


def bloco_major(e):
    r = e.get("result", e)
    if r.get("ok") is False or r.get("error"):
        raise ValueError("relatório com erro")
    d = r.get("data") or r
    d = d if "analysis_context" in d else d.get("data", d)
    cx = d["analysis_context"]
    txt = "\n".join((cx.get("drivers") or []) + (cx.get("conflicts") or []))

    def usd(rx):
        m = re.search(rx, txt)
        if not m:
            return None
        v = float(m.group(2).replace(",", "")) * {"B": 1e9, "M": 1e6}.get(m.group(3), 1)
        return -v if m.group(1) else v

    def num(rx):
        m = re.search(rx, txt)
        return float(m.group(1)) if m else None

    pm = cx.get("prediction_market") or {}
    q = pm.get("question") or ""
    mp = re.search(r"\$([\d,]+(?:\.\d+)?)", q)
    return {"etf_1d": usd(r"latest settled ETF flow is (-?)\$([\d,]+(?:\.\d+)?)([MB]?)"), "etf_5d": usd(r"Five-session ETF flow is (-?)\$([\d,]+(?:\.\d+)?)([MB]?)"),
            "oi_7d": num(r"open interest is[^\n]*?7-day change is ([-+]?[\d.]+)%"),
            "funding_txt": (re.search(r"Funding is ([^.\n]+)", txt) or [None, None])[1],
            "poly": {"pergunta": q or None, "p": pm.get("probability"), "preco": float(mp.group(1).replace(",", "")) if mp else None,
                     "dir": "dip" if re.search(r"dip|below|fall", q, re.I) else "reach", "fim": pm.get("event_end_time")}}, d.get("as_of")


def main():
    ap = argparse.ArgumentParser()
    for k in ("global", "btc", "eth", "sol"):
        ap.add_argument("--" + k)
    a = ap.parse_args()
    try:
        velho = json.load(open(CMC, encoding="utf-8"))
    except (OSError, ValueError):
        velho = {}
    try:
        hist = json.load(open(DOM, encoding="utf-8"))
    except (OSError, ValueError):
        hist = []
    novo = dict(velho)
    novo["fonte"] = "CoinMarketCap"
    g = le(a.__dict__["global"])
    if g:
        try:
            fg, dom, mercado, ref = bloco_global(g, velho, hist)
            novo.update({"fear_greed": fg, "dominancia_btc": dom, "mercado": mercado})
            if ref:
                novo["referente"] = ref
        except Exception as e:
            print(f"global: {e}", file=sys.stderr)
    deep = dict(velho.get("deep") or {})
    b = le(a.btc)
    if b:
        try:
            ativo, macro, etf_diario, as_of = bloco_btc(b)
            deep["BTC"] = {**ativo, "as_of": as_of}
            novo["macro"] = macro
            novo["etf_diario_btc"] = etf_diario
        except Exception as e:
            print(f"btc: {e}", file=sys.stderr)
    for k in ("eth", "sol"):
        e = le(getattr(a, k))
        if e:
            try:
                ativo, as_of = bloco_major(e)
                deep[k.upper()] = {**ativo, "as_of": as_of}
            except Exception as ex:
                print(f"{k}: {ex}", file=sys.stderr)
    novo["deep"] = deep
    novo["atualizado"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    json.dump(novo, open(CMC, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(hist, open(DOM, "w", encoding="utf-8"), ensure_ascii=False)
    print("ok:", ", ".join(sorted(deep)), "| macro" if "macro" in novo else "")


if __name__ == "__main__":
    main()
