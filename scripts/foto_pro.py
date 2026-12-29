"""Foto dei calciatori professionisti da Wikimedia Commons (gratis, licenze libere).

Per ogni rosa ESPN dei campionati in LEGHE:
  1. riconosce il giocatore su Wikidata: prima con il codice ESPN (P3681),
     poi con data di nascita + professione calciatore + nome uguale.
     Se i candidati sono zero o più di uno la foto NON viene messa.
  2. prende l'immagine (P18) solo se la licenza è libera (CC, pubblico dominio).
  3. la ritaglia quadrata, la riduce a 256 px e la salva in assets/foto/<id ESPN>.webp
  4. scrive data/foto_giocatori.json con autore, licenza e pagina della foto (attribuzione).
Le foto già scaricate restano anche se la fonte non risponde; i giocatori senza foto
vengono ricontrollati dopo 30 giorni.
"""
import io, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request, datetime as dt

UA = {"User-Agent": "GolazoBot/1.0 (https://mercatinodajonny.github.io/Oneglia-B-/; foto da Wikimedia Commons)"}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "foto")
DB = os.path.join(ROOT, "data", "foto_giocatori.json")
LEGHE = os.environ.get("FOTO_LEGHE", "ita.1,ita.2,eng.1,esp.1,ger.1,fra.1").split(",")
MAX_SQ = int(os.environ.get("FOTO_MAX_SQ", "999"))
RIPROVA_GIORNI = 30
LIBERA = re.compile(r"^(cc[- ]by|cc[- ]by[- ]sa|cc0|public domain|pd|attribution)", re.I)


def get(u, tries=3, raw=False):
    for i in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
            return r if raw else json.loads(r)
        except Exception as e:
            if i == tries - 1:
                print("errore", u[:90], e, file=sys.stderr)
                return None
            time.sleep(4 * (i + 1))


tk = lambda s: re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", (s or "").lower()).encode("ascii", "ignore").decode())


