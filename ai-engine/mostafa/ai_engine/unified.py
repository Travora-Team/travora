from pathlib import Path
import importlib.util
import sys
import re
from dataclasses import dataclass
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'Dataset_Travora'
HOTELS = DATA / 'hotels/hotel_model'
REST = DATA / 'restaurants/Travora_restaurants/restaurants'
ATTR = DATA / 'attractions'
REL = ROOT / 'religious_data/Religious_Models/Travora_Three_Models'
MED = ROOT / 'medical_data'
CENTERS = {'Cairo':(30.0444,31.2357),'Giza':(30.0131,31.2089),'Alexandria':(31.2001,29.9187),'Luxor':(25.6872,32.6396),'Aswan':(24.0889,32.8998),'Hurghada':(27.2579,33.8116),'Sharm El Sheikh':(27.9158,34.3299),'Siwa':(29.2032,25.5197),'Suez':(29.9668,32.5498),'Sohag':(26.5591,31.6957),'Minya':(28.1099,30.7503),'Faiyum':(29.3084,30.8428),'Matrouh':(31.3543,27.2373),'Qena':(26.1551,32.7160),'Beni Suef':(29.0661,31.0994),'Assuit':(27.1809,31.1837),'Kafr El-Sheikh':(31.1107,30.9388)}
THERAPIES={'sand':['sand_therapy','hot_sand_burial','black_sand'],'hot_springs':['hot_spring','sulfur_hot_spring','hot_mineral_spring','sulfur/mineral_spring','sulfur_spring'],'mineral_water':['mineral_spring','mineral/salt_water_bathing','sulfur/mineral_spring','saline_sea_water','hot_mineral_spring'],'salt':['salt_cave_wellness','salt_cave','halotherapy','saline_sea_water'],'climate':['climate_wellness','dry_climate_therapy']}

def load_module(name,path):
    if name in sys.modules: return sys.modules[name]
    spec=importlib.util.spec_from_file_location(name,path)
    mod=importlib.util.module_from_spec(spec); sys.modules[name]=mod
    sys.path.insert(0,str(path.parent))
    try: spec.loader.exec_module(mod)
    except Exception:
        sys.modules.pop(name,None); raise
    finally: sys.path.remove(str(path.parent))
    return mod

def distance(lat,lon,origin):
    a=np.radians(pd.to_numeric(lat,errors='coerce')-origin[0]); b=np.radians(pd.to_numeric(lon,errors='coerce')-origin[1]); h=np.sin(a/2)**2+np.cos(np.radians(origin[0]))*np.cos(np.radians(pd.to_numeric(lat,errors='coerce')))*np.sin(b/2)**2
    return 6371*2*np.arcsin(np.sqrt(np.clip(h,0,1)))

def eq(s,v): return s.fillna('').astype(str).str.strip().str.casefold()==v.strip().casefold()

def hotels(city,budget,guests,preferences='',top_n=5):
    if budget<=0: return pd.DataFrame()
    m=load_module('travora_hotel_original',HOTELS/'recommendation_final.py')
    return m.recommend_v2(city=city,budget=budget,guests=guests,preferences=preferences,top_n=top_n,allow_fallback=False)

def restaurants(city,budget,cuisine='',top_n=5):
    if budget<=0: return pd.DataFrame()
    m=load_module('travora_restaurant_original',REST/'recommendation.py')
    return m.recommend(m.load_data(),city=city,category=cuisine or None,budget=budget,budget_mode='midpoint',top_n=top_n)

def attractions(city,budget,guests,days,visitor,interests):
    m=load_module('travora_attraction_original',ATTR/'recommender.py')
    d=pd.read_csv(ATTR/'places_clean.csv'); d=d[eq(d.city_norm,city)&d.is_panorama.eq(0)]
    if d.empty: return pd.DataFrame()
    try: p=m.TripPlanner(d).plan(days=days,places_per_day=2,budget_egp=budget,group={visitor+'_adult':guests},interests=interests,daily_hours=6)
    except RuntimeError: return pd.DataFrame()
    return p['itinerary']

def islamic(origin,radius,budget,guests,days,visitor):
    if origin is None or budget<=0: return pd.DataFrame(),0
    m=load_module('travora_islamic_original',REL/'Islamic_Trip_Recommender.py')
    d=m.load_sites(str(ROOT/'religious_data/Data/Travora_Islamic_Christian_Merged.csv'))
    d=d[distance(d.latitude,d.longitude,origin)<=radius].copy()
    if d.empty: return pd.DataFrame(),0
    # Conservative allowance: original planner is single visitor, scale all costs including transport.
    plan=m.recommend(d,religion='Islam',budget_egp=budget/guests,visitor='egyptian' if visitor=='egyptian' else 'foreign',days=days)
    rows=[]
    for day in plan.days:
        x=day.stops.copy(); x['religious_day']=day.day; rows.append(x)
    return (pd.concat(rows,ignore_index=True) if rows else pd.DataFrame()),plan.total*guests

def christian(origin,radius,query='church monastery',top_n=5):
    if origin is None: return pd.DataFrame()
    m=load_module('travora_christian_original',REL/'Christian_Ranker.py')
    model=m.ChristianRecommender(REL/'Christian_Content_Model.json')
    return pd.DataFrame(model.recommend(query,origin=origin,max_distance_km=radius,limit=top_n))

