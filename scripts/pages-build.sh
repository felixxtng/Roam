# Run from the repository root with bash scripts/pages-build.sh
set -eu
for script in dist/*.js; do node --check "$script"; done
(cd dist && python3 ../scripts/bundle.py)
node scripts/check-global.cjs
node scripts/check-drafts.cjs
python3 - <<'PY'
from pathlib import Path
import json
root=Path('dist')
files=[p for p in root.rglob('*') if p.is_file()]
assert len(files)<=20000
for p in files:
    assert 0<p.stat().st_size<=25*1024**2,p
index=json.loads((root/'mel/index.json').read_text())
for key in index['files']+index['levels']+['cities']:
    assert (root/'mel'/(key+'.bin')).is_file(),key
for name in ['index.html','vendor/earth.jpg','vendor/earth-night.jpg','vendor/leaflet.js']:
    assert (root/name).is_file(),name
print('Pages checks passed for',len(files),'files')
PY
