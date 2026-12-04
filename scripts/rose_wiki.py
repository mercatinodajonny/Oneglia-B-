"""Rose delle squadre di Serie C da Wikipedia (gratis): Template:Calcio <squadra> -> voce del club ->
sezione "Rosa <stagione>" oppure voce "<club> <stagione>". Esclude i ceduti (in corsivo su Wikipedia).
Scrive data/rose_wiki.json; l'app la usa quando la squadra non ha una rosa inserita dalla società."""
import json, re, time, unicodedata, urllib.request, urllib.parse, datetime as dt, os

UA = {"User-Agent": "GolazoBot/1.0 (https://mercatinodajonny.github.io/Oneglia-B-/)"}
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def raw(t):
    u = "https://it.wikipedia.org/w/index.php?title=" + urllib.parse.quote(t) + "&action=raw"
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read().decode()
        except urllib.error.HTTPError as e:
            if e.code == 404: return ""
            time.sleep(5 * (i + 1))
        except Exception:
            time.sleep(5 * (i + 1))
    return ""


tk = lambda n: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", n.lower()).encode("ascii", "ignore").decode())
NOTA = re.compile(r"(Ceduto|Acquistato|Svincolato).*$", re.I)


def giocatori(txt):
    st = txt.find("Calciatore in rosa/inizio")
    if st < 0: return []
    en = txt.find("Calciatore in rosa/fine", st)
    out = []
    for m in re.finditer(r"\{\{Calciatore in rosa\|([^{}]*(?:\{\{[^{}]*\}\}[^{}]*)*)\}\}", txt[st:en if en > 0 else st + 20000]):
        f = dict(re.findall(r"(\w+)\s*=\s*([^|]*)", m.group(1)))
        nm = f.get("nome", "").strip()
        if nm.startswith("''"): continue  # ceduto
        nm = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", nm)
        nm = re.sub(r"<ref[^>]*/>|<ref[^>]*>.*?</ref>|\{\{[^}]*\}\}|<[^>]+>|\(.*?\)", "", nm)
        nm = re.sub(r"\s+", " ", NOTA.sub("", nm.replace("[[", "").replace("]]", ""))).strip(" '\"")
        if not nm or len(nm) > 40: continue
        num = re.sub(r"\D", "", f.get("n", ""))
        r = f.get("ruolo", "").strip()[:1].upper()
        r = r if r in "PDCA" and r else None
        out.append({"nome": "", "cognome": nm, "numero": int(num) if num else None, "ruolo": r, "ordine": {"P": 1, "D": 2, "C": 3, "A": 4}.get(r, 5)})
    out.sort(key=lambda x: (x["ordine"], x["numero"] if x["numero"] is not None else 999))
    return out


def main():
    naz = json.load(open(os.path.join(BASE, "data/nazionali.json")))["campionati"]
    nomi = sorted({r["squadra"] for c in naz if c["id"].startswith("serie-c") for r in c["dati"]["classifica"]["righe"]})
    a = dt.date.today().year if dt.date.today().month >= 7 else dt.date.today().year - 1
    stag = f"{a}-{a + 1}"
    vecchio = {}
    try: vecchio = json.load(open(os.path.join(BASE, "data/rose_wiki.json")))["rose"]
    except Exception: pass
    rose = {}
    for n in nomi:
        t = raw("Template:Calcio " + n)
        v = re.search(r"\|\s*voce\s*=\s*([^\n|]+)", t)
        if v:
            voce = v.group(1).strip()
            P = []
            a1 = raw(voce)
            sez = re.search(r"===?\s*Rosa " + stag.replace("-", "[-–]") + r"\s*===?(.*?)(?:\n==[^=]|\n===[^=]|$)", a1, re.S)
            if sez: P = giocatori(sez.group(1))
            if not P:
                a2 = raw(f"{voce} {stag}")
                r = re.search(r"#(?:REDIRECT|RINVIA)\s*\[\[([^\]]+)\]\]", a2, re.I)
                if r: a2 = raw(r.group(1))
                P = giocatori(a2)
            if len(P) >= 15:
                rose[tk(n)] = P
        if tk(n) not in rose and tk(n) in vecchio:
            rose[tk(n)] = vecchio[tk(n)]  # se Wikipedia non risponde teniamo l'ultima rosa buona
        print(n, len(rose.get(tk(n), [])))
        time.sleep(1.5)
    json.dump({"fonte": "Wikipedia", "aggiornato": dt.date.today().isoformat(), "rose": rose},
              open(os.path.join(BASE, "data/rose_wiki.json"), "w"), ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main()
