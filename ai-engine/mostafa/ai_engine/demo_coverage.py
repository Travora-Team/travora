"""Synthetic UI fixtures only. Never train models or treat these as real places."""
from dataclasses import replace
import pandas as pd
from . import unified as u

# Governorate -> supported destination labels (capital first). Not polygon boundaries.
GOVERNORATES = {
 'Alexandria': ['Alexandria','King Mariout'], 'Aswan':['Aswan','Abu Simbel','Kom Ombo'],
 'Asyut':['Asyut','Assuit'], 'Beheira':['Damanhur'], 'Beni Suef':['Beni Suef'],
 'Cairo':['Cairo','Madinaty','Helwan'], 'Dakahlia':['Mansoura'], 'Damietta':['Damietta','Ras El Bar'],
 'Faiyum':['Fayoum','Faiyum','Tunis'], 'Gharbia':['Tanta'], 'Giza':['Giza','6th of October','Sheikh Zayed','Saqqara','Bawiti'],
 'Ismailia':['Ismailia','Fayed'], 'Kafr El Sheikh':['Kafr El-Sheikh'], 'Luxor':['Luxor'],
 'Matrouh':['Marsa Matrouh','Matrouh','Siwa','El Alamein','El Hamam','Ras Elhekma','North Coast'],
 'Minya':['Minya'], 'Monufia':['Shebin El Kom'], 'New Valley':['Kharga','Farafra','Mut'],
 'North Sinai':['Arish'], 'Port Said':['Port Said','Port Fouad'], 'Qalyubia':['Banha'],
 'Qena':['Qena','Dendera'], 'Red Sea':['Hurghada','El Gouna','Marsa Alam','Marsa Alam City','Safaga','Sahl Hasheesh','Quseir','Coraya Bay'],
 'Sharqia':['Zagazig'], 'Sohag':['Sohag','Akhmim'], 'South Sinai':['Sharm El Sheikh','Dahab','Nuweiba','Taba','Ras Sedr','Tor Sinai','Ras Matarma'],
 'Suez':['Suez','Ain Sokhna','Ayun Musa']}
ALIASES={'Asyut':['Assuit'], 'Assuit':['Asyut'], 'Fayoum':['Faiyum'], 'Faiyum':['Fayoum'], 'Marsa Matrouh':['Matrouh'], 'Matrouh':['Marsa Matrouh'], 'Marsa Alam':['Marsa Alam City'],'Marsa Alam City':['Marsa Alam']}
CENTERS={'Damanhur':(31.04,30.47),'Mansoura':(31.04,31.38),'Damietta':(31.42,31.81),'Tanta':(30.79,31.00),'Ismailia':(30.60,32.27),'Shebin El Kom':(30.56,31.01),'Kharga':(25.44,30.55),'Arish':(31.13,33.80),'Port Said':(31.26,32.30),'Banha':(30.47,31.18),'Zagazig':(30.59,31.50)}
for city,coord in CENTERS.items(): u.CENTERS.setdefault(city,coord)
for city,aliases in ALIASES.items():
    for alias in aliases:
        if alias in u.CENTERS: u.CENTERS.setdefault(city,u.CENTERS[alias])

def destinations():
    return sorted({c for cities in GOVERNORATES.values() for c in cities})