def wellness(city,origin,radius,budget,therapy='',top_n=5):
    d=pd.read_csv(MED/'destinations.csv'); rows=[]
    for _,r in d.iterrows():
        if not (str(r.city).casefold()==city.casefold() or str(r.governorate).casefold()==city.casefold()):
            if origin is None or not distance(r.latitude,r.longitude,origin)<=radius: continue
        tags={t.strip() for t in re.split(r'[|;,]',str(r.therapy_tags).lower())}
        if therapy and not tags.intersection(THERAPIES[therapy]): continue
        known=pd.notna(r.price_max_egp) and np.isfinite(float(r.price_max_egp)) and float(r.price_max_egp)>=0 and str(r.price_status) not in ('unknown_or_not_applicable','')
        if known and float(r.price_max_egp)>budget: continue
        score=(60 if therapy else 0)+25+(15 if known else 0)+(-12 if r.recommendation_readiness=='requires_location_disambiguation' else 3)
        row=r.to_dict(); row.update(score=score,price_per_person_egp=float(r.price_max_egp) if known else np.nan,price_source='Original estimate (unverified)' if known else 'Unknown price',price_warning='Estimated, unverified' if known else 'Unknown cost; budget not confirmed',medical_warning='Wellness destination only; no validated treatment recommendation')
        rows.append(row)
    return pd.DataFrame(sorted(rows,key=lambda r:(-r['score'],r['place_id']))[:top_n])

@dataclass
class Request:
    city:str='Cairo'; total:float=15000; days:int=3; guests:int=2; nights:int=2; visitor:str='egyptian'; cuisine:str=''; hotel_preferences:str=''; interests:tuple=(); religious:str='None'; christian_query:str='church monastery'; therapy:str=''; include_wellness:bool=False; radius:float=25; hotel_share:float=.45; food_share:float=.25; attraction_share:float=.15; religious_share:float=.10; wellness_share:float=.05


def run(req):
    if req.total<=0 or req.days<1 or req.guests<1 or req.nights<0 or req.nights>req.days or req.radius<=0: raise ValueError('Invalid trip inputs')
    shares=[req.hotel_share,req.food_share,req.attraction_share,req.religious_share,req.wellness_share]
    if any(x<0 for x in shares) or sum(shares)>1.000001: raise ValueError('Budget shares must be nonnegative and sum to at most 100%')
    if req.visitor not in ('egyptian','foreigner','arab'): raise ValueError('Invalid visitor category')
    if req.religious not in ('None','Islam','Christianity','Both'): raise ValueError('Invalid religious selection')
    if req.therapy and req.therapy not in THERAPIES: raise ValueError('Invalid wellness type')
    caps=dict(zip(['Hotels','Restaurants','Attractions','Religious','Wellness'],[req.total*x for x in shares])); origin=CENTERS.get(req.city)
    results={}; errors={}; estimated={}; notes=[]
    def call(key,fn):
        try: results[key]=fn()
        except Exception as e: errors[key]=f'{type(e).__name__}: {e}'; results[key]=pd.DataFrame()
        return results[key]
    if req.nights:
        h=call('Hotels',lambda:hotels(req.city,caps['Hotels']/req.nights,req.guests,req.hotel_preferences))
        if not h.empty: estimated['Hotels']=float(h.iloc[0].min_egp_price_per_night)*req.nights
    else: notes.append('No overnight stay requested.')
    r=call('Restaurants',lambda:restaurants(req.city,caps['Restaurants']/(req.days*req.guests*2),req.cuisine))
    if not r.empty: estimated['Restaurants']=float(r.iloc[0].price_mid_egp)*req.days*req.guests*2
    a=call('Attractions',lambda:attractions(req.city,caps['Attractions'],req.guests,req.days,req.visitor,list(req.interests)))
    if not a.empty: estimated['Attractions']=float(a.ticket_cost_egp.sum())
    if req.religious in ('Islam','Both'):
        def rel():
            df,cost=islamic(origin,req.radius,caps['Religious'],req.guests,req.days,req.visitor)
            if not df.empty: estimated['Religious']=float(cost)
            return df
        call('Islamic',rel)
    if req.religious in ('Christianity','Both'): call('Christian',lambda:christian(origin,req.radius,req.christian_query))
    if req.include_wellness or req.therapy:
        w=call('Wellness',lambda:wellness(req.city,origin,req.radius,caps['Wellness']/req.guests,req.therapy))
        if not w.empty:
            w=w.copy(); w['group_cost_egp']=w['price_per_person_egp']*req.guests
            w['included_in_estimate']=False
            known=w[w.group_cost_egp.notna() & (w.group_cost_egp<=caps['Wellness'])]
            if not known.empty:
                idx=known.index[0]; w.loc[idx,'included_in_estimate']=True
                estimated['Wellness']=float(w.loc[idx,'group_cost_egp'])
            else: notes.append('Wellness price unknown; no confirmed cost included. Subtotal is incomplete.')
            results['Wellness']=w
    if origin is None: notes.append('No city center mapping: religious radius search unavailable; wellness uses name match only.')
    notes += ['Hotel minimum price and capacity may refer to different rooms; confirm jointly.','Food assumes two meals per person per day at the first candidate midpoint, not a verified meal price.','Attraction ticket data is not verified current; original cleaned data has doubled prices.','Christian results are excluded from subtotal. Wellness includes one highest-ranked affordable priced visit; maximum dataset price assumed per person, not a verified treatment fee. Other wellness rows are alternatives.','Religious and attraction day plans are separate alternatives, not a conflict-free joint schedule. Travel, opening hours and other costs are not fully budgeted.','Scores are module-specific and cannot be compared as global probabilities.']
    return dict(total_budget=req.total,results=results,errors=errors,caps=caps,estimated=estimated,subtotal=sum(estimated.values()),notes=notes)
