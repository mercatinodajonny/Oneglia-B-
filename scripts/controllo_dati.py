#!/usr/bin/env python3
"""Controllo dei dati pubblici dell'app (data/campionati.json, data/nazionali.json).

Stampa un resoconto dei problemi con numeri ed esempi. Esce con codice 1 SOLO per i problemi
bloccanti, che non devono essere pubblicati:
  - JSON non valido (o senza l'elenco "campionati");
  - campionati duplicati (stesso id, o stessa delegazione + girone + categoria scritta in modi diversi);
  - squadra che gioca due volte nella stessa giornata (stesso elenco: risultati o programma).
Tutto il resto (nomi scritti in modi diversi, gironi senza calendario, classifiche vuote o che non
tornano con i risultati...) è solo segnalato.

Uso: python3 scripts/controllo_dati.py [data/campionati.json ...] [--calendari data/calendari.json] [--esempi 5]
"""
import collections, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pulizia_dati as P

ESEMPI = int(sys.argv[sys.argv.index("--esempi") + 1]) if "--esempi" in sys.argv else 5
CAMPI_RIGA = ("pos", "squadra", "pt", "g", "v", "n", "p", "dr")
CAMPI_PARTITA = ("casa", "ospite")


def esempi(lista, n=None):
    n = ESEMPI if n is None else n
    return lista[:n] + ([f"... e altri {len(lista) - n}"] if len(lista) > n else [])


def stampa(titolo, numero, righe=(), bloccante=False):
    segno = "BLOCCANTE" if bloccante and numero else ("ok" if not numero else "da vedere")
    print(f"\n[{segno}] {titolo}: {numero}")
    for r in righe:
        print("    - " + str(r))


