#!/usr/bin/env python3
"""Pulizia dei campionati pubblici (data/campionati.json), senza rete e senza inventare dati.

Cosa fa, in quest'ordine:
  1. nomi: toglie i segni di lettura ("* Squadra" = anticipo), scrive sempre "Sq. B" allo stesso modo;
  2. campionati doppi: stessa delegazione, stesso girone e stessa categoria scritta in modi diversi
     (es. "Giovanissimi U14 Fascia 'B' Savona" e "... Fascia 'B' Sv") diventano uno solo; si tiene la
     versione con più dati e si aggiungono le partite che mancano;
  3. nomi delle squadre unificati con le regole di data/alias_squadre.json (solo dentro lo stesso campionato);
  4. partite doppie (stessa partita scritta due volte): resta quella con più dati;
  5. squadra due volte nella stessa giornata: la giornata giusta si prende dal calendario ufficiale
     (data/calendari.json) o dalla data della gara; se non si può sapere, la gara resta con il suo
     risultato ma senza numero di giornata (l'app la mostra in "Altre gare");
  6. le classifiche calcolate (dove la LND non la pubblica) si rifanno con i nomi unificati.
La struttura letta dall'app non cambia: c.id, c.categoria, c.girone, c.dati.classifica.righe,
c.dati.risultati, c.dati.programma.

Uso offline:  python3 scripts/pulizia_dati.py data/campionati.json [--calendari data/calendari.json] [--dry]
Dagli script: from pulizia_dati import pulisci_tutto
"""
import collections, datetime, difflib, json, os, re, sys, unicodedata

QUI = os.path.dirname(os.path.abspath(__file__))
ALIAS_FILE = os.path.join(QUI, "..", "data", "alias_squadre.json")
CALENDARI_FILE = os.path.join(QUI, "..", "data", "calendari.json")
COPPA = re.compile(r"coppa|torneo|fase finale|play|champions|europa|conference|supercoppa", re.I)

_REGOLE = None


def regole():
    global _REGOLE
    if _REGOLE is None:
        try:
            _REGOLE = json.load(open(ALIAS_FILE, encoding="utf-8"))
        except FileNotFoundError:
            _REGOLE = {}
        _REGOLE.setdefault("forme_societarie", [])
        _REGOLE.setdefault("forme_troncate", [])
        _REGOLE.setdefault("ignora_anni", True)
        _REGOLE.setdefault("lunghezza_troncata", 24)
        _REGOLE.setdefault("alias", {})
        _REGOLE.setdefault("non_unire", [])
        _REGOLE["_forme"] = set(_REGOLE["forme_societarie"])
        _REGOLE["_non_unire"] = {frozenset((pulisci_nome(a), pulisci_nome(b))) for a, b in _REGOLE["non_unire"]}
    return _REGOLE


# ---------------------------------------------------------------- nomi delle squadre

def pulisci_nome(s):
    """Correzioni solo di scrittura (il nome resta quello)."""
    if not s:
        return s
    s = s.replace("’", "'").replace("‘", "'").replace("`", "'")
    s = re.sub(r"^\s*\*\s*", "", s)                                  # "* Squadra" = gara anticipata nel comunicato
    s = re.sub(r"(?i)\s*\bsq\.\s?b\.?\s*$", " Sq. B", s)              # "Sq.b", "Sq. B"
    s = re.sub(r"(?i)(?<=[a-z0-9.])sq\.\s?b\.?\s*$", " Sq. B", s)     # attaccato: "1992sq.b", "F.csq.b"
    return re.sub(r"\s+", " ", s).strip()


def _ascii(s):
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()


