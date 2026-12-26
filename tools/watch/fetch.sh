#!/bin/sh
# Reads the pictures out of the last run's logs: sh tools/watch/fetch.sh owner/repo branch folder
set -e; repo=$1; mkdir -p "$3"
run=$(gh api "repos/$repo/actions/runs?branch=$2&per_page=1" --jq '.workflow_runs[0].id')
gh api "repos/$repo/actions/runs/$run/jobs?per_page=100" --jq '.jobs[]|select(.name|startswith("shoot"))|[.id,.conclusion,.name]|@tsv' | while IFS="	" read -r id end name; do
  gh api "repos/$repo/actions/jobs/$id/logs" > "$3/$id.log" 2>/dev/null || { echo "$name: not ready ($end)"; continue; }
  python3 - "$3" "$id" "$name" "$end" <<'P'
import sys,re,base64
d,i,name,end=sys.argv[1:]; cur=None; buf=[]; keep=[]
for l in open(f'{d}/{i}.log',encoding='utf8',errors='replace'):
    l=l.rstrip('\n'); l=l[29:] if re.match(r'\d{4}-\d\d-\d\dT',l) else l
    m=re.match(r'SHEET (\S+) (BEGIN|END)',l)
    if m and m[2]=='BEGIN': cur=m[1]; buf=[]
    elif m: open(f'{d}/{cur}.jpg','wb').write(base64.b64decode(''.join(buf))); print('saved',f'{d}/{cur}.jpg'); cur=None
    elif cur and l.startswith('S|'): buf.append(l[2:])
    else: keep.append(l)
open(f'{d}/{i}.log','w').write('\n'.join(keep)); print(f'== {name} {end}'); a=[k for k in keep if not re.match(r'\[command\]|##|\s*$|git version|Temporarily|Adding rep|Cleaning|http\.https|Post job',k)]; k=next((n for n,x in enumerate(a) if 'first picture' in x),max(0,len(a)-14)); print('\n'.join(x[:260] for x in a[k:]))
P
done
