from pathlib import Path
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent

def load_data(path=ROOT / 'egypt_restaurants_expanded.csv'):
    d = pd.read_csv(path)
    d = d.drop_duplicates('restaurant_id').copy()
    for c in ['name','city_norm','area','category_norm','category_group','region','price_band']:
        d[c] = d[c].fillna('Unknown').astype(str).str.strip()
    for c in ['min_price_egp','max_price_egp','latitude_clean','longitude_clean']:
        d[c] = pd.to_numeric(d[c], errors='coerce')
    d['price_mid_egp'] = (d.min_price_egp + d.max_price_egp)/2
    return d.reset_index(drop=True)

def recommend(d, city=None, area=None, category=None, group=None, budget=None,
              budget_mode='midpoint', price_band=None, chain=None, verified_only=False,
              latitude=None, longitude=None, radius=None, top_n=10, diverse=True):
    if budget is not None and budget <= 0: raise ValueError('Budget must be positive')
    if budget_mode not in ['minimum','midpoint','maximum']: raise ValueError('Invalid budget mode')
    if (latitude is None) != (longitude is None): raise ValueError('Provide both coordinates')
    if radius is not None and latitude is None: raise ValueError('Radius requires coordinates')
    if latitude is not None and not (-90 <= latitude <= 90 and -180 <= longitude <= 180): raise ValueError('Invalid coordinates')
    if radius is not None and radius <= 0: raise ValueError('Radius must be positive')
    x=d.copy()
    for col,val in [('city_norm',city),('area',area),('category_norm',category),('category_group',group),('price_band',price_band)]:
        if val: x=x[x[col].str.casefold()==str(val).casefold()]
    if chain is not None: x=x[x.is_chain==int(chain)]
    if verified_only: x=x[x.unverified_heuristic==0]
    x=x.copy()
    price_col={'minimum':'min_price_egp','midpoint':'price_mid_egp','maximum':'max_price_egp'}[budget_mode]
    if budget is not None: x=x[x[price_col].between(0,budget)].copy()
    x['distance_km']=np.nan
    if latitude is not None:
        a=np.radians(x.latitude_clean-latitude); b=np.radians(x.longitude_clean-longitude)
        h=np.sin(a/2)**2+np.cos(np.radians(latitude))*np.cos(np.radians(x.latitude_clean))*np.sin(b/2)**2
        x['distance_km']=6371*2*np.arcsin(np.sqrt(h.clip(0,1)))
        x.loc[x.has_valid_coords!=1,'distance_km']=np.nan
        if radius is not None: x=x[x.distance_km<=radius].copy()
    # Explicit weighted preference ranking, not a learned rating prediction.
    components=[(20, x.price_flag.eq('ok').astype(float)),(10,x.unverified_heuristic.eq(0).astype(float))]
    if budget is not None: components.append((45,(1-(budget-x[price_col]).abs()/budget).clip(0,1)))
    if latitude is not None: components.append((45,1/(1+x.distance_km.fillna(np.inf)/5)))
    x['recommendation_score']=(100*sum(w*s for w,s in components)/sum(w for w,s in components)).round(2)
    x=x.sort_values(['recommendation_score','price_mid_egp','restaurant_id'],ascending=[False,True,True])
    if diverse: x=x.drop_duplicates('name')
    return x.head(int(top_n)).reset_index(drop=True)