def chiave(nome):
    """Chiave di confronto: due nomi con la stessa chiave sono la stessa squadra scritta in modo diverso."""
    R = regole()
    pul = pulisci_nome(nome or "")
    s = _ascii(pul)
    s = re.sub(r"['`]", "", s)                                        # apostrofi: Sant'Ampelio = Sant Ampelio
    s = re.sub(r"\b[a-z](?:\.[a-z])+\b\.?", lambda m: m.group(0).replace(".", "") + " ", s)  # sigle: A.S.D. = ASD
    s = re.sub(r"[.,;:()\[\]/\\\-–\"“”&+]", " ", s)
    s = re.sub(r"(?<=[a-z])(?=\d)|(?<=\d)(?=[a-z])", " ", s)          # "1919srl" -> "1919 srl"
    s = re.sub(r"\b(a\s?r\s?l|ar\s?l)\b", " ", s)                     # "a r.l.", "ar.l."
    tok = s.split()
    # "ssd a rl", "a r.l."
    tok = [t for i, t in enumerate(tok) if not (t == "a" and i + 1 < len(tok) and tok[i + 1] in ("rl", "r", "arl"))]
    sq_b = len(tok) >= 2 and tok[-2:] == ["sq", "b"]
    if sq_b:
        tok = tok[:-2]
    # nomi tagliati dal comunicato ("Savona Fbc 1907 Associazi")
    if len(pul) >= R["lunghezza_troncata"] and len(tok) > 1:
        ult = tok[-1]
        if len(ult) >= 3 and any(f.startswith(ult) and f != ult for f in R["forme_troncate"]):
            tok = tok[:-1]
        elif ult == "a" and len(tok) > 2 and tok[-2] in R["_forme"]:  # "SSD A" tagliato da "SSD A R.L."
            tok = tok[:-1]
    tok = [t for t in tok if t not in R["_forme"]]
    if R["ignora_anni"]:
        tok = [t for t in tok if not (re.fullmatch(r"\d{4}", t) and 1850 <= int(t) <= 2035)]
    k = "".join(tok) or re.sub(r"\W", "", s)
    return k + ("|sqb" if sq_b else "")


def troncato(nome):
    return len(pulisci_nome(nome or "")) >= regole()["lunghezza_troncata"]


# ---------------------------------------------------------------- utilità sui campionati

def _partite(c):
    d = c.get("dati") or {}
    return [("risultati", m) for m in d.get("risultati") or []] + [("programma", m) for m in d.get("programma") or []]


def _righe(c):
    return ((c.get("dati") or {}).get("classifica") or {}).get("righe") or []


def nomi_campionato(c):
    n = collections.Counter()
    for r in _righe(c):
        n[r.get("squadra") or ""] += 1
    for _, m in _partite(c):
        n[m.get("casa") or ""] += 1
        n[m.get("ospite") or ""] += 1
    n.pop("", None)
    return n


def squadre(c):
    return {chiave(n) for n in nomi_campionato(c)}


def chiave_categoria(cat):
    s = _ascii(cat or "")
    s = re.sub(r"\b20\d\d\s*/\s*20\d\d\b", " ", s)
    s = s.replace("prov.li", " ").replace("'b'", " b ")
    s = re.sub(r"\bunder\s*(\d\d)\b", r"u\1", s)
    s = re.sub(r"\bu\s+(\d\d)\b", r"u\1", s)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    tok = s.split()
    via = {"torneo", "provinciali", "provinciale", "prov", "provli", "savona", "sv", "chiavari", "sp", "genova", "ge",
           "imperia", "im", "spezia"}
    out = []
    for i, t in enumerate(tok):
        if t in via:
            continue
        if t == "fascia":
            continue
        if t == "b" and i > 0 and tok[i - 1] == "fascia":
            continue
        if t == "la" and i + 1 < len(tok) and tok[i + 1] == "spezia":
            continue
        out.append(t)
    if any(re.fullmatch(r"u\d\d", t) for t in out):
        out = [t for t in out if t not in ("giovanissimi", "allievi", "juniores")]
    return " ".join(out)


def chiave_campionato(c):
    return (c.get("delegazione") or "", (c.get("girone") or "").upper(), chiave_categoria(c.get("categoria")))


def _punteggio(c):
    d = c.get("dati") or {}
    cl = d.get("classifica") or {}
    pubblicata = bool(cl.get("righe")) and not cl.get("calcolata")
    return len(d.get("risultati") or []) + len(d.get("programma") or []) + (30 if pubblicata else 0) + len(cl.get("righe") or [])


def _campi(m):
    return sum(1 for v in m.values() if v not in (None, ""))


def _giorno(s):
    try:
        return datetime.date.fromisoformat((s or "")[:10])
    except ValueError:
        return None


# ---------------------------------------------------------------- 2. campionati doppi

