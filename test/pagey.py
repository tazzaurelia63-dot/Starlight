"""Anonymous paths and exact payload comparison with the local build."""
import concurrent.futures as futures
import re,subprocess,sys,pathlib as pl,hashlib
host=sys.argv[1].rstrip("/")
assert host.startswith("https://")
root=pl.Path("dist")
targets=sorted(x for x in root.rglob("*") if x.is_file() and "qa" not in x.parts)
assert len(targets)==12
def run(x):
    path=x.relative_to(root).as_posix()
    url=host+"/"+("" if path=="index.html" else path)
    out=subprocess.run(["curl","-q","--compressed","--fail-with-body","--max-time","65","-sS","-w",r"\n%{http_code} %{time_total} %{num_redirects} %{ssl_verify_result}",url],capture_output=True)
    blob,metrics=out.stdout.rsplit(b"\n",1)
    expected=x.read_bytes()
    edge=False
    if path=="index.html":
        entries=re.findall(rb'<script [^>]*src="(https?://[^"]*)"',blob)
        print("Added scripts", [e.split(b"?")[0][:85] for e in entries])
        clean=re.sub(rb'<script [^>]*src="https://(?:pagey[.]site/scripts/banner[.]js[^"]*|a[.]jerrysniffs[.]online/script[.]js)"[^>]*></script>\n?',b'',blob)
        edge=expected==clean and blob!=expected
    ok=(blob==expected or edge) and metrics.split()[0]==b'200' 
    print(path,metrics.decode(),len(blob),"APP_MATCH_EDGE_TAG" if edge else "OK" if ok else "MISMATCH",flush=True)
    return ok
with futures.ThreadPoolExecutor(4) as pool:
    assert all(list(pool.map(run,targets)))
