import json
import urllib.parse
import urllib.request
from pathlib import Path

query='''[out:json][timeout:180];area["ISO3166-1"="EG"]["admin_level"="2"]->.eg;node["place"~"^(city|town)$"](area.eg);out tags center;'''
folder=(Path(__file__).parent.parent/'sources/raw') if Path(__file__).parent.name=='scripts' else Path(__file__).parent/'external'
folder.mkdir(parents=True,exist_ok=True)
url='https://overpass-api.de/api/interpreter?'+urllib.parse.urlencode({'data':query})
req=urllib.request.Request(url,headers={'User-Agent':'Travora-University-Dataset/1.0 (one-off research data extraction)'})
with urllib.request.urlopen(req,timeout=210) as r:raw=r.read()
d=json.loads(raw)
if d.get('remark') or not d.get('elements'):raise RuntimeError(d.get('remark','empty'))
(folder/'egypt_osm_localities.json').write_bytes(raw)
(folder/'egypt_localities.overpassql').write_text(query,encoding='utf-8')
print(json.dumps({'elements':len(d['elements']),'osm3s':d.get('osm3s')}),flush=True)