def dedup_campionati(lista, con_calendario=()):
    """Unisce i campionati doppi. Ritorna (lista, unioni) con unioni = [(id_tenuto, [id_tolti])]."""
    con_calendario = set(con_calendario)
    gruppi = collections.OrderedDict()
    for c in lista:
        if not c.get("id", "").startswith(("c5n-", "sd-")):
            gruppi.setdefault(chiave_campionato(c), []).append(c)
        else:
            gruppi.setdefault(("id", c.get("id")), []).append(c)
    out, unioni = [], []
    for k, G in gruppi.items():
        if len(G) == 1:
            out.append(G[0]); continue
        G = sorted(G, key=_punteggio, reverse=True)
        base = G[0]
        sq_base = squadre(base)
        uniti, separati = [base], []
        for c in G[1:]:
            sq = squadre(c)
            comuni = len(sq & sq_base) / max(1, min(len(sq), len(sq_base)))
            (uniti if (comuni >= 0.5 or not sq or c.get("id") == base.get("id")) else separati).append(c)
        if len(uniti) > 1:
            base = _unisci(uniti, con_calendario)
            unioni.append((base["id"], [c["id"] for c in uniti if c["id"] != base["id"]]))
        out.append(base)
        out.extend(separati)
    return out, unioni


def _unisci(G, con_calendario):
    """G[0] ha più dati. Tiene i suoi dati e aggiunge le partite che negli altri ci sono e qui no."""
    base = json.loads(json.dumps(G[0]))
    ids = [c["id"] for c in G]
    cal = next((i for i in ids if i in con_calendario), None)
    if cal and cal != base["id"]:
        base["id"] = cal  # l'app collega il calendario ufficiale per id
    d = base.setdefault("dati", {})
    for lista in ("risultati", "programma"):
        visti = {(chiave(m.get("casa")), chiave(m.get("ospite"))) for m in d.get(lista) or []}
        for c in G[1:]:
            for m in (c.get("dati") or {}).get(lista) or []:
                k = (chiave(m.get("casa")), chiave(m.get("ospite")))
                if k not in visti:
                    d.setdefault(lista, []).append(dict(m)); visti.add(k)
    # classifica: quella pubblicata più recente; se nessuna è pubblicata si ricalcola dopo
    pubbl = [(c.get("dati") or {}).get("classifica") for c in G]
    pubbl = [x for x in pubbl if x and x.get("righe") and not x.get("calcolata")]
    if pubbl:
        d["classifica"] = max(pubbl, key=lambda x: (x.get("aggiornata") or "", len(x["righe"])))
    elif d.get("classifica"):
        d["classifica"]["calcolata"] = True
    base["aggiornato"] = max((c.get("aggiornato") or "" for c in G), default=None) or base.get("aggiornato")
    return base


# ---------------------------------------------------------------- 3. nomi unificati

def unifica_nomi(c):
    """Rinomina le varianti dello stesso nome dentro il campionato. Ritorna (mappa, dubbi)."""
    R = regole()
    d = c.get("dati") or {}
    cont = nomi_campionato(c)
    cl_pubbl = not (d.get("classifica") or {}).get("calcolata")
    in_cl = {r.get("squadra") for r in _righe(c)} if cl_pubbl else set()
    alias = {pulisci_nome(a): b for a, b in R["alias"].items()}
    mappa = {}
    for n in cont:
        p = pulisci_nome(n)
        if p in alias:
            mappa[n] = alias[p]
        elif p != n:
            mappa[n] = p
    nomi = {}
    for n, q in cont.items():
        nn = mappa.get(n, n)
        nomi[nn] = nomi.get(nn, 0) + q
    # coppie che sono sicuramente squadre diverse: si affrontano o giocano nella stessa giornata
    contro, stessa_g = set(), set()
    avv = collections.defaultdict(lambda: collections.defaultdict(set))  # (lista, giornata) -> nome -> avversari
    for lista, m in _partite(c):
        a, b = mappa.get(m.get("casa"), m.get("casa")), mappa.get(m.get("ospite"), m.get("ospite"))
        contro.add(frozenset((a, b)))
        if m.get("giornata") is not None and a and b:
            avv[(lista, m["giornata"])][a].add(chiave(b))
            avv[(lista, m["giornata"])][b].add(chiave(a))
    for G in avv.values():
        per_k = collections.defaultdict(list)
        for x in G:
            per_k[chiave(x)].append(x)
        for v in per_k.values():
            for i in range(len(v)):
                for j in range(i + 1, len(v)):
                    if not (G[v[i]] & G[v[j]]):  # stessa giornata, avversari diversi: due squadre
                        stessa_g.add(frozenset((v[i], v[j])))

    def diverse(a, b):
        f = frozenset((a, b))
        return f in contro or f in stessa_g or f in R["_non_unire"] or (a in in_cl and b in in_cl)

    dubbi = []
    gruppi = collections.defaultdict(list)
    for n in nomi:
        gruppi[chiave(n)].append(n)
    # nomi tagliati a fine colonna: "San Michele Calcio Albeng" -> "San Michele Calcio Albenga"
    chiavi = list(gruppi)
    for k in chiavi:
        if k not in gruppi or "|" in k:
            continue
        if not all(troncato(n) for n in gruppi[k]) or len(k) < 10:
            continue
        piu_lunghe = [k2 for k2 in gruppi if k2 != k and "|" not in k2 and k2.startswith(k)]
        if len(piu_lunghe) == 1:
            k2 = piu_lunghe[0]
            if any(diverse(a, b) for a in gruppi[k] for b in gruppi[k2]):
                dubbi.append(sorted(gruppi[k] + gruppi[k2])); continue
            gruppi[k2] += gruppi.pop(k)
    for k, varianti in gruppi.items():
        if len(varianti) < 2:
            continue
        if any(diverse(a, b) for i, a in enumerate(varianti) for b in varianti[i + 1:]):
            dubbi.append(sorted(varianti)); continue
        # nome da tenere: quello della classifica pubblicata, poi il più usato, poi il più lungo non tagliato
        nome = max(varianti, key=lambda n: (n in in_cl, nomi[n], not troncato(n), len(n), n))
        for v in varianti:
            if v != nome:
                for orig, cur in list(mappa.items()):
                    if cur == v:
                        mappa[orig] = nome
                for orig in cont:
                    if orig == v:
                        mappa[orig] = nome
    mappa = {a: b for a, b in mappa.items() if a != b}
    if mappa:
        for r in _righe(c):
            r["squadra"] = mappa.get(r.get("squadra"), r.get("squadra"))
        for _, m in _partite(c):
            m["casa"] = mappa.get(m.get("casa"), m.get("casa"))
            m["ospite"] = mappa.get(m.get("ospite"), m.get("ospite"))
    return mappa, dubbi


