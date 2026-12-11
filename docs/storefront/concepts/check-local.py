"""Run the existing browser QA against the checked-out prototype, offline."""
import argparse
import functools
import importlib.util
import json
import hashlib
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]

def verify():
    manifest = json.loads((HERE / "deployment-integrity.json").read_text(encoding="utf-8"))
    errors = []
    for entry in manifest["files"]:
        path = ROOT / entry["path"]
        if not path.is_file():
            errors.append(f"Missing: {entry['path']}")
            continue
        data = path.read_bytes()
        if len(data) != entry["bytes"] or hashlib.sha1(data).hexdigest() != entry["sha1"]:
            errors.append(f"Changed since checked deployment: {entry['path']}")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Integrity: {len(manifest['files'])} files match verified preview.")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--chromium")
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    verify()
    if args.verify_only:
        return 0
    spec = importlib.util.spec_from_file_location("browser_checks", HERE / "check-browser.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    handler = functools.partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        url = f"http://127.0.0.1:{server.server_port}/docs/storefront/concepts/concepts.html"
        try:
            return module.run(url, args.out.resolve(), args.chromium)
        finally:
            server.shutdown()
            worker.join()

if __name__ == "__main__":
    raise SystemExit(main())
