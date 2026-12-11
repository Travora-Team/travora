"""Reproducible, conservative Travora cleaning and OSM expansion.

Runs on Python 3.10+ using the standard library. No invented observations.
The original archive, source extracts, and field-level changes are preserved.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import html
import io
import json
import math
import re
import shutil
import unicodedata
import zipfile
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

BASE = Path(__file__).resolve().parent
WORK = BASE
OUT = BASE / 'Travora_Dataset_v2'
SOURCE = BASE / 'source' / 'Dataset_Travora'
EXTERNAL = BASE / 'external'
AUDIT = []
ISSUES = []
TABLES = {}
JSON_COLUMNS = defaultdict(set)
NOW = datetime.now(timezone.utc).isoformat(timespec='seconds')
ORIGINAL_UPLOADS = {}
INPUT_INVENTORY = []
MISSING = {'', 'unknown', 'n/a', 'nan', 'none', 'null', 'not available'}
CITY_ALIASES = {
    'assuit':'Asyut','assiut':'Asyut','asyut':'Asyut',
    'matrouh':'Marsa Matrouh','marsa matruh':'Marsa Matrouh','marsa matrouh':'Marsa Matrouh',
    'new cairo':'New Cairo','6th of october':'6th of October',
    'as suways':'Suez','nuweiba`':'Nuweiba','faiyum':'Fayoum',
    'sharm el sheikh':'Sharm El Sheikh','sharm el-sheikh':'Sharm El Sheikh',
    'sharm ash shaykh':'Sharm El Sheikh',
    'cairo':'Cairo','giza':'Giza','luxor':'Luxor','aswan':'Aswan','alexandria':'Alexandria',
    'القاهرة':'Cairo','الجيزة':'Giza','الأقصر':'Luxor','الاقصر':'Luxor','أسوان':'Aswan',
    'اسوان':'Aswan','الإسكندرية':'Alexandria','الاسكندرية':'Alexandria',
    'الغردقة':'Hurghada','شرم الشيخ':'Sharm El Sheikh','مرسى مطروح':'Marsa Matrouh',
    'السويس':'Suez','أسيوط':'Asyut','اسيوط':'Asyut','الفيوم':'Fayoum',
    'سيوة':'Siwa','دهب':'Dahab','نويبع':'Nuweiba','قنا':'Qena','سوهاج':'Sohag',
}

def text(v):
    if v is None:return ''
    s=html.unescape(unicodedata.normalize('NFC',str(v))).replace('\xa0',' ')
    s=re.sub(r'[\u200b-\u200f\u202a-\u202e\ufeff]','',s)
    s=re.sub(r'[ \t]+',' ',s)
    return s.strip()

def num(v):
    s=text(v).replace(',','')
    if s.casefold() in MISSING:return None
    try:
        n=float(s)
        if not math.isfinite(n):return None
        return int(n) if n.is_integer() else n
    except (ValueError,TypeError):return None

def boolval(v):
    s=text(v).lower()
    if s in {'true','yes','1'}:return True
    if s in {'false','no','0'}:return False
    return None

def jsonval(x):return json.dumps(x,ensure_ascii=False,sort_keys=isinstance(x,dict),separators=(',',':'),allow_nan=False)

def issue(table,ident,field,code,detail,severity='review'):
    ISSUES.append(dict(table=table,record_id=str(ident),field=field,code=code,severity=severity,detail=detail))

def change(table,ident,field,old,new,reason):
    if old!=new:
        AUDIT.append(dict(table=table,record_id=str(ident),field=field,old_value=jsonval(old),new_value=jsonval(new),reason=reason))
    return new

def put(row,field,value,table,ident,reason):
    old=row.get(field)
    row[field]=change(table,ident,field,old,value,reason)

def read_csv(path):
    with open(path,encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))

def load_original_uploads(folder):
    definitions={
      'Egypt_Hotels.csv':('hotels','hotel_id',{}),
      'Egypt_Attractions.csv':('attractions','place_id',{}),
      'Egypt_Food_Recipe_Data.csv':('recipes','Recipe_ID',{'Recipe_ID':'recipe_id','Recipe Title':'title','Description':'description','Ingredients':'ingredients','Instructions':'instructions','Serve':'serving_suggestions','Categories':'categories','Min_EGP_Price':'min_price_egp','Max_EGP_Price':'max_price_egp'}),
      'Egyptian_Restaurants.csv':('restaurants','Restaurant ID',{'Restaurant ID':'restaurant_id','Restaurant Name':'name','Category':'category','City':'city','Area':'area','Longitude':'longitude','Latitude':'latitude','Image':'image_url','Min Price':'min_price_egp','Max Price':'max_price_egp'})}
    for filename,(table,idcol,mapping) in definitions.items():
        p=folder/filename
        if not p.exists():continue
        raw=p.read_bytes()
        try:content=raw.decode('utf-8-sig');encoding='utf-8-sig'
        except UnicodeDecodeError:content=raw.decode('cp1252');encoding='cp1252'
        rows=list(csv.DictReader(io.StringIO(content)))
        valid=[r for r in rows if text(r.get(idcol))]
        ORIGINAL_UPLOADS[table]={text(r[idcol]):{mapping.get(k,k):text(v) for k,v in r.items()} for r in valid}
        INPUT_INVENTORY.append({'file':filename,'encoding':encoding,'physical_data_rows':len(rows),'nonempty_records':len(valid),'empty_rows':len(rows)-len(valid),'sha256':hashlib.sha256(raw).hexdigest(),'handling':'reconciled_by_id_with_latest_archive_not_added_as_new_places'})

def clean_rows(path,table,idcol):
    rows=read_csv(path)
    for row in rows:
        ident=row[idcol]
        for k,v in list(row.items()):
            put(row,k,text(v),table,ident,'unicode_html_and_outer_whitespace_normalization')
            earlier=ORIGINAL_UPLOADS.get(table,{}).get(ident,{}).get(k)
            if earlier and damaged(row[k]) and not damaged(earlier):
                put(row,k,earlier,table,ident,'recover_undamaged_text_from_correctly_decoded_original_upload')
        if table=='recipes' and ident in ORIGINAL_UPLOADS.get(table,{}) and not ORIGINAL_UPLOADS[table][ident].get('serving_suggestions'):
            put(row,'serving_suggestions','',table,ident,'undo_unverified_fill_absent_from_original_source')
    return rows

def save_csv(relative,rows,fields=None):
    rows=list(rows)
    if fields is None:fields=list(dict.fromkeys(k for row in rows for k in row))
    target=OUT/relative
    target.parent.mkdir(parents=True,exist_ok=True)
    with open(target,'w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=fields,extrasaction='raise')
        w.writeheader()
        for row in rows:
            w.writerow({k:(jsonval(v) if isinstance(v,(list,dict)) else str(v).lower() if isinstance(v,bool) else v) for k,v in row.items()})
    TABLES[relative]={'rows':len(rows),'columns':fields}
    for field in fields:
        if any(isinstance(r.get(field),(list,dict)) for r in rows):JSON_COLUMNS[relative].add(field)

def city(v):
    s=text(v)
    if s.casefold() in MISSING or '?' in s or '\ufffd' in s:return None
    return CITY_ALIASES.get(s.casefold(),s)

def normname(s):
    s=text(s).casefold()
    s=''.join(c for c in unicodedata.normalize('NFKD',s) if not unicodedata.combining(c))
    s=s.translate(str.maketrans({'أ':'ا','إ':'ا','آ':'ا','ى':'ي','ة':'ه','ؤ':'و','ئ':'ي'}))
    return re.sub(r'[^\w]+',' ',s,flags=re.UNICODE).strip()

def slug(s):return re.sub(r'[^a-z0-9]+','_',str(s).lower()).strip('_')

def damaged(s):return bool(re.search(r'\?{2,}|\w\?\w|\ufffd|Ã.|Â.|Ø.|Ù.',text(s)))

def safe_text(v,table,ident,field):
    s=text(v)
    fixes={'Ipet?Sut':'Ipet-Sut','world?famous':'world-famous','open?air':'open-air','al?Bahr':'al-Bahr','al?Ahmar':'al-Ahmar','asolas(?????)':'as olas (taro)'}
    for a,b in fixes.items():s=s.replace(a,b)
    # Never guess lost alphabetic characters. The source byte strings remain in original/.
    if damaged(s):
        issue(table,ident,field,'damaged_text','Original text preserved; undecodable token omitted from model-facing text.')
        s=re.sub(r'\S*\?{2,}\S*|\S*\w\?\w\S*|\S*\ufffd\S*','',s)
        s=re.sub(r'\(\s*\)','',s)
        s=text(s)
    return s

def url_ok(v):return bool(re.fullmatch(r'https?://[^\s]+',text(v)))

def provenance(row,source_file,source_url=None):
    row.update(source_dataset='travora_user_upload',source_file=source_file,source_url=source_url,
               processed_at=NOW,source_observed_at=None,last_verified_at=None,
               verification_status='source_supplied_not_independently_verified')

def dedup_list(items):
    seen=set();out=[]
    for item in items:
        key=jsonval(item)
        if key not in seen:out.append(item);seen.add(key)
    return out

def parse_json(v,table,ident,field,expected=list):
    s=text(v)
    if s.lower() in MISSING:return expected()
    try:x=json.loads(s)
    except json.JSONDecodeError:
        if field=='images' and re.fullmatch(r'\["https?://[^"\s]+\]',s):
            x=[s[2:-1]]
            change(table,ident,field,v,jsonval(x),'repaired_missing_closing_quote_in_single_image_json')
        else:
            issue(table,ident,field,'invalid_json','Value preserved in original; active field replaced with empty container.')
            return expected()
    if not isinstance(x,expected):
        issue(table,ident,field,'wrong_json_type','Expected '+expected.__name__)
        return expected()
    return x

def deep_clean(v):
    if isinstance(v,str):return text(v)
    if isinstance(v,list):return [deep_clean(x) for x in v]
    if isinstance(v,dict):return {k:deep_clean(x) for k,x in v.items()}
    return v

def clean_hotels():
    table='hotels';rows=clean_rows(SOURCE/'hotels/Egypt_Hotels_Ready.csv',table,'hotel_id')
    for r in rows:
        i=r['hotel_id']
        for c in ['latitude','longitude','number_of_reviews','review_score','min_egp_price_per_night','max_egp_price_per_night']:
            put(r,c,num(r[c]),table,i,'numeric_type')
        r['metro_railway_access']=boolval(r['metro_railway_access'])
        r['metro_railway_access_status']='unverified_source_claim'
        for c in ['images','availability','house_rules','most_popular_facilities','manager_language_spoken']:
            original=r[c];x=deep_clean(parse_json(original,table,i,c))
            if c=='manager_language_spoken':x=dedup_list([text(z).strip(',; ') for z in x if text(z).strip(',; ')])
            if c=='most_popular_facilities':
                x=dedup_list([z for z in x if not re.match(r'^See all \d+ facilit',str(z),re.I)])
            if c=='images':
                bad=[z for z in x if not url_ok(z)]
                if bad:issue(table,i,c,'invalid_image_urls','Dropped '+str(len(bad))+' syntactically invalid URL(s).')
                x=[z for z in x if url_ok(z)]
            # Room descriptions can represent distinct offers; only identical encoded objects are collapsed.
            x=dedup_list(x)
            put(r,c,x,table,i,'json_container_and_element_normalization')
        p=deep_clean(parse_json(r['popular_facilities'],table,i,'popular_facilities',dict))
        p={k:v for k,v in p.items() if v is not None}
        put(r,'popular_facilities',p,table,i,'remove_null_only_dictionary_entries')
        r['popular_facilities_status']='not_provided' if not p else 'source_supplied'
        r['manager_language_spoken_status']='not_provided' if not r['manager_language_spoken'] else 'source_supplied'
        r['property_highlights']='. '.join(r['most_popular_facilities'])
        r['property_highlights_is_derived']=True
        r['reported_review_score']=r['review_score']
        if r['number_of_reviews']==0:
            put(r,'review_score',None,table,i,'no_reviews_is_unrated_not_zero_or_imputed_mean')
        r['is_rated']=r['review_score'] is not None
        lo,hi=r['min_egp_price_per_night'],r['max_egp_price_per_night']
        r['price_status']='undated_source_range'
        if lo is not None and hi is not None and lo>hi:
            put(r,'min_egp_price_per_night',hi,table,i,'sort_two_reported_endpoints_no_external_price_verification')
            put(r,'max_egp_price_per_night',lo,table,i,'sort_two_reported_endpoints_no_external_price_verification')
            r['price_status']='endpoints_reordered_unverified'
            issue(table,i,'price','reversed_original_range','Sorted reported endpoints. Actual prices still need verification.')
        r['price_currency']='EGP';r['price_as_of']=None
        r['city_raw']=r['city'];put(r,'city',city(r['city']),table,i,'normalize_known_city_alias_or_mark_unknown')
        if not r['city']:issue(table,i,'city','missing_or_corrupted_city','No city invented from an unverified name.')
        for c in ['title','location','description']:put(r,c,safe_text(r[c],table,i,c),table,i,'repair_or_omit_damaged_tokens')
        r['image_verification_status']='url_syntax_only_not_fetched'
        provenance(r,'hotels/Egypt_Hotels_Ready.csv',r['url'])
    save_csv('cleaned/hotels.csv',rows)
    return rows

def attraction_category(name,raw):
    s=(name+' '+raw).lower()
    if 'museum' in s:return 'museum'
    if 'mosque' in s or 'madrasa' in s:return 'mosque'
    if 'monastery' in s:return 'monastery'
    if 'church' in s:return 'church'
    if 'palace' in s:return 'palace'
    if 'citadel' in s or 'fort' in s:return 'fort'
    if 'pyramid' in s:return 'pyramid'
    if 'tomb' in s or 'cemetery' in s or 'catacomb' in s:return 'tomb'
    if 'temple' in s:return 'temple'
    if 'island' in s:return 'island'
    if 'street' in s or 'house' in s or 'wikala' in s or 'sabil' in s or 'bab ' in s:return 'heritage_site'
    return 'archaeological_site'

def clock(s):
    return datetime.strptime(s.strip().upper(),'%I:%M %p').strftime('%H:%M')

def hours_entry(raw,season,shift,days,place_id):
    r={'place_id':place_id,'season':season,'shift':shift,'days_of_week':days,'status':None,'opens_at':None,'last_entry_at':None,'closes_at':None,'is_24_hours':False,'time_zone':'Africa/Cairo','source_text':raw,'verified_at':None}
    if not raw or raw in {'0','0.0'}:r['status']='not_applicable';return r
    if raw.lower()=='closed':r['status']='closed';return r
    if raw.lower()=='24 hours daily':r['status']='reported_24_hours';r['is_24_hours']=True;return r
    ts=re.findall(r'\d{1,2}:\d{2}\s*[ap]m',raw,re.I)
    if len(ts)==2:
        r['status']='reported_open';r['opens_at']=clock(ts[0])
        r['last_entry_at' if re.search('last entry',raw,re.I) else 'closes_at']=clock(ts[1])
    else:r['status']='unparsed';issue('attractions',place_id,'hours','unparsed_hours',raw)
    return r

def clean_attractions():
    table='attractions';rows=clean_rows(SOURCE/'attractions/Egypt_Attractions_Cleaned.csv',table,'place_id');schedules=[];prices=[]
    wdays=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
    suspect_images={'EAS_003','EAS_009','EAS_017','EAS_039','EM_020','EM_025','EM_035','EM_036'}
    overrides={
        'EM_002':('Sharm El Sheikh','https://egymonuments.gov.eg/en/museums/sharm-al-sheikh-museum'),
        'EM_003':('Hurghada','https://egymonuments.gov.eg/en/museums/hurghada-museum'),
        'EM_026':('Suez','https://egymonuments.gov.eg/en/museums/the-national-museum-of-suez'),
        'EC_003':('Cairo',None),
    }
    for r in rows:
        i=r['place_id']
        for c in list(r):
            if c in ['latitude','longitude','explore_duration_min'] or c.endswith('_price_egp'):
                r[c]=num(r[c])
        r['category_raw']=r['category'];r['category']=attraction_category(r['place_name'],r['category'])
        r['category_method']='rule_based_mapping_not_training_label'
        r['city_raw']=r['city'];r['normalized_city_raw']=r['normalized_city']
        nc=city(r['normalized_city'])
        if nc=='Valley of the Kings':nc='Luxor'
        if nc=='Beni Hasan':nc='Minya'
        if nc=='Salah al-Din Square':nc='Cairo'
        source_url=None
        if i in overrides:nc,source_url=overrides[i]
        put(r,'city',nc,table,i,'locality_alias_or_explicit_museum_city_correction')
        r['normalized_city']=nc
        # Conflicting place identity: keep record but prevent misleading prose/image from entering features.
        if i=='EAS_039':
            put(r,'description',None,table,i,'description_is_copied_from_tomb_of_seti_i_and_conflicts_with_temple_title')
            issue(table,i,'description','place_identity_conflict','Temple title, tomb description and Abydos image conflict. Resolve source before using record.','critical')
        else:put(r,'description',safe_text(r['description'],table,i,'description'),table,i,'repair_or_omit_damaged_tokens')
        r['image_url_original']=r.pop('Image_url')
        r['image_url']=r['image_url_original']
        r['image_verification_status']='url_syntax_only_not_fetched'
        if i in suspect_images:
            r['image_url']=None;r['image_verification_status']='withheld_content_mismatch_needs_review'
            issue(table,i,'image_url','suspected_wrong_image','Original URL retained separately; unsuitable image withheld.')
        r['combined_text']='; '.join([f'Name: {r["place_name"]}',f'Category: {r["category"]}',f'City: {nc or ""}',f'Description: {r["description"] or ""}'])
        ds=[]
        for n in [1,2]:
            raw=r[f'opening_days_{n}'];days=wdays[:] if raw=='All Days' else [d for d in wdays if d.lower() in raw.lower()]
            ds.append(days);r[f'opening_days_{n}']=days
        for season in ['summer','winter','ramadan','other_days']:
            for shift in ['day','night']:
                c=f'{season}_opening_hours_{shift}_shift' if season!='other_days' else f'opening_hours_{shift}_shift'
                schedules.append(hours_entry(r[c],season,shift,ds[1 if season=='other_days' else 0],i))
                if r[c] in {'0','0.0'}:put(r,c,None,table,i,'zero_placeholder_means_no_other_schedule')
        no_inclusive='no inclusive' in r['inclusive_ticket_access'].lower()
        no_event='no event' in r['special_event_name'].lower()
        for c in [k for k in r if k.endswith('_price_egp')]:
            v=r[c];status='undated_reported_price'
            if (c.startswith('inclusive_ticket_') and no_inclusive) or (c.startswith('special_event_') and no_event):
                put(r,c,None,table,i,'price_not_applicable_without_ticket_or_event');status='not_applicable'
            elif c.startswith('garage_') and v==0:
                put(r,c,None,table,i,'zero_garage_price_cannot_distinguish_free_from_unavailable');status='unknown_zero_semantics'
            elif v==0:
                put(r,c,None,table,i,'zero_ticket_price_requires_confirmation');status='unknown_zero_semantics'
            prices.append({'place_id':i,'price_field':c,'amount_egp':r[c],'reported_amount_egp':v,'status':status,'verified_at':None})
        provenance(r,'attractions/Egypt_Attractions_Cleaned.csv',source_url)
        if source_url:r['city_verification_source']=source_url
    save_csv('cleaned/attractions.csv',rows)
    save_csv('cleaned/attraction_opening_hours.csv',schedules)
    save_csv('cleaned/attraction_prices.csv',prices)
    return rows

def clean_recipes():
    table='recipes';rows=clean_rows(SOURCE/'recipes/Egypt_Food_Ready.csv',table,'recipe_id')
    for r in rows:
        i=r['recipe_id']
        r['title_original']=r['title'];r['image_url_original']=r['image_url']
        if i=='ER_057':
            put(r,'title','Egyptian Ful Mudammas | Fava Beans',table,i,'title_reconstructed_from_consistent_description_ingredients_instructions')
            put(r,'image_url',None,table,i,'sahleb_image_conflicts_with_fava_bean_recipe')
            issue(table,i,'image_url','missing_correct_image','Incorrect sahleb image withheld; replacement not invented.')
        for c in ['title','description','ingredients','instructions','serving_suggestions']:
            put(r,c,safe_text(r[c],table,i,c),table,i,'text_normalization')
        r['ingredients']=dedup_list([text(s) for s in r['ingredients'].split('|') if text(s)])
        r['instructions']=[text(s) for s in r['instructions'].split('|') if text(s)]
        r['serving_suggestions']=[text(s) for s in r['serving_suggestions'].split('|') if text(s)]
        r['categories_original']=r['categories'];r['categories']=sorted(set(text(x).casefold() for x in r['categories'].split(',') if text(x)))
        cats=set(r['categories'])
        r['category_group']='drink' if any('drink' in c or c=='tea' for c in cats) else 'dessert' if 'desserts' in cats else 'soup' if 'soup' in cats else 'side' if 'sides' in cats or 'salad' in cats else 'main_dish'
        r['category_group_method']='rule_based_not_ground_truth'
        r['reported_vegan_tag']='vegan' in cats;r['dietary_safety_verified']=False
        r['min_price_egp']=num(r['min_price_egp']);r['max_price_egp']=num(r['max_price_egp'])
        r['price_status']='undated_source_range_portion_unspecified';r['price_as_of']=None
        r['image_verification_status']='withheld_wrong_image' if i=='ER_057' else 'url_syntax_only_not_fetched'
        r['serving_suggestions_origin']='not_provided_original_missing' if not r['serving_suggestions'] else 'source_supplied'
        provenance(r,'recipes/Egypt_Food_Ready.csv')
    save_csv('cleaned/recipes.csv',rows)
    return rows

def clean_restaurants():
    table='restaurants';rows=clean_rows(SOURCE/'restaurants/Egyptian_Restaurants_Ready.csv',table,'restaurant_id')
    counts=Counter((r['name'],r['city'],r['area']) for r in rows)
    for r in rows:
        i=r['restaurant_id']
        r['city']=city(r['city']);r['category_original']=r['category'];r['category']=slug(r['category']).replace('italian_food','italian')
        for c in ['latitude','longitude','min_price_egp','max_price_egp']:r[c]=num(r[c])
        key=(r['name'],r['city'],r['area'])
        # Keep all branches: matching name/area does not establish duplicate physical premises.
        r['branch_group_id']='BR_'+hashlib.sha256('|'.join(key).encode()).hexdigest()[:12]
        r['branch_identity_status']='unverified_coordinates_and_branch_identity'
        r['brand_group_id']='BRAND_'+hashlib.sha256(normname(r['name']).encode()).hexdigest()[:12]
        r['price_status']='undated_source_range_portion_unspecified';r['price_as_of']=None
        r['image_verification_status']='url_syntax_only_not_fetched'
        provenance(r,'restaurants/Egyptian_Restaurants_Ready.csv')
        issue(table,i,'branch_identity','branch_verification_needed','No branch address/source is supplied. Different coordinates retained; no arbitrary branch deletion.')
    save_csv('cleaned/restaurants.csv',rows)
    return rows

def clean_religious():
    table='religious';rows=clean_rows(SOURCE/'religious_data/Egypt_Religious_Tourism.csv',table,'site_id');unverified=[]
    assumed=['historical_significance','pilgrimage_site','architectural_style','avg_visit_duration_min','best_time_to_visit','entrance_fee_type','accessibility_friendly','denomination']
    for r in rows:
        i=r['site_id'];r['site_name_original']=r['site_name']
        r['religion_original']=r['religion']
        for c in ['latitude','longitude']:r[c]=num(r[c])
        for c in assumed:
            unverified.append({'site_id':i,'field':c,'reported_value':r[c],'status':'unverified_enrichment_excluded_from_training_labels'})
            put(r,c,None,table,i,'source_has_no_field_level_evidence_do_not_promote_rule_values_to_facts')
        if r['site_name']=='Unnamed Religious Site':
            put(r,'site_name',None,table,i,'placeholder_is_missing_name')
        r['site_type_original']=r['site_type'];r['site_type']=slug(r['site_type'])
        if r['religion']=='Christianity' and r['site_type']=='mosque':
            put(r,'site_type',None,table,i,'religion_site_type_conflict_requires_source')
            issue(table,i,'site_type','classification_conflict','Christianity paired with Mosque in source.','critical')
        r['religion_status']='unverified_source_tag'
        r['region_status']='coarse_source_region_not_administrative_boundary'
        provenance(r,'religious_data/Egypt_Religious_Tourism.csv')
        r['original_source']=r.pop('source')
    save_csv('review/religious_unverified_attributes.csv',unverified)
    return rows

def clean_users():
    rows=clean_rows(SOURCE/'religious_data/users_profiles.csv','users','user_id')
    for r in rows:
        r['preferred_religion_original']=r['preferred_religion'];r['interest_type']=slug(r['interest_type'])
        if r['preferred_religion']=='Heritage':
            r['preferred_religion']=None;r['religion_filter_mode']='any';r['interests']=['heritage',r['interest_type']]
        elif r['preferred_religion']=='All':
            r['preferred_religion']=None;r['religion_filter_mode']='any';r['interests']=[r['interest_type']]
        else:r['religion_filter_mode']='specific';r['interests']=[r['interest_type']]
        r['region_filter_mode']='any' if r['preferred_region']=='All' else 'specific'
        if r['preferred_region']=='All':r['preferred_region']=None
        r['max_visit_duration_min']=num(r['max_visit_duration_min']);r['pilgrimage_interest']=boolval(r['pilgrimage_interest'])
        r['profile_origin']='supplied_example_no_behavioral_evidence';r['use_as_real_training_feedback']=False
    save_csv('examples/supplied_user_profiles_normalized.csv',rows)
    return rows

def range_numbers(v):
    s=text(v)
    if s.lower().startswith('n/a') or not s:return (None,None)
    match=re.match(r'^(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?',s)
    if not match:return (None,None)
    a=num(match[1]);b=num(match[2]) if match[2] else a
    return (a,b)

def clean_medical():
    table='wellness';rows=clean_rows(SOURCE/'medical_data/egypt_natural_medical_tourism.csv',table,'place_id');claims=[]
    for r in rows:
        i=r['place_id']
        for c in ['description','therapy_type','treated_conditions','historical_use','safety_notes','recommended_session_duration_min','medical_supervision_available','water_temperature_c','mineral_composition']:
            claims.append({'place_id':i,'field':c,'reported_text':r[c],'evidence_status':'unverified_source_claim','source_url':None,'reviewed_by_clinician':False})
        for c in ['latitude','longitude','distance_from_cairo_km']:r[c]=num(r[c])
        r['city']=city(r['city']);r['category_original']=r['category'];r['category']=slug(r['category'])
        rawtemp=r.pop('water_temperature_c');a,b=range_numbers(rawtemp)
        r['reported_temperature_min_c']=a;r['reported_temperature_max_c']=b
        r['temperature_medium']='sand' if 'sand temp' in rawtemp.lower() else 'water' if a is not None else None
        r['temperature_context']=rawtemp or None;r['temperature_status']='unverified_not_bathing_instruction'
        rawsession=r.pop('recommended_session_duration_min')
        r['reported_session_duration_min']=num(rawsession);r['session_duration_status']='unverified_not_a_recommendation'
        rawduration=r.pop('explore_duration_min');r['explore_duration_min']=num(rawduration)
        r['visit_duration_context']=rawduration
        supervised=r.pop('medical_supervision_available')
        r['reported_medical_supervision']='yes' if supervised.startswith('Yes') else 'limited' if supervised.startswith('Limited') else 'no' if supervised.startswith('No') else 'unknown'
        r['medical_supervision_verified']=False
        p=r.pop('entry_price_egp');r['entry_price_context']=p
        if re.match(r'^Free-\d+',p):a,b=0,num(re.match(r'^Free-(\d+)',p)[1])
        elif p in {'Free'}:a,b=0,0
        elif re.match(r'^\d+',p):a,b=range_numbers(p)
        else:a,b=None,None
        r['entry_min_price_egp']=a;r['entry_max_price_egp']=b;r['price_status']='undated_unverified_reported_entry_only'
        r['description']=f'Wellness tourism listing: {r["place_name_en"]}. Location reported by the source: {r["city"] or "Egypt"}. Type: {r["category"].replace("_"," ")}.'
        for c in ['therapy_type','treated_conditions','historical_use','safety_notes','mineral_composition']:r.pop(c,None)
        r['health_claims_in_separate_review_file']=True;r['clinical_recommendations_allowed']=False
        r['entity_scope']='area_or_multiple_sites' if i in {'MT002','MT003','MT005','MT006','MT007','MT010','MT011','MT012','MT013','MT014'} else 'reported_site'
        r['image_verification_status']='url_syntax_only_not_fetched'
        provenance(r,'medical_data/egypt_natural_medical_tourism.csv')
        issue(table,i,'clinical_evidence','unverified_health_claims','No evidence sources supplied. Claims archived outside model features; no treatment advice.')
    save_csv('cleaned/wellness_places.csv',rows);save_csv('review/wellness_unverified_claims.csv',claims)
    return rows

def haversine(a,b,c,d):
    a,b,c,d=map(math.radians,[a,b,c,d]);h=math.sin((c-a)/2)**2+math.cos(a)*math.cos(c)*math.sin((d-b)/2)**2
    return 6371.0088*2*math.asin(math.sqrt(min(1,max(0,h))))

def classify_osm(t):
    tour=t.get('tourism');am=t.get('amenity');hist=t.get('historic');leisure=t.get('leisure');nat=t.get('natural')
    if tour in {'hotel','hostel','guest_house','motel','apartment','chalet','camp_site','resort'}:return 'accommodation',tour
    if am in {'restaurant','cafe','fast_food','food_court','ice_cream'}:return 'food_service',am
    if am=='place_of_worship':return 'religious_site',t.get('building') if t.get('building') in {'mosque','church','cathedral','synagogue','temple','monastery'} else 'place_of_worship'
    if hist=='monastery':return 'religious_site','monastery'
    if tour in {'museum','gallery','zoo','aquarium','theme_park','attraction','viewpoint'}:return 'attraction',tour
    if hist in {'archaeological_site','castle','fort','monument','memorial','ruins','tomb','palace'}:return 'attraction',hist
    if leisure in {'park','garden','nature_reserve','water_park'}:return 'nature_recreation',leisure
    if nat in {'beach','cave_entrance','hot_spring'}:return ('wellness_site' if nat=='hot_spring' else 'nature_recreation'),nat
    if am in {'theatre','arts_centre'}:return 'culture',am
    return None,None

def osm_name(t):return text(t.get('name:en') or t.get('name') or t.get('name:ar'))

def build_osm():
    obj=json.loads((EXTERNAL/'egypt_osm_pois.json').read_text())
    stamp=obj['osm3s']['timestamp_osm_base'];rows=[];excluded=[]
    for e in obj['elements']:
        t=e.get('tags',{});typ,cat=classify_osm(t);ident=f'OSM_{e["type"]}_{e["id"]}'
        center=e.get('center',e);lat=center.get('lat');lon=center.get('lon')
        name=osm_name(t)
        reasons=[]
        if not typ:reasons.append('out_of_target_categories')
        if not name or normname(name) in {'mosque','مسجد','church','restaurant','cafe','park','حديقه','مطعم','unnamed religious site'}:reasons.append('missing_or_generic_name')
        if lat is None or lon is None:reasons.append('missing_coordinates')
        if t.get('access') in {'private','no','students;staff'}:reasons.append('restricted_access')
        if t.get('disused')=='yes' or t.get('abandoned')=='yes':reasons.append('disused_or_abandoned')
        if reasons:
            excluded.append({'record_id':ident,'name':name or None,'reason_codes':reasons,'source_url':f'https://www.openstreetmap.org/{e["type"]}/{e["id"]}'})
            continue
        descriptions=dedup_list([text(t[k]) for k in ['description:en','description','description:ar'] if t.get(k)])
        r={'record_id':ident,'osm_type':e['type'],'osm_id':str(e['id']),'name':name,'name_ar':text(t.get('name:ar')) or (text(t.get('name')) if re.search('[\u0600-\u06ff]',t.get('name','')) else None),'name_en':text(t.get('name:en')) or None,
           'entity_type':typ,'category':cat,'category_method':'mapped_osm_tags','latitude':lat,'longitude':lon,
           'coordinate_method':'mapped_node' if e['type']=='node' else 'bounding_box_center_not_entrance',
           'city':city(t.get('addr:city')),'address':text(' '.join(t.get(k,'') for k in ['addr:housenumber','addr:street','addr:suburb','addr:city'])) or None,
           'country_code':'EG','country_selection_method':'OSM_Egypt_country_area_query',
           'description':'\n'.join(descriptions) or None,'cuisines':t.get('cuisine','').split(';') if t.get('cuisine') else [],
           'opening_hours_osm':t.get('opening_hours'),'wheelchair':t.get('wheelchair'),'access':t.get('access'),
           'religion':t.get('religion'),'denomination':t.get('denomination'),'fee':t.get('fee'),'charge_text':t.get('charge'),
           'website':t.get('website') or t.get('contact:website'),'wikidata_id':t.get('wikidata'),'wikipedia':t.get('wikipedia'),
           'image_reference':t.get('image') or t.get('wikimedia_commons'),'stars_reported':t.get('stars'),
           'source_url':f'https://www.openstreetmap.org/{e["type"]}/{e["id"]}','source_dataset':'OpenStreetMap','source_license':'ODbL-1.0','source_snapshot_at':stamp,'retrieved_at':NOW,'last_verified_at':None,'verification_status':'retrieved_from_OSM_not_independently_verified','raw_tags':t}
        rows.append(r)
    save_csv('expanded/osm_places.csv',rows)
    save_csv('review/osm_excluded_records.csv',excluded)
    localities=[]
    loc=json.loads((EXTERNAL/'egypt_osm_localities.json').read_text())
    for e in loc['elements']:
        t=e.get('tags',{});name=osm_name(t)
        if not name:continue
        localities.append({'locality_id':f'OSM_node_{e["id"]}','name':name,'name_ar':t.get('name:ar') or (t.get('name') if re.search('[\u0600-\u06ff]',t.get('name','')) else None),'name_en':t.get('name:en'),'type':t.get('place'),'latitude':e['lat'],'longitude':e['lon'],'source_url':f'https://www.openstreetmap.org/node/{e["id"]}','source_snapshot_at':loc['osm3s']['timestamp_osm_base']})
    save_csv('expanded/egypt_localities.csv',localities)
    return rows,localities,obj,excluded

def enrich_religious(rows,osm_obj):
    bynum=defaultdict(list)
    for e in osm_obj['elements']:bynum[str(e['id'])].append(e)
    for r in rows:
        i=r['site_id'];r['matched_osm_record_id']=None
        if not i.startswith('OSM_'):continue
        es=bynum.get(i.split('_',1)[1],[])
        close=[]
        for e in es:
            p=e.get('center',e)
            if 'lat' in p and haversine(r['latitude'],r['longitude'],p['lat'],p['lon'])<0.2:close.append(e)
        if len(close)!=1:continue
        e=close[0];t=e.get('tags',{});p=e.get('center',e)
        if t.get('amenity')!='place_of_worship' and t.get('historic')!='monastery':continue
        r['matched_osm_record_id']=f'OSM_{e["type"]}_{e["id"]}'
        r['source_url']=f'https://www.openstreetmap.org/{e["type"]}/{e["id"]}'
        r['source_observed_at']=osm_obj['osm3s']['timestamp_osm_base']
        r['verification_status']='identity_matched_to_current_osm_tag_not_field_verified'
        if osm_name(t):put(r,'site_name',osm_name(t),'religious',i,'refresh_name_from_matching_osm_object')
        if t.get('religion'):put(r,'religion',t['religion'],'religious',i,'refresh_religion_from_matching_osm_tag')
        put(r,'site_type',classify_osm(t)[1],'religious',i,'refresh_site_type_from_explicit_osm_building_or_worship_tag')
        if t.get('denomination'):r['denomination']=t['denomination']
        if t.get('wheelchair') in {'yes','no'}:r['accessibility_friendly']=t['wheelchair']=='yes'
        r['accessibility_source']='OSM_wheelchair_tag' if r['accessibility_friendly'] is not None else None
        r['religion_status']='OSM_tag_not_independent_confirmation'
    aliases={'islam':'muslim','christianity':'christian','judaism':'jewish','unknown':None}
    for r in rows:
        value=text(r['religion']).lower()
        put(r,'religion',aliases.get(value,value or None),'religious',r['site_id'],'normalize_religion_vocabulary_without_inference')
    save_csv('cleaned/religious_sites.csv',rows)
    features=[]
    for r in rows:
        features.append({'type':'Feature','id':r['site_id'],'geometry':{'type':'Point','coordinates':[r['longitude'],r['latitude']]},'properties':r})
    (OUT/'cleaned/religious_sites.geojson').write_text(jsonval({'type':'FeatureCollection','features':features}),encoding='utf-8')

def item(ident,name,typ,cat,lat,lon,description,source_dataset,source_url,**extra):
    r={'item_id':ident,'name':name,'name_ar':None,'name_en':None,'entity_type':typ,'category':cat,'city':None,'latitude':lat,'longitude':lon,'description':description,'source_dataset':source_dataset,'source_url':source_url,'source_snapshot_at':None,'last_verified_at':None,'verification_status':'not_independently_verified','use_for_content_recommendation':True,'exclusion_reason':None,'source_record_ids':[ident],'cuisines':[],'opening_hours_osm':None,'access':None,'wheelchair':None,'record_granularity':'source_listing'}
    r.update(extra)
    return r

def build_catalog(a,h,food,rest,rel,well,osm,localities):
    items=[];links=[];osm_byid={r['record_id']:r for r in osm}
    for r in a:
        i='TRV_ATTR_'+r['place_id']
        items.append(item(i,r['place_name'],'attraction',r['category'],r['latitude'],r['longitude'],r['description'],'travora_attractions',r.get('source_url'),city=r['city'],use_for_content_recommendation=r['place_id']!='EAS_039',exclusion_reason='unresolved_place_identity' if r['place_id']=='EAS_039' else None))
    for r in h:
        items.append(item('TRV_HOTEL_'+r['hotel_id'],r['title'],'accommodation','lodging',r['latitude'],r['longitude'],r['description'],'travora_hotels',r['url'],city=r['city']))
    for r in rest:
        items.append(item('TRV_REST_'+r['restaurant_id'],r['name'],'food_service',r['category'],r['latitude'],r['longitude'],None,'travora_restaurants',None,city=r['city'],use_for_content_recommendation=False,exclusion_reason='branch_coordinates_unverified',brand_group_id=r['brand_group_id']))
    rel_links=defaultdict(list)
    for r in rel:
        old='TRV_REL_'+r['site_id'];matched=r.get('matched_osm_record_id')
        if matched in osm_byid:
            rel_links[matched].append(old)
            links.append({'source_record_id':old,'canonical_item_id':matched,'match_method':'same_osm_numeric_id_unique_type_and_within_200m'})
            continue
        known=bool(r['site_name']) and bool(r['site_type']) and normname(r['site_name']) not in {'مسجد','mosque','church'}
        items.append(item(old,r['site_name'],'religious_site',r['site_type'],r['latitude'],r['longitude'],None,'travora_religious',r.get('source_url'),use_for_content_recommendation=known,exclusion_reason=None if known else 'missing_or_generic_name',religion=r['religion']))
    for r in well:
        items.append(item('TRV_WELL_'+r['place_id'],r['place_name_en'],'wellness_site',r['category'],r['latitude'],r['longitude'],r['description'],'travora_wellness',None,city=r['city'],name_ar=r['place_name_ar'],name_en=r['place_name_en'],use_for_content_recommendation=False,exclusion_reason='clinical_or_place_scope_review_needed',record_granularity=r['entity_scope']))
    for r in osm:
        i=r['record_id'];ids=[i]+rel_links.get(i,[])
        items.append(item(i,r['name'],r['entity_type'],r['category'],r['latitude'],r['longitude'],r['description'],'OpenStreetMap',r['source_url'],city=r['city'],name_ar=r['name_ar'],name_en=r['name_en'],source_record_ids=ids,cuisines=r['cuisines'],opening_hours_osm=r['opening_hours_osm'],access=r['access'],wheelchair=r['wheelchair'],source_snapshot_at=r['source_snapshot_at'],religion=r['religion'],coordinate_method=r['coordinate_method'],wikidata_id=r['wikidata_id']))
    # Nearest named locality is a search aid, not a reverse-geocoded administrative city.
    for r in items:
        distances=[haversine(r['latitude'],r['longitude'],p['latitude'],p['longitude']) for p in localities]
        n=min(range(len(distances)),key=distances.__getitem__);p=localities[n]
        r['nearest_locality_id']=p['locality_id'];r['nearest_locality']=p['name'];r['nearest_locality_distance_km']=round(distances[n],3)
        r['nearest_locality_method']='great_circle_nearest_OSM_city_or_town_not_city_membership'
        r['retrieved_or_processed_at']=NOW
    # Candidate entity groups. No unconfirmed same-name branch is silently deleted.
    parent={r['item_id']:r['item_id'] for r in items}
    def root(x):
        while parent[x]!=x:parent[x]=parent[parent[x]];x=parent[x]
        return x
    def union(x,y):
        x,y=root(x),root(y)
        if x!=y:parent[max(x,y)]=min(x,y)
    candidate=[];byname=defaultdict(list);bycoord=defaultdict(list);bywiki=defaultdict(list)
    for r in items:
        for name in set(normname(x) for x in [r['name'],r.get('name_ar'),r.get('name_en')] if x):byname[name].append(r)
        bycoord[(round(r['latitude'],6),round(r['longitude'],6),r['entity_type'])].append(r)
        if r.get('wikidata_id'):bywiki[r['wikidata_id']].append(r)
    seen=set()
    def record_pair(x,y,method,d):
        pair=tuple(sorted([x['item_id'],y['item_id']]))
        if pair in seen or pair[0]==pair[1]:return
        seen.add(pair);union(*pair)
        candidate.append({'item_id_a':pair[0],'item_id_b':pair[1],'reason':method,'distance_m':round(d*1000,2),'action':'review_before_merge_same_split_group'})
    for name,rs in byname.items():
        if len(rs)>100:continue
        for ix,x in enumerate(rs):
            for y in rs[ix+1:]:
                if x['entity_type']!=y['entity_type']:continue
                d=haversine(x['latitude'],x['longitude'],y['latitude'],y['longitude'])
                if d<=.15:record_pair(x,y,'same_normalized_name_within_150m',d)
    for rs in list(bycoord.values())+list(bywiki.values()):
        for x,y in zip(rs,rs[1:]):record_pair(x,y,'shared_coordinate_or_wikidata_requires_review',haversine(x['latitude'],x['longitude'],y['latitude'],y['longitude']))
    groupcounts=Counter(root(r['item_id']) for r in items)
    grouped=defaultdict(list)
    for r in items:grouped[root(r['item_id'])].append(r)
    chosen={}
    for r in sorted(items,key=lambda r:(bool(r['description']),r['source_dataset']=='OpenStreetMap'),reverse=True):
        g=root(r['item_id'])
        if r['use_for_content_recommendation'] and g not in chosen:chosen[g]=r['item_id']
    for r in items:
        g=root(r['item_id']);r['entity_group_id']='EG_'+hashlib.sha256(g.encode()).hexdigest()[:16]
        own={normname(v) for v in [r['name'],r.get('name_ar'),r.get('name_en')] if v}
        aliases=[v for v in [r['name'],r.get('name_ar'),r.get('name_en')] if v]
        alias_sources=[]
        for other in grouped[g]:
            othernames=[v for v in [other['name'],other.get('name_ar'),other.get('name_en')] if v]
            if own.intersection(normname(v) for v in othernames) and haversine(r['latitude'],r['longitude'],other['latitude'],other['longitude'])<=.15:
                aliases.extend(othernames)
                if other.get('source_url'):alias_sources.append(other['source_url'])
        r['name_aliases']=dedup_list(aliases)
        r['alias_source_urls']=dedup_list(alias_sources)
        r['name_alias_method']='source_names_same_normalized_name_within_150m_candidate_match_not_new_translation'
        r['possible_duplicate_count']=groupcounts[g];r['is_group_representative']=chosen.get(g)==r['item_id']
        r['split_group_id']=r.get('brand_group_id') or r['entity_group_id']
        r['content_text']='; '.join(f'{k}: {v}' for k,v in [('name',r['name']),('name_ar',r['name_ar']),('aliases',' | '.join(r['name_aliases'])),('type',r['entity_type']),('category',r['category']),('city',r['city']),('cuisine',', '.join(r['cuisines'])),('description',r['description'])] if v)
        # Names and category statements aid retrieval; derived category fields are NOT labels for evaluation.
    save_csv('catalog/places.csv',items)
    save_csv('catalog/source_record_links.csv',links,['source_record_id','canonical_item_id','match_method'])
    save_csv('review/possible_duplicate_entities.csv',candidate,['item_id_a','item_id_b','reason','distance_m','action'])
    model=[]
    for r in items:
        if not r['use_for_content_recommendation'] or not r['is_group_representative']:continue
        if not r['name'] or damaged(r['content_text']):continue
        model.append({k:r.get(k) for k in ['item_id','entity_group_id','split_group_id','name','name_ar','name_en','name_aliases','alias_source_urls','entity_type','category','city','nearest_locality','nearest_locality_distance_km','latitude','longitude','content_text','source_url','source_dataset']})
    save_csv('model_input/places_content.csv',model)
    docs=[{'document_id':r['item_id'],'text':r['content_text'],'metadata':{k:v for k,v in r.items() if k not in {'content_text','item_id'}}} for r in model]
    for r in food:
        docs.append({'document_id':'TRV_RECIPE_'+r['recipe_id'],'text':r['title']+'\n'+r['description']+'\nIngredients: '+'; '.join(r['ingredients']),'metadata':{'entity_type':'recipe','source_dataset':'travora_recipes','verification_status':'not_independently_verified'}})
    (OUT/'model_input/documents.jsonl').write_text(''.join(jsonval(d)+'\n' for d in docs),encoding='utf-8')
    return items,model,candidate,links,len(docs)

def create_feedback():
    save_csv('feedback/users.csv',[],['user_id','consented_at','interests_json','preferred_language','preferred_cities_json'])
    save_csv('feedback/interactions.csv',[],['interaction_id','user_id','item_id','event_type','event_at','rating_1_to_5','context_id','consent_recorded'])
    save_csv('feedback/trip_requests.csv',[],['context_id','user_id','city','start_date','days','budget_egp','interests_json','party_size'])
    save_csv('feedback/relevance_judgments.csv',[],['query_id','user_id','query_text','item_id','relevance_0_to_3','rated_at','consent_recorded'])

def main():
    global BASE,OUT,SOURCE,EXTERNAL
    parser=argparse.ArgumentParser();parser.add_argument('--root',type=Path);args=parser.parse_args()
    if args.root:
        BASE=args.root.resolve();OUT=BASE;SOURCE=BASE/'original'/'Dataset_Travora';EXTERNAL=BASE/'sources'/'raw'
        if not SOURCE.exists():
            with zipfile.ZipFile(BASE/'original/Dataset_Travora.zip') as z:z.extractall(BASE/'original')
    OUT.mkdir(parents=True,exist_ok=True)
    for x in ['cleaned','expanded','catalog','model_input','feedback','review','quality','sources/raw','scripts','original']:(OUT/x).mkdir(parents=True,exist_ok=True)
    load_original_uploads(BASE/'original/earlier_uploads' if args.root else WORK.parent/'upload')
    a=clean_attractions();h=clean_hotels();f=clean_recipes();rest=clean_restaurants();rel=clean_religious();u=clean_users();well=clean_medical()
    osm,loc,obj,excluded=build_osm();enrich_religious(rel,obj)
    items,model,candidates,links,doccount=build_catalog(a,h,f,rest,rel,well,osm,loc)
    create_feedback()
    save_csv('quality/input_inventory.csv',INPUT_INVENTORY)
    save_csv('quality/field_changes.csv',AUDIT,['table','record_id','field','old_value','new_value','reason'])
    JSON_COLUMNS['quality/field_changes.csv'].update(['old_value','new_value'])
    save_csv('review/issues.csv',ISSUES,['table','record_id','field','code','severity','detail'])
    summary={'created_at':NOW,'original_content_records':len(a)+len(h)+len(f)+len(rest)+len(rel)+len(well),'original_profiles':len(u),'osm_raw_elements':len(obj['elements']),'osm_retained_named_places':len(osm),'osm_excluded_elements':len(excluded),'osm_localities':len(loc),'catalog_source_identity_merges':len(links),'catalog_rows':len(items),'model_content_places':len(model),'retrieval_documents_including_recipes':doccount,'field_changes_logged':len(AUDIT),'issues_to_review':len(ISSUES),'possible_duplicate_pairs':len(candidates),'added_source_counts':dict(Counter(r['entity_type'] for r in osm)),'snapshot':obj['osm3s'],'known_limitations':['No real interaction labels were generated.','OSM retrieval confirms source content, not ground truth or current availability.','All original undated prices remain unverified.','Clinical claims are held outside model inputs.','Original branch coordinates require validation.','Country area query and broad coordinate validation are not polygon or entrance verification.','A single representative of each candidate entity group is used in retrieval inputs; the full catalog retains candidates.']}
    (OUT/'quality/summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
    (OUT/'quality/schema.json').write_text(json.dumps({'tables':TABLES,'json_columns':{k:sorted(v) for k,v in JSON_COLUMNS.items()},'csv_null_representation':'empty cell; not numeric zero','boolean_representation':'true/false/empty','text_encoding':'UTF-8 with BOM for CSV; UTF-8 JSON','time_zone_for_attraction_hours':'Africa/Cairo'},ensure_ascii=False,indent=2),encoding='utf-8')
    if not args.root:
        shutil.copy2(WORK.parent/'upload/Dataset_Travora.zip',OUT/'original/Dataset_Travora.zip')
        (OUT/'original/earlier_uploads').mkdir(exist_ok=True)
        for p in (WORK.parent/'upload').glob('*.csv'):shutil.copy2(p,OUT/'original/earlier_uploads'/p.name)
        for p in EXTERNAL.iterdir():
            if p.is_file():shutil.copy2(p,OUT/'sources/raw'/p.name)
        shutil.copy2(__file__,OUT/'scripts/build_dataset.py')
        for name in ['fetch_osm.py','fetch_localities.py']:shutil.copy2(WORK/name,OUT/'scripts'/name)
    print(json.dumps(summary,ensure_ascii=False,indent=2),flush=True)

if __name__=='__main__':main()
