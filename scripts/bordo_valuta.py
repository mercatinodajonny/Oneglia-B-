"""Confronta i live dei Bordocampo con i risultati ufficiali LND e aggiorna l'affidabilità di chi ha segnalato.
Uso: SUPABASE_URL=... SUPABASE_SERVICE_KEY=... python3 scripts/bordo_valuta.py [data/campionati.json]"""
import json, os, sys, unicodedata, re, urllib.request, datetime

def tkey(n):
    s = unicodedata.normalize("NFD", str(n or "").lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]", "", s)

def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "data/campionati.json"
    key = os.environ.get("SUPABASE_SERVICE_KEY", "")
    url = os.environ.get("SUPABASE_URL", "https://xgsmvirezubvgpqcfxjp.supabase.co").rstrip("/") + "/rest/v1/rpc/bordo_valuta"
    if not key:
        print("Manca SUPABASE_SERVICE_KEY: salto"); return
    d = json.load(open(path))
    L = d if isinstance(d, list) else d.get("campionati", [])
    da = (datetime.date.today() - datetime.timedelta(days=5)).isoformat()
    out, seen = [], set()
    for c in L:
        for m in (c.get("dati") or {}).get("risultati") or []:
            if m.get("data", "") >= da and m.get("gc") is not None and m.get("go") is not None:
                i = f'{m["data"]}|{tkey(m.get("casa"))}|{tkey(m.get("ospite"))}'
                if i not in seen:
                    seen.add(i); out.append({"id": i, "gc": int(m["gc"]), "go": int(m["go"])})
    if not out:
        print("Nessun risultato recente"); return
    req = urllib.request.Request(url, data=json.dumps({"p": out}).encode(), method="POST",
        headers={"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        print("Partite valutate:", r.read().decode())

if __name__ == "__main__":
    main()