def sparql(q):
    r = get("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(q))
    time.sleep(1.5)
    return (r or {}).get("results", {}).get("bindings", [])


def stesso_nome(espn, wd):
    a, b = tk(espn), tk(wd)
    if not a or not b:
        return False
    if a == b:
        return True
    parti = [tk(p) for p in espn.split() if len(tk(p)) > 2]
    return len(parti) >= 2 and all(p in b for p in parti)


def riconosci(ath):
    """ath: lista di (id, nome, data). Ritorna {id: (qid, file_commons or None)}"""
    out = {}
    ids = " ".join('"%s"' % a[0] for a in ath)
    for b in sparql('SELECT ?id ?item ?img WHERE { VALUES ?id {%s} ?item wdt:P3681 ?id . OPTIONAL{?item wdt:P18 ?img} }' % ids):
        out[b["id"]["value"]] = (b["item"]["value"].rsplit("/", 1)[1], b.get("img", {}).get("value"))
    resto = [a for a in ath if a[0] not in out and a[2]]
    if resto:
        vals = " ".join('"%sT00:00:00Z"^^xsd:dateTime' % d for d in sorted({a[2] for a in resto}))
        rows = sparql('SELECT ?dt ?item ?l ?img WHERE { VALUES ?dt {%s} ?item wdt:P569 ?dt; wdt:P106 wd:Q937857 . '
                      '?item rdfs:label ?l . FILTER(LANG(?l) IN ("en","it","es","de","fr","pt")) OPTIONAL{?item wdt:P18 ?img} }' % vals)
        per = {}
        for b in rows:
            per.setdefault(b["dt"]["value"][:10], []).append(b)
        for i, n, d in resto:
            c = [b for b in per.get(d, []) if stesso_nome(n, b["l"]["value"])]
            items = {b["item"]["value"] for b in c}
            if len(items) == 1:  # identità certa: un solo calciatore con quel nome e quella data di nascita
                img = next((b["img"]["value"] for b in c if "img" in b), None)
                out[i] = (items.pop().rsplit("/", 1)[1], img)
    return out


def info_commons(urls):
    """Autore, licenza e miniatura per più foto in una sola richiesta (fino a 40). None = errore di rete."""
    nomi = {u: urllib.parse.unquote(u.rsplit("/", 1)[1]).replace("_", " ") for u in urls}
    out = {}
    lista = list(nomi.items())
    for k in range(0, len(lista), 40):
        blocco = lista[k:k + 40]
        r = None
        for t in range(4):
            r = get("https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata"
                    "&iiurlwidth=360&titles=" + urllib.parse.quote("|".join("File:" + n for _, n in blocco)), tries=1)
            if r:
                break
            time.sleep(20 * (t + 1))
        if not r:
            return None
        norm = {x["from"]: x["to"] for x in r.get("query", {}).get("normalized", [])}
        pagine = {p.get("title"): p for p in r.get("query", {}).get("pages", {}).values()}
        for u, n in blocco:
            p = pagine.get(norm.get("File:" + n, "File:" + n))
            try:
                ii = p["imageinfo"][0]
            except Exception:
                out[u] = False
                continue
            m = ii.get("extmetadata", {})
            lic = re.sub("<[^>]+>", "", (m.get("LicenseShortName") or {}).get("value", "")).strip()
            autore = re.sub("<[^>]+>", "", (m.get("Artist") or {}).get("value", "")).strip()[:80]
            out[u] = {"thumb": ii.get("thumburl"), "pagina": ii.get("descriptionurl"), "licenza": lic, "autore": autore or "Autore su Commons"} if LIBERA.search(lic) else False
        time.sleep(2)
    return out


def salva(thumb, dest):
    from PIL import Image, ImageOps
    b = get(thumb, raw=True)
    if not b:
        return False
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert("RGB")
    w, h = im.size
    s = min(w, h)
    left = (w - s) // 2
    top = int((h - s) * 0.12) if h > w else 0  # ritratto: si tiene la parte alta, dove c'è il viso
    im = im.crop((left, top, left + s, top + s)).resize((256, 256), Image.LANCZOS)
    im.save(dest, "WEBP", quality=78, method=6)
    return True


def main():
    os.makedirs(OUT, exist_ok=True)
    try:
        db = json.load(open(DB))
    except Exception:
        db = {"foto": {}, "senza": {}}
    oggi = dt.date.today().isoformat()
    limite = (dt.date.today() - dt.timedelta(days=RIPROVA_GIORNI)).isoformat()
    nuove = 0
    for lega in LEGHE:
        T = get(f"https://site.api.espn.com/apis/site/v2/sports/soccer/{lega}/teams")
        try:
            squadre = [t["team"] for t in T["sports"][0]["leagues"][0]["teams"]]
        except Exception:
            continue
        for sq in squadre[:MAX_SQ]:
            R = get(f"https://site.api.espn.com/apis/site/v2/sports/soccer/{lega}/teams/{sq['id']}/roster")
            ath = [(str(a["id"]), a.get("fullName") or a.get("displayName", ""), (a.get("dateOfBirth") or "")[:10]) for a in (R or {}).get("athletes", [])]
            da_fare = [a for a in ath if a[0] not in db["foto"] and db["senza"].get(a[0], "") < limite]
            if not da_fare:
                continue
            ric = riconosci(da_fare)
            imgs = [v[1] for v in ric.values() if v[1]]
            INF = info_commons(imgs) if imgs else {}
            if INF is None:  # Commons non risponde: si riprova al prossimo giro, senza segnare nulla
                print("Commons non raggiungibile, salto", sq.get("displayName"), file=sys.stderr)
                continue
            for i, n, d in da_fare:
                qid, img = ric.get(i, (None, None))
                inf = INF.get(img) if img else None
                time.sleep(0.5)
                if inf and inf["thumb"] and salva(inf["thumb"], os.path.join(OUT, i + ".webp")):
                    db["foto"][i] = {"n": n, "q": qid, "a": inf["autore"], "l": inf["licenza"], "p": inf["pagina"], "v": oggi}
                    db["senza"].pop(i, None)
                    nuove += 1
                else:
                    db["senza"][i] = oggi
            print(lega, sq.get("displayName"), len(da_fare), "controllati", flush=True)
            json.dump(db, open(DB, "w"), ensure_ascii=False, separators=(",", ":"))
    db["aggiornato"] = oggi
    db["nota"] = "Foto da Wikimedia Commons con licenza libera; autore e licenza per ogni foto."
    json.dump(db, open(DB, "w"), ensure_ascii=False, separators=(",", ":"))
    print(nuove, "foto nuove;", len(db["foto"]), "in archivio")


if __name__ == "__main__":
    main()