def fixture_rows(module,req,cap):
    """Three fictional alternatives, not availability or a prediction. Zero cap is respected."""
    if cap<=0: return pd.DataFrame()
    if module=='Hotels' and not req.nights: return pd.DataFrame()
    rows=[]
    for i,fraction in enumerate((.35,.55,.75),1):
        cost=round(cap*fraction,2)
        row={'name':f'[DUMMY] {module} example {i} — {req.city}', 'city':req.city,
             'record_id':f'DUMMY-{module}-{req.city}-{i}', 'is_dummy':True,'data_source':'DUMMY / SYNTHETIC',
             'illustrative_group_cost_egp':cost,'note':'Fictional test record — not a real place, booking, rating or verified price'}
        if module=='Hotels': row.update(title=row['name'],max_guests=req.guests, min_egp_price_per_night=round(cost/req.nights,2), requested_preferences=req.hotel_preferences or 'Any', model_status='Synthetic fallback; not scored by hotel ML')
        elif module=='Restaurants': row.update(category_norm=req.cuisine or 'Any cuisine',price_mid_egp=round(cost/(req.days*req.guests*2),2))
        elif module=='Attractions': row.update(place_name=row['name'],requested_interests=' | '.join(req.interests) or 'Any',ticket_cost_egp=cost,day=1)
        elif module in ('Islamic','Christian'): row.update(site_name=row['name'],religion='Islam' if module=='Islamic' else 'Christianity',requested_interests=req.christian_query if module=='Christian' else 'Islamic tourism')
        elif module=='Wellness': row.update(place_name_en=row['name'],therapy_type=req.therapy or 'Any wellness type',medical_warning='Fictional UI fixture only; no treatment or medical claim',is_medical_treatment_recommendable=False)
        rows.append(row)
    return pd.DataFrame(rows)

MODULE_CAP={'Hotels':'Hotels','Restaurants':'Restaurants','Attractions':'Attractions','Islamic':'Religious','Christian':'Religious','Wellness':'Wellness'}

def augment(result,req,enabled=True):
    result=dict(result); result['results']=dict(result['results']); result['notes']=list(result['notes']); result['dummy_modules']=[]; result['dummy_estimated']={}
    for module,df in result['results'].items():
        if not df.empty:
            df=df.copy(); df['is_dummy']=False; df['data_source']='Original dataset (verification varies)'; result['results'][module]=df
        elif enabled and module not in result['errors']:
            dummy=fixture_rows(module,req,result['caps'][MODULE_CAP[module]])
            if not dummy.empty:
                if module=='Wellness':
                    dummy['group_cost_egp']=dummy['illustrative_group_cost_egp']; dummy['price_per_person_egp']=dummy['group_cost_egp']/req.guests; dummy['price_source']='DUMMY PRICE'; dummy['included_in_estimate']=False; dummy.loc[dummy.index[0],'included_in_estimate']=True
                    result['dummy_estimated']['Wellness']=float(dummy.iloc[0].group_cost_egp)
                result['results'][module]=dummy; result['dummy_modules'].append(module)
        if enabled and module=='Wellness' and not df.empty and module not in result['errors'] and 'group_cost_egp' in df:
            w=result['results'][module].copy(); missing=w.group_cost_egp.isna(); cap=result['caps']['Wellness']
            if missing.any() and cap>0:
                w.loc[missing,'group_cost_egp']=round(cap*.35,2); w.loc[missing,'price_per_person_egp']=round(cap*.35,2)/req.guests; w.loc[missing,'price_source']='DUMMY PRICE (original place)'
                if 'Wellness' not in result['estimated']:
                    idx=w.index[missing][0]; w.loc[idx,'included_in_estimate']=True; result['dummy_estimated']['Wellness']=float(w.loc[idx,'group_cost_egp'])
                result['results'][module]=w
    result['demo_subtotal']=sum(result['dummy_estimated'].values()); result['combined_subtotal']=result['subtotal']+result['demo_subtotal']
    if result['dummy_modules']: result['notes'].append('DUMMY records are fictional alternatives for UI testing only. They are excluded from the original-data subtotal and are not scored by trained models. Selected synthetic wellness cost is shown separately.')
    return result

def run_with_demo(req,enabled=True):
    result=u.run(req)
    # Resolve known city spelling differences only when original module returns no match.
    for alias in ALIASES.get(req.city,[]):
        missing=[k for k,v in result['results'].items() if v.empty and k not in result['errors'] and k in ('Hotels','Restaurants','Attractions')]
        if not missing: break
        alt=u.run(replace(req,city=alias))
        for key in missing:
            if key in alt['results'] and not alt['results'][key].empty and key not in alt['errors']:
                result['results'][key]=alt['results'][key]
                if key in alt['estimated']: result['estimated'][key]=alt['estimated'][key]
    result['subtotal']=sum(result['estimated'].values())
    return augment(result,req,enabled)
