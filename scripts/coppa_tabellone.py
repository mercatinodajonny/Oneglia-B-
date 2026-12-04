"""Coppa Italia: ESPN mette "TBD Home / TBD Away" nelle gare non ancora definite.
Il tabellone ufficiale (chi incontra chi) lo prendiamo da Wikipedia e scriviamo
"Vincente Bologna-Palermo" al posto di TBD. Se una gara non si riesce ad abbinare con certezza
resta "Da definire": mai una squadra inventata."""
import json, re, urllib.request, urllib.parse

UA = {"User-Agent": "GolazoBot/1.0 (https://mercatinodajonny.github.io/Oneglia-B-/)"}
TBD = re.compile(r"^TBD\b|^To be determined", re.I)


def wiki(titolo):
    url = "https://it.wikipedia.org/w/index.php?title=" + urllib.parse.quote(titolo) + "&action=raw"
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read().decode()


def k(s):
    s = s.lower()
    s = re.sub(r"\b(ac|as|ssc|us|fc|calcio|hellas|internazionale)\b", lambda m: "inter" if m.group(1) == "internazionale" else " ", s)
    return re.sub(r"[^a-z]", "", s)


def breve(n):
    return {"AC Milan": "Milan", "AS Roma": "Roma", "Hellas Verona": "Verona", "Internazionale": "Inter"}.get(n, n)


def lato(x, nomi):
    """{{Calcio Juventus|N}} -> nome ESPN; 'Vincente incontro 30' -> ('V', 30)"""
    v = re.search(r"Vincente incontro (\d+)", x)
    if v: return ("V", int(v.group(1)))
    t = re.search(r"\{\{Calcio ([^}|]+)", x)
    if not t: return None
    w = k(t.group(1))
    c = [n for n in nomi if w and (w == k(n) or w in k(n) or k(n) in w)]
    return c[0] if len(c) == 1 else None


def applica(camp):
    c = next((x for x in camp if x["id"] == "coppa-italia"), None)
    if not c: return
    a = c["stagione"].split("/")[0]
    try:
        txt = wiki(f"Coppa Italia {a}-{int(a) + 1}")
    except Exception as e:
        print("tabellone coppa: wikipedia non raggiungibile", e); return
    d = c["dati"]; P = d["risultati"] + d["programma"]
    nomi = sorted({m[s] for m in P for s in ("casa", "ospite") if not TBD.match(m[s])})
    sez = lambda t: (re.search(r"====\s*" + t + r"\s*====(.*?)(?:\n====|\n===[^=]|\n==[^=])", txt, re.S) or [None, ""])[1]
    ott = re.findall(r"\{\{OneLegResult\|(.*?)\|\|(.*?)\|(.*?)\|winner=(\d?)\}\}", sez("Ottavi di finale"))
    qf = re.findall(r"\{\{OneLegResult\|(.*?)\|\|(\d+)\|(.*?)\|winner=(\d?)\}\}", sez("Quarti di finale"))
    sf = re.findall(r"\{\{TwoLegResult\|(.*?)\|\|(\d+)\|(.*?)\|\|", sez("Semifinali"))
    if len(ott) != 8 or len(qf) != 4 or len(sf) != 2:
        print("tabellone coppa: formato wikipedia cambiato", len(ott), len(qf), len(sf)); return
    base = int(qf[0][1]) - 8
    etich = {}  # numero gara -> etichetta del vincente
    for i, (t1, _, t2, w) in enumerate(ott):
        s1, s2 = lato(t1, nomi), lato(t2, nomi)
        if not (isinstance(s1, str) and isinstance(s2, str)):
            print("tabellone coppa: ottavo non riconosciuto", t1, t2); return
        etich[base + i] = s1 if w == "1" else s2 if w == "2" else f"{breve(s1)}/{breve(s2)}"
    lab = lambda s: etich.get(s[1]) if isinstance(s, tuple) else s
    quarti = []
    for j, (t1, n, t2, w) in enumerate(qf):
        s1, s2 = lab(lato(t1, nomi)), lab(lato(t2, nomi))
        if not s1 or not s2:
            print("tabellone coppa: quarto non riconosciuto", t1, t2); return
        quarti.append((s1, s2))
        etich[int(n)] = s1 if w == "1" else s2 if w == "2" else f"Vinc. quarto {j + 1}"
    semi = [(lab(lato(t1, nomi)), lab(lato(t2, nomi))) for t1, _, t2 in sf]
    if any(not x or not y for x, y in semi):
        print("tabellone coppa: semifinale non riconosciuta"); return

    def metti(m, s1, s2):
        if TBD.match(m["casa"]): m["casa"] = s1
        if TBD.match(m["ospite"]): m["ospite"] = s2

    # quarti: abbinati per la squadra già nota, il quarto tutto da definire è quello che resta
    Q = [m for m in P if m.get("giornata") == 5]
    liberi = list(range(len(quarti)))
    for m in sorted(Q, key=lambda m: TBD.match(m["casa"]) is not None and TBD.match(m["ospite"]) is not None):
        cand = [i for i in liberi if (not TBD.match(m["casa"]) and quarti[i][0] == m["casa"]) or (not TBD.match(m["ospite"]) and quarti[i][1] == m["ospite"])]
        if not cand and TBD.match(m["casa"]) and TBD.match(m["ospite"]) and len(liberi) == 1: cand = liberi
        if len(cand) == 1:
            metti(m, *quarti[cand[0]]); liberi.remove(cand[0])
    # semifinali (andata e ritorno): ESPN non dice quale gara è la semifinale 1 e quale la 2, ma nello stesso
    # giorno ce n'è una per tipo; andata in casa della prima squadra del tabellone, ritorno a campi invertiti
    S = [m for m in P if m.get("giornata") == 6]
    giorni = sorted({m["data"] for m in S})
    if len(giorni) == 2:
        for gi, g in enumerate(giorni):
            L = sorted([m for m in S if m["data"] == g], key=lambda m: m.get("eid", ""))
            if len(L) != 2: break
            for si, m in enumerate(L):
                s1, s2 = semi[si]
                if gi == 1: s1, s2 = s2, s1
                if TBD.match(m["casa"]) and TBD.match(m["ospite"]): m["casa"], m["ospite"] = s1, s2
    F = [m for m in P if m.get("giornata") == 7]
    for m in F:
        metti(m, "Vinc. semifinale 1", "Vinc. semifinale 2")
    d["tabellone"] = {"quarti": quarti, "semifinali": semi}
    # date provvisorie: ESPN mette tutte le gare di un turno nello stesso giorno e ora finché la Lega non le fissa
    for g in (5, 6):
        G = [m for m in d["programma"] if m.get("giornata") == g]
        if len(G) >= 3 and len({(m["data"], m["ora"]) for m in G}) == 1:
            for m in G: m["dprov"] = True; m["ora"] = "Da definire"
    for m in P:
        for s in ("casa", "ospite"):
            if TBD.match(m[s]): m[s] = "Da definire"
    print("tabellone coppa ok", quarti)
