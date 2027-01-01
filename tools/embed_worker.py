"""Build the standalone Pages app and the Worker copy used in Settings."""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
html = root / "index.html"
source = (root / "pricebot-worker.js").read_text(encoding="utf-8")
app = root / 'app'
modules = '''state sync shared accounting invoice airports invoice-rows ui-helpers
invoice-template expenses invoice-view navigation dashboard monthly sales partners
pdf ignav tracker fares fare-cards fare-results fare-requests fare-flex fare-invoice
fare-combos fare-search clients payments settings
backup files events history fare-desk office-ui agent-ui assistant startup'''.split()

def read(name):
    return (app / name).read_text(encoding='utf-8').rstrip() + '\n'

text = read('shell.html')
scripts = ''.join(read(m + '.js') for m in modules)
assert scripts.count('// @worker') == 1
scripts = scripts.replace('// @worker', 'var TELEGRAM_WORKER_CODE = ' + json.dumps(source, ensure_ascii=False) + ';')
for marker, body in [('/* @styles */', read('base.css') + read('workspace.css')),
                     ('// @booking', read('booking-lookup.js')), ('// @app', scripts)]:
    assert text.count(marker) == 1, marker
    text = text.replace(marker, body.rstrip())
if '--check' in sys.argv:
    if html.read_text(encoding='utf-8') != text:
        sys.exit('Run python tools/embed_worker.py and commit index.html')
else:
    html.write_text(text, encoding='utf-8')
