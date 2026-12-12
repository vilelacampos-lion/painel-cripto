"""Coleta as apostas do Polymarket e da Kalshi sobre o BTC tocar US$ 100 mil (alta)
e US$ 40/35/30 mil (baixa) e grava data/prev.json. Roda numa GitHub Action:
as duas APIs são públicas, mas não liberam CORS para o navegador do site."""
import json, re, sys, urllib.request, urllib.parse
from datetime import datetime, timedelta, timezone

SAIDA = "data/prev.json"
ALVOS = {"alta": [100000], "baixa": [40000, 35000, 30000]}
KALSHI = "https://api.elections.kalshi.com/trade-api/v2/events"
SERIES = {"KXBTCMAX100": "alta", "KXBTCMAXY": "alta", "KXBTCMINY": "baixa"}
GAMMA = "https://gamma-api.polymarket.com/events"
agora = datetime.now(timezone.utc)

def get(url, **q):
    if q: url += "?" + urllib.parse.urlencode(q)
    req = urllib.request.Request(url, headers={"User-Agent": "painel-cripto/1.0 (+https://github.com/vilelacampos-lion/painel-cripto)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)

def num(v):
    try: return float(v)
    except (TypeError, ValueError): return None

def prob(bid, ask, ult):
    """Mesma regra das duas plataformas: meio do spread quando ele é de até 10 centavos, senão o último negócio."""
    bid, ask, ult = num(bid), num(ask), num(ult)
    if bid is not None and ask is not None and ask > 0 and ask - bid <= 0.10:
        return round((bid + ask) / 2, 4)
    return ult

def prazo(iso):
    t = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    return (t - timedelta(hours=6)).date().isoformat(), t

def alvo_ok(direcao, strike):
    for a in ALVOS[direcao]:
        if abs(strike - a) <= 1: return a
    return None

def kalshi():
    linhas = {}
    for serie, direcao in SERIES.items():
        for ev in get(KALSHI, series_ticker=serie, with_nested_markets="true", status="open", limit=50).get("events", []):
            for m in ev.get("markets", []):
                if m.get("status") not in ("active", "open"): continue
                strike = num(m.get("floor_strike") if direcao == "alta" else m.get("cap_strike"))
                a = alvo_ok(direcao, strike) if strike else None
                if not a: continue
                dia, fim = prazo(m["close_time"])
                if fim <= agora: continue
                p = prob(m.get("yes_bid_dollars"), m.get("yes_ask_dollars"), m.get("last_price_dollars"))
                if p is None: continue
                vol = num(m.get("volume_fp")) or 0
                chave = (direcao, a, dia)
                if chave in linhas and linhas[chave]["vol"] >= vol: continue
                linhas[chave] = {"fonte": "Kalshi", "id": m["ticker"], "dir": direcao, "alvo": a, "prazo": dia, "p": p,
                                 "vol": vol, "titulo": m.get("title"), "url": "https://kalshi.com/markets/" + serie.lower()}
    return list(linhas.values())

RE_ALTA = re.compile(r"\b(reach|hit)\b", re.I)
RE_BAIXA = re.compile(r"\b(dip|drop|fall)\b", re.I)
RE_VALOR = re.compile(r"\$\s?([\d][\d,\.]*)\s*([kK])?")

SLUGS = ["when-will-bitcoin-hit-100k", "what-price-will-bitcoin-hit-before-2027", "what-price-will-bitcoin-hit-before-2028",
         "what-price-will-bitcoin-hit-in-2027", "what-price-will-bitcoin-hit-in-december-2026"]

def polymarket():
    eventos, off, falhas = [], 0, []
    for slug in SLUGS:
        try: eventos += get(GAMMA, slug=slug)
        except Exception as e: falhas.append(f"{slug}: {e}")
    try:
        while off < 1500:
            lote = get(GAMMA, tag_slug="bitcoin", closed="false", active="true", limit=100, offset=off)
            if not lote: break
            eventos += lote; off += len(lote)
            if len(lote) < 100: break
    except Exception as e: falhas.append(f"tag bitcoin: {e}")
    if falhas: print("Polymarket:", "; ".join(falhas), file=sys.stderr)
    print(f"Polymarket: {len(eventos)} eventos lidos", file=sys.stderr)
    linhas = {}
    for ev in eventos:
        if not re.search(r"bitcoin", ev.get("title", ""), re.I): continue
        for m in ev.get("markets", []):
            if m.get("closed") or not m.get("active", True): continue
            q = " · ".join(x for x in (m.get("question"), m.get("groupItemTitle")) if x)
            if re.search(r"\bfirst\b|\bor\b|up or down|above|below", q, re.I): continue
            direcao = "baixa" if RE_BAIXA.search(q) else "alta" if RE_ALTA.search(q) else None
            v = RE_VALOR.search(q)
            if not direcao or not v or not m.get("endDate"): continue
            strike = float(v.group(1).replace(",", "")) * (1000 if v.group(2) else 1)
            a = alvo_ok(direcao, strike)
            if not a: continue
            dia, fim = prazo(m["endDate"])
            if fim <= agora: continue
            try: ult = json.loads(m.get("outcomePrices") or "[]")[0]
            except (ValueError, IndexError): ult = m.get("lastTradePrice")
            p = prob(m.get("bestBid"), m.get("bestAsk"), ult)
            if p is None: continue
            vol = num(m.get("volumeNum") or m.get("volume")) or 0
            chave = (direcao, a, dia)
            if chave in linhas and linhas[chave]["vol"] >= vol: continue
            linhas[chave] = {"fonte": "Polymarket", "id": str(m.get("id")), "dir": direcao, "alvo": a, "prazo": dia,
                             "p": p, "vol": vol, "titulo": m.get("question") or q, "url": "https://polymarket.com/event/" + ev.get("slug", "")}
    return list(linhas.values())

def main():
    try: velho = json.load(open(SAIDA))
    except (OSError, ValueError): velho = {"linhas": [], "hist": {}, "fontes": {}}
    linhas, fontes = [], dict(velho.get("fontes", {}))
    for nome, fn in (("Polymarket", polymarket), ("Kalshi", kalshi)):
        try:
            novas = fn()
            if not novas: raise RuntimeError("nenhum mercado encontrado")
            linhas += novas
            fontes[nome] = {"ok": True, "em": agora.isoformat(timespec="seconds")}
        except Exception as e:  # mantém a última leitura boa dessa fonte
            print(f"{nome}: {e}", file=sys.stderr)
            linhas += [l for l in velho.get("linhas", []) if l["fonte"] == nome and l["prazo"] >= agora.date().isoformat()]
            fontes[nome] = {**fontes.get(nome, {}), "ok": False, "erro": str(e)[:200]}
    linhas.sort(key=lambda l: (l["dir"] != "alta", -l["alvo"] if l["dir"] == "baixa" else l["alvo"], l["prazo"], l["fonte"]))
    hoje, hist = agora.date().isoformat(), velho.get("hist", {})
    corte = (agora.date() - timedelta(days=45)).isoformat()
    for l in linhas:
        h = [x for x in hist.get(l["id"], []) if x[0] != hoje and x[0] >= corte]
        hist[l["id"]] = h + [[hoje, l["p"]]]
    ativos = {l["id"] for l in linhas}
    hist = {k: v for k, v in hist.items() if k in ativos}
    if not linhas: sys.exit("nenhuma linha")
    json.dump({"atualizado": agora.isoformat(timespec="seconds"), "fontes": fontes, "linhas": linhas, "hist": hist},
              open(SAIDA, "w"), ensure_ascii=False, indent=1)
    print(f"{len(linhas)} linhas")

if __name__ == "__main__":
    main()
