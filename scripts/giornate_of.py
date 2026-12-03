"""Giornate ufficiali dai calendari openfootball (gratuiti, su GitHub) per i campionati ESPN.
ESPN non indica il numero di giornata: ogni coppia casa-ospite si gioca una sola volta in stagione,
quindi abbiniamo le partite per squadre e prendiamo il "Matchday" di openfootball."""
import json, re, difflib, unicodedata, urllib.request

FILE = {"serie-a": "it.1", "laliga": "es.1", "premier-league": "en.1", "bundesliga": "de.1", "ligue-1": "fr.1"}
VUOTE = r"\b(fc|cf|ac|as|ssc|sc|ud|rcd|ca|cd|rc|sd|afc|vfb|vfl|tsg|sv|fsv|bv|ss|us|ogc|losc|rb|club|de|del|la|calcio|1)\b"


def k(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", re.sub(VUOTE, " ", s))


def abbina(E, N):
    """abbinamento uno a uno tra i nomi ESPN e quelli openfootball, dal più sicuro al meno sicuro"""
    cop = []
    for e in E:
        for n in N:
            ke, kn = k(e), k(n)
            sc = difflib.SequenceMatcher(None, ke, kn).ratio() + (0.6 if ke and (ke in kn or kn in ke) else 0)
            cop.append((sc, e, n))
    mp, usati = {}, set()
    for sc, e, n in sorted(cop, reverse=True):
        if e in mp or n in usati: continue
        mp[e] = n; usati.add(n)
    return mp


def applica(camp, stagione):
    a, b = stagione.split("/")
    cartella = f"{a}-{b[2:]}"
    for c in camp:
        f = FILE.get(c["id"])
        if not f: continue
        try:
            url = f"https://raw.githubusercontent.com/openfootball/football.json/master/{cartella}/{f}.json"
            O = json.loads(urllib.request.urlopen(url, timeout=30).read())["matches"]
        except Exception as e:
            print("openfootball", c["id"], "non disponibile", e); continue
        d = c["dati"]; P = d["risultati"] + d["programma"]
        E = sorted({m[t] for m in P for t in ("casa", "ospite")})
        N = sorted({m[t] for m in O for t in ("team1", "team2")})
        if len(E) != len(N):
            print("openfootball", c["id"], "squadre diverse", len(E), len(N)); continue
        mp = abbina(E, N)
        rnd, ft = {}, {}
        for m in O:
            r = re.search(r"(\d+)", m.get("round", ""))
            if r: rnd[(m["team1"], m["team2"])] = int(r.group(1))
            s = m.get("score")
            s = s.get("ft") if isinstance(s, dict) else s
            if s: ft[(m["team1"], m["team2"])] = tuple(s)
        # controllo: i risultati già giocati devono coincidere, altrimenti l'abbinamento è sbagliato
        ok = tot = 0
        for m in d["risultati"]:
            x = ft.get((mp[m["casa"]], mp[m["ospite"]]))
            if x is not None:
                tot += 1; ok += x == (m["gc"], m["go"])
        trovate = sum((mp[m["casa"]], mp[m["ospite"]]) in rnd for m in P)
        if tot and ok / tot < 0.95 or trovate < len(P) * 0.95:
            print("openfootball", c["id"], "scartato: risultati", ok, "/", tot, "partite", trovate, "/", len(P)); continue
        for m in P:
            g = rnd.get((mp[m["casa"]], mp[m["ospite"]]))
            if g: m["giornata"] = g
        print("openfootball", c["id"], "giornate ok", trovate, "/", len(P), "risultati uguali", ok, "/", tot)
