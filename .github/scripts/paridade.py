"""Compara as seções do site (index.html) com as do painel privado (files/index.html do artefato, salvo pela
tarefa diária com db_get as_file). Imprime o que existe em um e falta no outro. "plano" (Plano de Aportes)
fica só no painel, de propósito. Uso: python .github/scripts/paridade.py <arquivo do painel>"""
import json, re, sys

SO_PAINEL = {"plano"}


def secoes(html):
    return [m for m in re.findall(r'<section\b[^>]*\bid="([^"]+)"', html)]


def html_painel(caminho):
    txt = open(caminho, encoding="utf-8").read()
    try:  # JSON inteiro (ex.: documento salvo com out_dir, em várias linhas)
        obj = json.loads(txt)
        d = obj.get("data", obj) if isinstance(obj, dict) else None
        if isinstance(d, dict) and isinstance(d.get("text"), str):
            return d["text"]
    except ValueError:
        pass
    for linha in txt.splitlines():
        i = linha.find("{")
        if i < 0:
            continue
        try:
            obj = json.loads(linha[i:])
        except ValueError:
            continue
        d = obj.get("data", obj)
        if isinstance(d, dict) and isinstance(d.get("text"), str):
            return d["text"]
    return txt


site = secoes(open("index.html", encoding="utf-8").read())
painel = secoes(html_painel(sys.argv[1]))
so_site = [s for s in site if s not in painel]
so_painel = [s for s in painel if s not in site and s not in SO_PAINEL]
if so_site or so_painel:
    print("DIVERGENTE")
    if so_site:
        print("Só no site:", ", ".join(so_site))
    if so_painel:
        print("Só no painel:", ", ".join(so_painel))
else:
    print("OK: as mesmas seções nos dois (Plano de Aportes só no painel)")
