import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

query = '''[out:json][timeout:180];
area["ISO3166-1"="EG"]["admin_level"="2"]->.eg;
(
  nwr(area.eg)["tourism"~"^(attraction|museum|gallery|viewpoint|zoo|aquarium|theme_park|hotel|hostel|motel|guest_house|apartment|chalet|camp_site|resort)$"];
  nwr(area.eg)["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream|place_of_worship|theatre|arts_centre)$"];
  nwr(area.eg)["historic"~"^(archaeological_site|castle|fort|monument|memorial|ruins|tomb|palace|monastery)$"];
  nwr(area.eg)["leisure"~"^(park|garden|nature_reserve|water_park)$"];
  nwr(area.eg)["natural"~"^(beach|cave_entrance|hot_spring)$"];
);
out center tags;'''
folder = (Path(__file__).parent.parent / 'sources/raw') if Path(__file__).parent.name == 'scripts' else Path(__file__).parent / 'external'
folder.mkdir(parents=True, exist_ok=True)
(folder / 'egypt_pois.overpassql').write_text(query, encoding='utf-8')
url = 'https://overpass-api.de/api/interpreter?' + urllib.parse.urlencode({'data': query})
req = urllib.request.Request(url, headers={'User-Agent':'Travora-University-Dataset/1.0 (one-off research data extraction)', 'Accept':'application/json'})
with urllib.request.urlopen(req, timeout=210) as response:
    raw = response.read()
obj=json.loads(raw)
if obj.get('remark'):
    raise RuntimeError(obj['remark'])
if not obj.get('elements'):
    raise RuntimeError('Empty result')
(folder / 'egypt_osm_pois.json').write_bytes(raw)
print(json.dumps({'elements':len(obj['elements']),'bytes':len(raw),'osm3s':obj.get('osm3s')},ensure_ascii=False),flush=True)