def coppie_dubbie(c):
    """Nomi diversi ma molto simili rimasti separati (da controllare a mano)."""
    d = c.get("dati") or {}
    cl_pubbl = not (d.get("classifica") or {}).get("calcolata")
    in_cl = {r.get("squadra") for r in _righe(c)} if cl_pubbl else set()
    contro = {frozenset((m.get("casa"), m.get("ospite"))) for _, m in _partite(c)}
    nomi = sorted(nomi_campionato(c))
    out = []
    for i, a in enumerate(nomi):
        ka = chiave(a)
        for b in nomi[i + 1:]:
            kb = chiave(b)
            if ka.split("|")[0] == kb.split("|")[0]:
                continue  # prima squadra e Sq. B: squadre diverse
            if frozenset((a, b)) in contro or (a in in_cl and b in in_cl):
                continue
            ka0, kb0 = ka.split("|")[0], kb.split("|")[0]
            corto, lungo = sorted((ka0, kb0), key=len)
            simili = (len(corto) >= 5 and corto in lungo) or difflib.SequenceMatcher(None, ka0, kb0).ratio() >= 0.85
            if simili and ("|" in ka) == ("|" in kb):
                out.append((a, b))
    return out


# ---------------------------------------------------------------- 4-5. partite doppie e giornate

def dedup_partite(c):
    """Stessa partita due volte: resta quella con più dati. Ritorna il numero di partite tolte."""
    d = c.get("dati") or {}
    coppa = bool(COPPA.search(c.get("categoria") or ""))
    tolte = 0
    for lista in ("risultati", "programma"):
        P = d.get(lista) or []
        tenute = collections.OrderedDict()
        for m in P:
            k = (chiave(m.get("casa")), chiave(m.get("ospite")))
            if coppa:
                k += (m.get("giornata"), m.get("data"))
            if k in tenute:
                tolte += 1
                if _campi(m) > _campi(tenute[k]) or (_campi(m) == _campi(tenute[k]) and (m.get("data") or "") > (tenute[k].get("data") or "")):
                    tenute[k] = m
            else:
                tenute[k] = m
        if P:
            d[lista] = list(tenute.values())
    # in programma non devono restare partite che hanno già un risultato
    if d.get("risultati") and d.get("programma") and not coppa:
        giocate = {(chiave(m.get("casa")), chiave(m.get("ospite"))) for m in d["risultati"]}
        prima = len(d["programma"])
        d["programma"] = [p for p in d["programma"] if (chiave(p.get("casa")), chiave(p.get("ospite"))) not in giocate]
        tolte += prima - len(d["programma"])
    return tolte


