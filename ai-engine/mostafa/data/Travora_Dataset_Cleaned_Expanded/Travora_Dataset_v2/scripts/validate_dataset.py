"""Validate structure, provenance and key cleaning invariants using Python stdlib.
Does not validate real-world facts, prices, image contents or recommendation quality.
"""
import argparse
import csv
import hashlib
import json
import math
import re
from pathlib import Path

def run(root):
    checks=[]
    def check(name,condition,detail=''):
        checks.append({'check':name,'passed':bool(condition),'detail':detail})
    def read(rel):
        with (root/rel).open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
    schema=json.loads((root/'quality/schema.json').read_text())
    tables={rel:read(rel) for rel in schema['tables']}
    for rel,info in schema['tables'].items():
        rows=tables[rel]
        with (root/rel).open(encoding='utf-8-sig',newline='') as f:header=next(csv.reader(f))
        check(rel+':schema',header==info['columns'] and len(rows)==info['rows'] and all(None not in r and all(v is not None for v in r.values()) for r in rows))
        for col in schema['json_columns'].get(rel,[]):
            bad=[]
            for i,r in enumerate(rows,2):
                try:json.loads(r[col])
                except (ValueError,TypeError):bad.append(i)
            check(rel+':json:'+col,not bad,str(bad[:10]))
        if 'latitude' in header:
            valid=True
            for r in rows:
                try:a,b=float(r['latitude']),float(r['longitude']);valid&=math.isfinite(a) and math.isfinite(b) and -90<=a<=90 and -180<=b<=180
                except (ValueError,TypeError):valid=False
            check(rel+':coordinate_numeric_ranges',valid,'Range check only; country membership and entrance position are not independently verified.')
    keys={'cleaned/attractions.csv':'place_id','cleaned/hotels.csv':'hotel_id','cleaned/recipes.csv':'recipe_id','cleaned/restaurants.csv':'restaurant_id','cleaned/religious_sites.csv':'site_id','cleaned/wellness_places.csv':'place_id','expanded/osm_places.csv':'record_id','expanded/egypt_localities.csv':'locality_id','catalog/places.csv':'item_id','model_input/places_content.csv':'item_id'}
    for rel,key in keys.items():
        vals=[r[key] for r in tables[rel]]
        check(rel+':unique_nonempty_id',all(vals) and len(vals)==len(set(vals)))
    hotels=tables['cleaned/hotels.csv']
    check('unrated_hotels_have_no_active_score',all(not r['review_score'] for r in hotels if float(r['number_of_reviews'])==0))
    for rel,lo,hi in [('cleaned/hotels.csv','min_egp_price_per_night','max_egp_price_per_night'),('cleaned/restaurants.csv','min_price_egp','max_price_egp'),('cleaned/recipes.csv','min_price_egp','max_price_egp'),('cleaned/wellness_places.csv','entry_min_price_egp','entry_max_price_egp')]:
        check(rel+':price_range_order',all(0<=float(r[lo])<=float(r[hi]) for r in tables[rel] if r[lo] and r[hi]),'Does not verify reported prices.')
    for r in tables['cleaned/attraction_opening_hours.csv']:
        for col in ['opens_at','closes_at','last_entry_at']:
            if r[col] and not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',r[col]):check('attraction_valid_time',False,str(r))
    check('attraction_no_unparsed_hours',all(r['status']!='unparsed' for r in tables['cleaned/attraction_opening_hours.csv']))
    check('last_entry_not_promoted_to_closing',all(not r['closes_at'] for r in tables['cleaned/attraction_opening_hours.csv'] if 'last entry' in r['source_text'].lower()))
    relrows=tables['cleaned/religious_sites.csv']
    geo=json.loads((root/'cleaned/religious_sites.geojson').read_text())['features']
    byid={r['site_id']:r for r in relrows}
    same=len(geo)==len(relrows)
    for f in geo:
        r=byid.get(f['id'])
        if not r:same=False;continue
        for k,v in f['properties'].items():
            expected='' if v is None else json.dumps(v,ensure_ascii=False,sort_keys=isinstance(v,dict),separators=(',',':')) if isinstance(v,(list,dict)) else str(v).lower() if isinstance(v,bool) else str(v)
            same &= r[k]==expected
        same &= f['geometry']['coordinates']==[float(r['longitude']),float(r['latitude'])]
    check('religious_csv_geojson_same_records_values_coordinates',same)
    raw=json.loads((root/'sources/raw/egypt_osm_pois.json').read_text())
    rawids={f'OSM_{e["type"]}_{e["id"]}' for e in raw['elements']}
    osm=tables['expanded/osm_places.csv']
    check('all_expanded_places_trace_to_downloaded_osm_objects',all(r['record_id'] in rawids and r['source_url']==f'https://www.openstreetmap.org/{r["osm_type"]}/{r["osm_id"]}' and r['source_license']=='ODbL-1.0' for r in osm))
    check('raw_osm_accounted_for',len(rawids)==len(osm)+len(tables['review/osm_excluded_records.csv']))
    check('expanded_places_named_and_not_explicitly_restricted',all(r['name'] and r['access'] not in ['private','no','students;staff'] for r in osm))
    cat={r['item_id']:r for r in tables['catalog/places.csv']}
    model=tables['model_input/places_content.csv']
    check('model_foreign_keys_and_eligibility',all(r['item_id'] in cat and cat[r['item_id']]['use_for_content_recommendation']=='true' and cat[r['item_id']]['is_group_representative']=='true' for r in model))
    check('one_model_row_per_candidate_entity_group',len({r['entity_group_id'] for r in model})==len(model))
    check('known_conflict_and_unverified_original_branches_excluded',all(not r['item_id'].startswith(('TRV_REST_','TRV_WELL_')) and r['item_id']!='TRV_ATTR_EAS_039' for r in model))
    check('model_has_no_clinical_advice_fields',all(k not in schema['tables']['model_input/places_content.csv']['columns'] for k in ['treated_conditions','recommended_session_duration_min','safety_notes']))
    check('source_links_resolve',all(r['canonical_item_id'] in cat for r in tables['catalog/source_record_links.csv']))
    docs=[json.loads(line) for line in (root/'model_input/documents.jsonl').read_text().splitlines()]
    check('retrieval_documents_unique_nonempty',len({d['document_id'] for d in docs})==len(docs) and all(d['text'].strip() for d in docs))
    check('feedback_templates_do_not_fabricate_users_or_labels',all(not rows for rel,rows in tables.items() if rel.startswith('feedback/')))
    check('example_profiles_not_real_feedback',all(r['use_as_real_training_feedback']=='false' for r in tables['examples/supplied_user_profiles_normalized.csv']))
    for r in tables['quality/input_inventory.csv']:
        check('original_preserved:'+r['file'],hashlib.sha256((root/'original/earlier_uploads'/r['file']).read_bytes()).hexdigest()==r['sha256'])
    result={'scope':'structural_and_provenance_checks_not_factual_accuracy_or_model_benchmark','passed':sum(c['passed'] for c in checks),'failed':sum(not c['passed'] for c in checks),'checks':checks}
    (root/'quality/validation.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'passed':result['passed'],'failed':result['failed'],'failed_checks':[c for c in checks if not c['passed']]},ensure_ascii=False,indent=2))
    return result['failed']==0

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1]);args=p.parse_args()
    raise SystemExit(0 if run(args.root) else 1)
