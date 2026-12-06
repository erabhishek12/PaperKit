"""Lightweight publication guard, not a replacement for a secret scanner."""
from pathlib import Path
import re, subprocess
root = Path(__file__).resolve().parents[1]
files = subprocess.check_output(['git', 'ls-files', '-z'], cwd=root).decode().split('\0')
errors=[]
for name in filter(None,files):
 p=root/name
 if not p.is_file(): continue
 if p.name in {'keystore.properties','local.properties','.env'} or p.suffix in {'.keystore','.jks','.pem','.p12','.apk','.exe'}:
  errors.append(f'Forbidden public file: {name}')
 if p.stat().st_size > 95*1024*1024: errors.append(f'Oversized Git blob: {name}')
 if p.suffix in {'.js','.jsx','.mjs','.cjs','.md','.json','.properties','.yml','.txt','.html','.sql'}:
  text=p.read_text(errors='replace')
  if re.search(r'gh[pousr]_[A-Za-z0-9_]{30,}|github_pat_[A-Za-z0-9_]{30,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',text):
   errors.append(f'Potential private credential: {name}')
if errors: raise SystemExit('\n'.join(errors))
print('Publication hygiene checks passed')
