"""Cerca su Wikipedia (it) lo stemma delle squadre che in GOLAZO non hanno ancora un logo.
Regole severe per non sbagliare: il titolo della pagina deve contenere tutte le parole del nome della squadra
e il file dello stemma deve contenere una parola del nome. Nel dubbio la squadra resta senza logo.
Uso: SUPABASE_SERVICE_KEY=... python3 scripts/loghi_wiki.py [--max 600]"""
import json, os, re, sys, time, unicodedata, urllib.request, urllib.parse, urllib.error, io
from PIL import Image

UA = {"User-Agent": "GOLAZO-app/1.0 (https://mercatinodajonny.github.io/Oneglia-B-/; mercatinodajonny@gmail.com)"}
SB = os.environ.get("SUPABASE_URL", "https://xgsmvirezubvgpqcfxjp.supabase.co").rstrip("/")
KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")
GEN = set("calcio asd ssd a s d ac as us fc f c sc ss usd acd asdc srl arl football club sport sportiva polisportiva sq b calcio5 c5 futsal team the di del della de la il e 5 spa sssd scarl ssdarl ssdrl a5 femminile women fbc gs cs pol uc ad aps academy".split())
LOGO = re.compile(r"stemma|logo|scudetto|crest|emblem|badge|simbolo")

def tkey(n):
    s = unicodedata.normalize("NFD", str(n or "").lower())
    return re.sub(r"[^a-z0-9]", "", "".join(ch for ch in s if unicodedata.category(ch) != "Mn"))
def norm(s):
    s = unicodedata.normalize("NFD", s.lower()); s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.findall(r"[a-z0-9]+", s)
def sig(s): return [t for t in norm(s) if t not in GEN and not re.fullmatch(r"(19|20)\d\d", t) and len(t) > 1]

_last = [0.0]
def get(url, raw=False):
    for k in range(8):
        dt = time.time() - _last[0]
        if dt < 1.5: time.sleep(1.5 - dt)
        _last[0] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                b = r.read(); return b if raw else json.loads(b)
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(30 * (k + 1)); continue
            raise
    raise RuntimeError("troppe richieste")
def api(params): return get("https://it.wikipedia.org/w/api.php?" + urllib.parse.urlencode({**params, "format": "json"}))

def trova(name, c5):
    S = sig(name)
    if not S: return None
    d = api({"action": "query", "list": "search", "srsearch": name + (" calcio a 5" if c5 else " calcio"), "srlimit": "6"})
    for h in d.get("query", {}).get("search", []):
        t = h["title"]; T = set(sig(t)); sn = (h.get("snippet") or "").lower()
        if not all(any(x == y or (len(x) > 4 and len(y) > 3 and (x.startswith(y) or y.startswith(x))) for y in T) for x in S): continue
        if re.search(r"stagione|\d{4}-\d{2,4}|calciatore|allenatore|stadio|campionato|coppa|girone|elenco|derby", t.lower()): continue
        if not re.search(r"calcio|football|futsal|\b(fc|ac|as|us|ssd|asd|ss|sc|usd|acd)\b|sport|club|unione|associazione|polisportiva|\b(18|19|20)\d\d\b", t.lower()) and "società calcistica" not in sn: continue   # pagina del comune, non della squadra
        if c5 and not re.search(r"cinque|futsal|c5|calcio a 5", t.lower() + sn): continue
        if not c5 and re.search(r"calcio a 5|futsal|calcio a cinque", t.lower()): continue
        im = api({"action": "query", "titles": t, "prop": "images", "imlimit": "60", "redirects": "1"})
        files = [f["title"] for p in im.get("query", {}).get("pages", {}).values() for f in p.get("images", [])]
        cand = [f for f in files if LOGO.search(f.lower()) and any(x[:5] in tkey(f) for x in S)
                and not re.search(r"flag|bandiera|commons|wiki|kit|maglia|pictogram|icon", f.lower())]
        if len(cand) != 1: continue   # nessuno o ambiguo: meglio niente
        ii = api({"action": "query", "titles": cand[0], "prop": "imageinfo", "iiprop": "url", "iiurlwidth": "256"})
        for p in ii.get("query", {}).get("pages", {}).values():
            for i in p.get("imageinfo", []):
                return {"pagina": t, "file": cand[0], "src": (i.get("thumburl") or i.get("url")).split("?")[0]}
    return None

def squadre():
    out = {}
    for f in ("data/campionati.json", "data/nazionali.json"):
        try: d = json.load(open(f))
        except Exception: continue
        for c in (d["campionati"] if isinstance(d, dict) else d):
            dati = c.get("dati") or {}
            for m in (dati.get("risultati") or []) + (dati.get("programma") or []):
                for n in (m.get("casa"), m.get("ospite")):
                    if n and not m.get("eid") and "nazionali" not in f: out.setdefault(tkey(n), (n, str(c.get("id", "")).startswith("c5")))
    return out

def esistenti():
    k = {f[:-5] for f in os.listdir("assets/stemmi") if f.endswith(".webp")}
    if KEY:
        req = urllib.request.Request(SB + "/rest/v1/loghi?select=chiave", headers={"apikey": KEY, "Authorization": "Bearer " + KEY})
        with urllib.request.urlopen(req, timeout=30) as r: k |= {x["chiave"] for x in json.loads(r.read())}
    return k

def main():
    mx = int(sys.argv[sys.argv.index("--max") + 1]) if "--max" in sys.argv else 600
    have = esistenti(); S = squadre()
    todo = [(k, v) for k, v in S.items() if k not in have and not any(len(h) > 5 and (k.startswith(h) or h.startswith(k)) for h in have)][:mx]
    print("squadre senza logo:", len(todo), flush=True)
    rows, log = [], []
    for i, (k, (n, c5)) in enumerate(todo):
        try: r = trova(n, c5)
        except Exception as e: print("errore", n, e, flush=True); continue
        if not r: continue
        try:
            im = Image.open(io.BytesIO(get(r["src"], raw=True))).convert("RGBA"); im.thumbnail((192, 192))
            im.save(f"assets/stemmi/{k}.webp", "WEBP", quality=88)
        except Exception as e: print("immagine", n, e, flush=True); continue
        rows.append({"chiave": k, "nome": n, "img": f"assets/stemmi/{k}.webp"}); log.append({**r, "squadra": n})
        print(f"[{i}] {n} -> {r['pagina']} ({r['file']})", flush=True)
    json.dump(log, open("data/loghi_wiki_log.json", "w"), ensure_ascii=False, indent=1)
    if rows and KEY:
        req = urllib.request.Request(SB + "/rest/v1/loghi?on_conflict=chiave", data=json.dumps(rows).encode(), method="POST",
              headers={"apikey": KEY, "Authorization": "Bearer " + KEY, "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates"})
        urllib.request.urlopen(req, timeout=60).read()
    print("loghi trovati:", len(rows))

if __name__ == "__main__":
    main()
