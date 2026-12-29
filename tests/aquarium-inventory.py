"""Run from the repository root. Published file checks do not certify the illustration."""
from pathlib import Path
from collections import Counter
import csv
import hashlib

with Path('docs/quality-v02/inventory.csv').open(encoding='utf-8-sig',newline='') as f:
    rows=[r for r in csv.reader(f) if r[0]=='aquarium']
images={p.as_posix() for p in Path('assets/aquarium').rglob('*') if p.is_file()}
listed={r[6] for r in rows if r[6].startswith('assets/aquarium/')}
assert images==listed,images^listed
for r in rows:
    if r[6] in images:
        assert hashlib.sha256(Path(r[6]).read_bytes()).hexdigest()==r[-1],r[6]
print(len(images),'files',len(rows),'records',Counter(r[8] for r in rows))
print('Historical source revisions',Counter(r[6] for r in rows if r[6].endswith('.js') and Path(r[6]).is_file() and hashlib.sha256(Path(r[6]).read_bytes()).hexdigest()!=r[-1]))