def doppie_in_giornata(c, lista="risultati"):
    """[(giornata, squadra, [partite])] per ogni squadra che gioca più di una volta nella stessa giornata."""
    coppa = bool(COPPA.search(c.get("categoria") or ""))
    per = collections.defaultdict(list)
    for m in (c.get("dati") or {}).get(lista) or []:
        g = m.get("giornata")
        if g is None:
            continue
        for s in (m.get("casa"), m.get("ospite")):
            if s:
                per[(g, chiave(s))].append(m)
    out = []
    for (g, k), M in per.items():
        if len(M) < 2:
            continue
        if coppa and len(M) == 2 and {chiave(M[0]["casa"]), chiave(M[0]["ospite"])} == {chiave(M[1]["casa"]), chiave(M[1]["ospite"])}:
            continue  # andata e ritorno dello stesso turno di coppa
        nome = M[0]["casa"] if chiave(M[0]["casa"]) == k else M[0]["ospite"]
        out.append((g, nome, M))
    return out


def _giornata_da_calendario(m, cal):
    """Numero di giornata della partita nel calendario ufficiale (andata n, ritorno n+100), se unico."""
    if not cal:
        return None
    kc, ko = chiave(m.get("casa")), chiave(m.get("ospite"))
    trov = []
    for g in cal:
        for p in g.get("p") or []:
            if len(p) < 2:
                continue
            a, b = chiave(p[0]), chiave(p[1])
            if (a, b) == (kc, ko):
                trov.append(g["n"])
            elif (a, b) == (ko, kc) and g.get("r"):
                trov.append(g["n"] + 100)
    return trov[0] if len(trov) == 1 else None


def sistema_giornate(c, cal=None):
    """Squadra due volte nella stessa giornata. Ritorna (spostate, senza_giornata)."""
    spostate = senza = 0
    for lista in ("risultati", "programma"):
        for _ in range(5):
            doppie = doppie_in_giornata(c, lista)
            if not doppie:
                break
            P = (c.get("dati") or {}).get(lista) or []
            occupate = collections.defaultdict(set)
            date = collections.defaultdict(list)
            for m in P:
                if m.get("giornata") is not None:
                    occupate[m["giornata"]].update((chiave(m.get("casa")), chiave(m.get("ospite"))))
                    if _giorno(m.get("data")):
                        date[m["giornata"]].append(_giorno(m["data"]))
            moda = {g: collections.Counter(v).most_common(1)[0][0] for g, v in date.items() if v}
            cambiato = False
            for g, _, M in doppie:
                for m in M:
                    if m.get("giornata") != g:
                        continue  # già sistemata in questo giro
                    kc, ko = chiave(m.get("casa")), chiave(m.get("ospite"))
                    nuova = _giornata_da_calendario(m, cal)
                    if nuova is None:
                        gm = _giorno(m.get("data"))
                        if gm and g in moda and abs((gm - moda[g]).days) > 3:
                            cand = [g2 for g2, dd in moda.items() if g2 != g and abs((gm - dd).days) <= 3]
                            if len(cand) == 1:
                                nuova = cand[0]
                    if nuova is not None and nuova != g and kc not in occupate[nuova] and ko not in occupate[nuova]:
                        m["giornata"] = nuova
                        occupate[nuova].update((kc, ko))
                        spostate += 1; cambiato = True
                        break
            if not cambiato:
                break
        # quello che resta non si può sapere: la gara resta, senza numero di giornata
        for g, _, M in doppie_in_giornata(c, lista):
            for m in M:
                if m.get("giornata") == g:
                    m["giornata"] = None
                    senza += 1
    return spostate, senza


# ---------------------------------------------------------------- 6. classifica calcolata

def classifica_calcolata(ris):
    tab = {}
    for r in ris:
        if r.get("gc") is None or r.get("go") is None:
            continue
        for sq, f, s_ in ((r["casa"], r["gc"], r["go"]), (r["ospite"], r["go"], r["gc"])):
            t = tab.setdefault(chiave(sq), {"squadra": sq, "pt": 0, "g": 0, "v": 0, "n": 0, "p": 0, "gf": 0, "gs": 0})
            t["g"] += 1; t["gf"] += f; t["gs"] += s_
            if f > s_: t["v"] += 1; t["pt"] += 3
            elif f == s_: t["n"] += 1; t["pt"] += 1
            else: t["p"] += 1
    righe = sorted(tab.values(), key=lambda t: (-t["pt"], -(t["gf"] - t["gs"]), -t["gf"], t["squadra"]))
    for i, t in enumerate(righe, 1):
        t.update(pos=i, dr=t["gf"] - t["gs"], pen=0)
    return righe


