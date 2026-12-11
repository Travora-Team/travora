import streamlit as st
from recommendation import load_data, recommend
st.set_page_config(page_title='Travora Restaurants',layout='wide')
st.title('Travora | Restaurant Recommendation')
st.caption('Preference-based recommendations from the supplied dataset. Prices and locations are not independently verified.')
@st.cache_data
def data(): return load_data()
d=data()
def pick(label,col,frame):
    return st.selectbox(label,[None]+sorted(frame[col].unique().tolist()),format_func=lambda v: 'Any' if v is None else v)
with st.sidebar:
    city=pick('City','city_norm',d)
    sub=d if city is None else d[d.city_norm==city]
    area=pick('Area','area',sub)
    if area: sub=sub[sub.area==area]
    group=pick('Cuisine group','category_group',sub)
    if group: sub=sub[sub.category_group==group]
    category=pick('Cuisine','category_norm',sub)
    band=pick('Price band','price_band',sub)
    use_budget=st.checkbox('Set budget',True)
    budget=st.number_input('Budget (EGP)',min_value=1,value=500,disabled=not use_budget)
    mode=st.selectbox('Budget comparison',['midpoint','minimum','maximum'])
    chain=st.selectbox('Restaurant type',['Any','Chain','Independent'])
    verified=st.checkbox('Only records not flagged unverified')
    diverse=st.checkbox('One result per restaurant name',True)
    nearby=st.checkbox('Rank by distance')
    lat=lon=radius=None
    if nearby:
        lat=st.number_input('Latitude',-90.,90.,31.20,format='%.6f')
        lon=st.number_input('Longitude',-180.,180.,29.92,format='%.6f')
        if st.checkbox('Limit distance'): radius=st.number_input('Radius (km)',min_value=0.1,value=10.)
    n=st.slider('Number of results',1,50,10)
r=recommend(d,city=city,area=area,category=category,group=group,budget=budget if use_budget else None,budget_mode=mode,price_band=band,chain={'Any':None,'Chain':True,'Independent':False}[chain],verified_only=verified,latitude=lat,longitude=lon,radius=radius,top_n=n,diverse=diverse)
st.write(f'{len(r)} matching results')
if r.empty: st.warning('No matching results. Try removing filters or increasing budget.')
else:
    cols=['name','city_norm','area','category_norm','min_price_egp','max_price_egp','price_mid_egp','price_flag','unverified_heuristic','recommendation_score']
    if nearby: cols.append('distance_km')
    st.dataframe(r[cols],hide_index=True,use_container_width=True)
    st.download_button('Download results',r.to_csv(index=False).encode('utf-8-sig'),'recommendations.csv','text/csv')
    for _,v in r.iterrows():
        with st.expander(f"{v['name']} | {v['city_norm']} | Score {v['recommendation_score']}"):
            st.write(f"{v['category_norm']} · {v['area']} · EGP {v['min_price_egp']:g}–{v['max_price_egp']:g}")
            if v['unverified_heuristic']: st.warning('Record flagged as unverified.')
            if v['price_flag']!='ok': st.caption('Price flag: '+v['price_flag'])
            if v['has_valid_coords']==1: st.caption(f"Dataset coordinates: {v['latitude_clean']}, {v['longitude_clean']}")