def controlla(path, calendari):
    print("=" * 72)
    print("File:", path)
    bloccanti = 0
    try:
        D = json.load(open(path, encoding="utf-8"))
        C = D["campionati"]
        assert isinstance(C, list)
    except (ValueError, KeyError, AssertionError, TypeError) as e:
        stampa("JSON non valido", 1, [repr(e)[:200]], True)
        return 1
    except FileNotFoundError:
        stampa("File mancante", 1, [path], True)
        return 1
    print(f"Campionati: {len(C)} · aggiornato: {D.get('aggiornato')}")
    nazionali = os.path.basename(path).startswith("nazionali")

    # --- struttura letta dall'app
    strutt = []
    for i, c in enumerate(C):
        if not isinstance(c, dict) or not c.get("id") or not isinstance(c.get("dati"), dict):
            strutt.append(f"campionato n.{i}: manca id o dati"); continue
        d = c["dati"]
        for r in (d.get("classifica") or {}).get("righe") or []:
            manca = [k for k in CAMPI_RIGA if k not in r]
            if manca:
                strutt.append(f"{c['id']}: riga di classifica senza {manca}"); break
        for lista in ("risultati", "programma"):
            if not isinstance(d.get(lista) or [], list):
                strutt.append(f"{c['id']}: {lista} non è un elenco"); continue
            for m in d.get(lista) or []:
                if any(not m.get(k) for k in CAMPI_PARTITA):
                    strutt.append(f"{c['id']}: partita senza casa/ospite in {lista}"); break
    gravi = [x for x in strutt if "manca id o dati" in x]
    stampa("JSON non valido: campionati senza id o dati", len(gravi), esempi(gravi), True)
    bloccanti += len(gravi)
    lievi = [x for x in strutt if x not in gravi]
    stampa("Righe incomplete (classifica senza campi, partita senza squadra)", len(lievi), esempi(lievi))
    C = [c for c in C if isinstance(c, dict) and c.get("id") and isinstance(c.get("dati"), dict)]

    # --- campionati duplicati
    ids = collections.Counter(c["id"] for c in C)
    dup = [f"id ripetuto: {k} ({v} volte)" for k, v in ids.items() if v > 1]
    if not nazionali:
        per_k = collections.defaultdict(list)
        for c in C:
            if not c["id"].startswith(("c5n-", "sd-")):
                per_k[P.chiave_campionato(c)].append(c["id"])
        dup += [f"{k[0]} · girone {k[1]} · «{k[2]}»: {', '.join(v)}" for k, v in per_k.items() if len(v) > 1]
    stampa("Campionati duplicati", len(dup), esempi(dup), True)
    bloccanti += len(dup)

    # --- squadra due volte nella stessa giornata
    doppie = []
    for c in C:
        for lista in ("risultati", "programma"):
            for g, nome, M in P.doppie_in_giornata(c, lista):
                doppie.append(f"{c['id']} ({lista}) giornata {g}: {nome} in " +
                              " | ".join(f"{m.get('casa')}-{m.get('ospite')} {m.get('data') or ''}".strip() for m in M))
    stampa("Squadra due volte nella stessa giornata", len(doppie), esempi(doppie, 15), True)
    bloccanti += len(doppie)

    # --- da qui in poi: solo segnalazioni
    varianti, camp_var = [], set()
    for c in C:
        g = collections.defaultdict(set)
        for n in P.nomi_campionato(c):
            g[P.chiave(n)].add(n)
        for v in g.values():
            if len(v) > 1:
                varianti.append(f"{c['id']}: {' / '.join(sorted(v))}"); camp_var.add(c["id"])
    stampa(f"Nomi di squadra scritti in modi diversi (stessa squadra) in {len(camp_var)} campionati", len(varianti), esempi(varianti, 10))

    dubbi = []
    for c in C:
        for a, b in P.coppie_dubbie(c):
            dubbi.append(f"{c['id']}: «{a}» ~ «{b}»")
    stampa("Coppie di nomi simili NON unite (controllo a mano; se sono la stessa squadra -> data/alias_squadre.json 'alias')",
           len(dubbi), dubbi)

    if not nazionali:
        senza_cal = [c["id"] for c in C if c["id"] not in calendari]
        senza_cal_prog = [i for i in senza_cal if not next(c for c in C if c["id"] == i)["dati"].get("programma")]
        stampa("Gironi senza calendario ufficiale (data/calendari.json)", len(senza_cal),
               esempi(senza_cal, 8) + [f"di questi, senza nemmeno partite in programma: {len(senza_cal_prog)}"])
        orfani = [k for k in calendari if k not in ids]
        stampa("Calendari che non corrispondono a nessun campionato (id cambiato?)", len(orfani), orfani)

    vuote = [c["id"] for c in C if not ((c["dati"].get("classifica") or {}).get("righe"))]
    stampa("Classifiche vuote", len(vuote), esempi(vuote, 15))
    calc = [c["id"] for c in C if (c["dati"].get("classifica") or {}).get("calcolata")]
    stampa("Classifiche calcolate dai risultati (la LND non le pubblica nei comunicati letti)", len(calc), esempi(calc, 3))

    # classifica pubblicata contro risultati
    incoerenti, incomplete = [], []
    for c in C:
        cl = c["dati"].get("classifica") or {}
        if cl.get("calcolata") or not cl.get("righe"):
            continue
        somma = collections.defaultdict(lambda: [0, 0, 0])
        for m in c["dati"].get("risultati") or []:
            if m.get("gc") is None or m.get("go") is None:
                continue
            for s, f, x in ((m["casa"], m["gc"], m["go"]), (m["ospite"], m["go"], m["gc"])):
                t = somma[P.chiave(s)]; t[0] += 1; t[1] += f; t[2] += x
        stesse, mancano = [], 0
        for r in cl["righe"]:
            g, gf, gs = somma.get(P.chiave(r.get("squadra")), [0, 0, 0])
            if (gf, gs) == (r.get("gf"), r.get("gs")):
                continue
            if g == r.get("g"):
                stesse.append(f"{r['squadra']} classifica {r.get('gf')}-{r.get('gs')} / risultati {gf}-{gs} in {g} gare")
            else:
                mancano += 1
        if stesse:
            incoerenti.append(f"{c['id']}: {len(stesse)} squadre con gol diversi a parità di partite, es. {stesse[0]}")
        if mancano:
            incomplete.append(f"{c['id']}: {mancano} squadre con partite in classifica che mancano nei risultati (o viceversa)")
    stampa("Classifiche pubblicate con gol diversi dai risultati, a parità di partite (dato da verificare)", len(incoerenti), incoerenti)
    stampa("Classifiche pubblicate più avanti/indietro dei risultati letti (gol diversi perché mancano gare)", len(incomplete), esempi(incomplete, 8))

    senza_g = sum(1 for c in C for m in c["dati"].get("risultati") or [] if m.get("giornata") is None)
    stampa("Risultati senza numero di giornata (l'app li mostra in «Altre gare»)", senza_g)

    stessi = collections.defaultdict(list)
    for c in C:
        stessi[(P.chiave_categoria(c.get("categoria")), (c.get("girone") or "").upper())].append(c["id"])
    multi = [f"{k[0]} girone {k[1]}: {', '.join(v)}" for k, v in stessi.items() if len(v) > 1 and len({i.split('-')[0] for i in v}) > 1]
    stampa("Stessa categoria e girone in delegazioni diverse (di solito normale, verificare)", len(multi), esempi(multi, 5))

    # stesse squadre ma categoria diversa: possibili doppioni da vedere a mano
    sosp = []
    LND = [c for c in C if not c["id"].startswith(("c5n-", "sd-"))] if not nazionali else []
    for i, a in enumerate(LND):
        sa = P.squadre(a)
        if len(sa) < 6:
            continue
        for b in LND[i + 1:]:
            if (a.get("delegazione"), a.get("girone")) != (b.get("delegazione"), b.get("girone")):
                continue
            sb = P.squadre(b)
            if len(sb) < 6:
                continue
            ga = {m.get("giornata") for m in a["dati"].get("risultati") or []} - {None}
            gb = {m.get("giornata") for m in b["dati"].get("risultati") or []} - {None}
            ka, kb = P.chiave_categoria(a.get("categoria")), P.chiave_categoria(b.get("categoria"))
            ua, ub = set(re.findall(r"\bu\d\d\b", ka)), set(re.findall(r"\bu\d\d\b", kb))
            if ka == kb or (ua and ub and ua != ub):
                continue  # già contati come duplicati, o età diverse (stesse società, squadre diverse)
            if len(sa & sb) >= 0.9 * min(len(sa), len(sb)) and not (ga & gb):
                sosp.append(f"{a['id']} ~ {b['id']} (stesse squadre, giornate diverse)")
    if LND:
        stampa("Possibili campionati doppi con categoria diversa (controllo a mano)", len(sosp), sosp)

    print(f"\nProblemi bloccanti in {path}: {bloccanti}")
    return bloccanti


def main():
    args = sys.argv[1:]
    cal_path = P.CALENDARI_FILE
    if "--calendari" in args:
        i = args.index("--calendari"); cal_path = args[i + 1]; del args[i:i + 2]
    if "--esempi" in args:
        i = args.index("--esempi"); del args[i:i + 2]
    files = args or [os.path.join(P.QUI, "..", "data", "campionati.json")]
    try:
        calendari = json.load(open(cal_path, encoding="utf-8")).get("calendari") or {}
    except FileNotFoundError:
        calendari = {}
    except ValueError as e:
        print("[BLOCCANTE] calendari.json non valido:", e); sys.exit(1)
    tot = sum(controlla(f, calendari) for f in files)
    print("\nESITO:", "OK, si può pubblicare" if not tot else f"{tot} problemi bloccanti: NON pubblicare")
    sys.exit(1 if tot else 0)


if __name__ == "__main__":
    main()