def ricalcola(c):
    d = c.get("dati") or {}
    cl = d.get("classifica")
    ris = d.get("risultati") or []
    da_fare = (cl and cl.get("calcolata")) or (not (cl and cl.get("righe")) and len(ris) >= 4 and not COPPA.search(c.get("categoria") or "")
                                              and not c.get("id", "").startswith(("c5n-", "sd-")))
    if da_fare:
        d["classifica"] = {**(cl or {}), "righe": classifica_calcolata(ris), "calcolata": True}
        d["classifica"].setdefault("aggiornata", c.get("aggiornato"))
        return True
    return False


# ---------------------------------------------------------------- tutto insieme

def carica_calendari(path=CALENDARI_FILE):
    try:
        return json.load(open(path, encoding="utf-8")).get("calendari") or {}
    except (FileNotFoundError, ValueError):
        return {}


def pulisci_tutto(D, calendari=None, log=print):
    """D = {"campionati": [...]} (modificato sul posto). Ritorna un piccolo resoconto."""
    if calendari is None:
        calendari = carica_calendari()
    C = D.get("campionati") or []
    vuote = 0
    for c in C:
        d = c.get("dati") or {}
        for lista in ("risultati", "programma"):
            if d.get(lista):
                prima = len(d[lista])
                d[lista] = [m for m in d[lista] if (m.get("casa") or "").strip() and (m.get("ospite") or "").strip()]
                vuote += prima - len(d[lista])
        for r in _righe(c):
            r["squadra"] = pulisci_nome(r.get("squadra"))
        for _, m in _partite(c):
            m["casa"], m["ospite"] = pulisci_nome(m.get("casa")), pulisci_nome(m.get("ospite"))
    C, unioni = dedup_campionati(C, calendari.keys())
    res = {"partite_senza_squadra_tolte": vuote, "campionati_uniti": unioni, "nomi_unificati": 0, "partite_doppie_tolte": 0, "giornate_spostate": 0,
           "gare_senza_giornata": 0, "classifiche_ricalcolate": 0, "dubbi": {}}
    for c in C:
        mappa, dubbi = unifica_nomi(c)
        res["nomi_unificati"] += len(mappa)
        if dubbi:
            res["dubbi"][c["id"]] = dubbi
        res["partite_doppie_tolte"] += dedup_partite(c)
        sp, sz = sistema_giornate(c, (calendari.get(c["id"]) or {}).get("giornate"))
        res["giornate_spostate"] += sp; res["gare_senza_giornata"] += sz
        for lista in ("risultati", "programma"):
            if (c.get("dati") or {}).get(lista):
                c["dati"][lista].sort(key=lambda m: (m.get("giornata") is None, m.get("giornata") or 0, m.get("data") or "", m.get("casa") or ""))
        res["classifiche_ricalcolate"] += ricalcola(c)
    D["campionati"] = C
    if log:
        log(f"Pulizia: {vuote} partite senza nome di squadra tolte, {len(unioni)} campionati doppi uniti, {res['nomi_unificati']} nomi unificati, "
            f"{res['partite_doppie_tolte']} partite doppie tolte, {res['giornate_spostate']} giornate corrette, "
            f"{res['gare_senza_giornata']} gare senza giornata certa, {res['classifiche_ricalcolate']} classifiche ricalcolate")
        for keep, tolti in unioni:
            log(f"  unito: {keep} <- {', '.join(tolti)}")
    return res


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    path = args[0] if args else os.path.join(QUI, "..", "data", "campionati.json")
    cal = sys.argv[sys.argv.index("--calendari") + 1] if "--calendari" in sys.argv else CALENDARI_FILE
    if "--calendari" in sys.argv and cal in args:
        args.remove(cal)
    D = json.load(open(path, encoding="utf-8"))
    pulisci_tutto(D, carica_calendari(cal))
    if "--dry" in sys.argv:
        print("[dry] non salvo"); return
    json.dump(D, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("Salvato", path)


if __name__ == "__main__":
    main()
