#!/usr/bin/env python3
"""Calcio a 5 nazionale (Serie A, A2 Élite, A2, B, Serie A femminile) dal sito ufficiale
della Divisione Calcio a 5 (divisionecalcioa5.it): giornate, risultati e classifica.
Aggiunge/aggiorna i campionati in data/campionati.json (id che iniziano con "c5n-").

Uso: python3 scripts/c5_divisione.py [--out data/campionati.json]
"""
import html, json, re, subprocess, sys, datetime, time

BASE = "https://divisionecalcioa5.it/"
COMP = [("serie-a", "Calcio a 5 Serie A", "Unico")] + \
       [(f"serie-a2-elite-girone-{g}", "Calcio a 5 Serie A2 Élite", g.upper()) for g in "ab"] + \
       [(f"serie-a2-girone-{g}", "Calcio a 5 Serie A2", g.upper()) for g in "abcd"] + \
       [(f"serie-b-girone-{g}", "Calcio a 5 Serie B", g.upper()) for g in "abcdefgh"] + \
       [("serie-a-femminile", "Calcio a 5 Serie A Femminile", "Unico")]
MESI = {m: i + 1 for i, m in enumerate("GENNAIO FEBBRAIO MARZO APRILE MAGGIO GIUGNO LUGLIO AGOSTO SETTEMBRE OTTOBRE NOVEMBRE DICEMBRE".split())}


def get(url):
    for _ in range(3):
        r = subprocess.run(["curl", "-sL", "-m", "40", url], capture_output=True)
        if r.returncode == 0 and len(r.stdout) > 5000:
            return r.stdout.decode("utf-8", "replace")
        time.sleep(2)
    return ""


def testo(x):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", x))).strip()


def stagione_anni(oggi):
    a = oggi.year if oggi.month >= 7 else oggi.year - 1
    return a, a + 1


def leggi_giornata(s, anni):
    """Partite della giornata mostrata nella pagina, in ordine, con data dalle intestazioni."""
    out = []
    i = s.find('class="rowg"')
    if i < 0:
        return out
    blocco = s[max(0, i - 4000):]
    fine = blocco.find("Legenda stati partita")
    if fine > 0:
        blocco = blocco[:fine]
    # intestazioni data (es. "SAB. 28 NOVEMBRE") e righe partita, nell'ordine in cui compaiono
    tok = re.finditer(r'(?P<d>\b(?:LUN|MAR|MER|GIO|VEN|SAB|DOM)\.?\s+(?P<g>\d{1,2})\s+(?P<m>[A-Z]+)\b)|(?P<r>class="rowg")', testo_con_marcatori(blocco))
    righe = re.split(r'class="rowg"', blocco)[1:]
    data = None
    ri = 0
    for t in tok:
        if t.group("d"):
            m = MESI.get(t.group("m"))
            if m:
                y = anni[0] if m >= 7 else anni[1]
                data = f"{y}-{m:02d}-{int(t.group('g')):02d}"
        elif ri < len(righe):
            r = righe[ri]; ri += 1
            ora = re.search(r'class="time"[^>]*>\s*(\d{1,2}:\d{2})', r)
            sq = [testo(x) for x in re.findall(r'class="name[^"]*"[^>]*>(.*?)</(?:a|span)>', r, re.S)]
            sc = re.search(r'class="score[^"]*?(bg-[a-z]+)[^"]*"[^>]*>(.*?)</span>', r, re.S)
            if len(sq) < 2:
                continue
            m = {"casa": sq[0], "ospite": sq[1], "data": data}
            if ora:
                m["ora"] = ora.group(1)
            stato = sc.group(1) if sc else ""
            punti = re.search(r"(\d+)\s*-\s*(\d+)", testo(sc.group(2))) if sc else None
            if re.search(r"rinviat", r, re.I) or stato == "bg-warning":
                m["rinviata"] = True
            elif stato == "bg-success" and punti:  # terminata
                m["gc"], m["go"] = int(punti.group(1)), int(punti.group(2))
            out.append(m)
    return out


def testo_con_marcatori(b):
    b = re.sub(r'class="rowg"', ' class="rowg" ', b)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<(?![^>]*class=\"rowg\")[^>]+>", " ", b)))


def leggi_classifica(s):
    i = s.find("Classifica ")
    j = s.find("Classifica Marcatori")
    if i < 0:
        return []
    t = s[i:j if j > i else i + 60000]
    righe = []
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", t, re.S):
        c = [testo(x) for x in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S)]
        c = [x for x in c if x != ""]
        mm = re.match(r"^(\d+)\s+(.+)$", c[0]) if c else None
        if mm and len(c) >= 9:
            pos, nome, nums = int(mm.group(1)), mm.group(2), c[1:]
            try:
                pt, g, v, n, p, gf, gs, dr = [int(x) for x in nums[:8]]
            except ValueError:
                continue
            righe.append({"pos": pos, "squadra": nome, "pt": pt, "g": g, "v": v, "n": n, "p": p, "gf": gf, "gs": gs, "dr": dr})
    return righe


def leggi_comp(slug, cat, gir, anni):
    s = get(BASE + slug + "/")
    if not s:
        print("  ! non raggiungibile", slug); return None
    nmd = max([int(x) for x in re.findall(r"\?md=(\d+)", s)] or [0])
    cl = leggi_classifica(s)
    oggi = datetime.date.today().isoformat()
    ris, prog = [], []
    for md in range(1, nmd + 1):
        p = s if f"Giornata {md} —" in testo(s[:400000]) else get(BASE + slug + f"/?md={md}")
        for m in leggi_giornata(p, anni):
            m["giornata"] = md
            if gir != "Unico":
                m["girone"] = gir
            (ris if "gc" in m else prog).append(m)
        time.sleep(.4)
    prog = [m for m in prog if not m.get("data") or m["data"] >= oggi or m.get("rinviata")]
    print(f"  {cat} {gir}: {nmd} giornate, {len(ris)} risultati, {len(prog)} da giocare, {len(cl)} in classifica")
    if not (ris or prog or cl):
        return None
    return {"id": "c5n-" + slug, "delegazione": "Divisione Calcio a 5", "categoria": cat, "girone": gir,
            "stagione": f"{anni[0]}/{anni[1]}", "aggiornato": oggi,
            "dati": {"classifica": {"righe": cl}, "risultati": ris, "programma": prog,
                     "fonte": "Divisione Calcio a 5 – divisionecalcioa5.it"}}


def main():
    out = "data/campionati.json"
    if "--out" in sys.argv:
        out = sys.argv[sys.argv.index("--out") + 1]
    anni = stagione_anni(datetime.date.today())
    nuovi = [c for c in (leggi_comp(*x, anni) for x in COMP) if c]
    if not nuovi:
        print("nessun dato: lascio il file com'è"); return
    D = json.load(open(out))
    ids = {c["id"] for c in nuovi}
    D["campionati"] = [c for c in D["campionati"] if c["id"] not in ids] + nuovi
    sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
    from pulizia_dati import pulisci_tutto  # nomi unificati, doppioni, giornate (vedi scripts/pulizia_dati.py)
    pulisci_tutto(D)
    json.dump(D, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
    print("salvati", len(nuovi), "campionati di calcio a 5 in", out)


if __name__ == "__main__":
    main()
