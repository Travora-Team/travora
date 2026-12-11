import streamlit as st
from ai_engine.unified import Request,run,CENTERS,THERAPIES,REST,ATTR,HOTELS
import pandas as pd
from ai_engine.demo_coverage import GOVERNORATES, destinations, run_with_demo
from ai_engine.all_destinations import run_all
st.set_page_config(page_title='Travora AI Engine',layout='wide')
st.title('Travora | Unified Recommendations')
st.caption('Five tourism modules • Existing engines • Estimated costs only')
@st.cache_data
def options():
    r=pd.read_csv(REST/'egypt_restaurants_expanded.csv'); a=pd.read_csv(ATTR/'places_clean.csv'); h=pd.read_csv(HOTELS/'Egypt_Hotels_Completed.csv')
    return sorted(set(destinations())|set(CENTERS)|set(r.city_norm.dropna())|set(a.city_norm.dropna())|set(h.city.dropna())),sorted(r.category_norm.dropna().unique()),sorted(set('|'.join(a.tags_str.dropna()).split('|')))
cities,cuisines,tags=options()
with st.sidebar:
    governorate=st.selectbox('Governorate',['All destinations']+sorted(GOVERNORATES))
    available=cities if governorate=='All destinations' else GOVERNORATES[governorate]
    city=st.selectbox('Destination',['All']+available,index=available.index('Cairo')+1 if 'Cairo' in available else 1)
    demo=st.checkbox('Fill empty results with DUMMY data (testing only)',value=True)
    st.caption('Synthetic examples are fictional, not real places or bookings.')
    total=st.number_input('Total group budget (EGP)',min_value=1,value=15000,step=500)
    days=st.number_input('Days',1,30,3); nights=st.number_input('Nights',0,int(days),min(2,int(days)))
    guests=st.number_input('Travellers',1,30,2); visitor=st.selectbox('Adult ticket category',['egyptian','foreigner','arab'])
    cuisine=st.selectbox('Cuisine',['']+cuisines); pref=st.text_input('Hotel preferences'); interests=st.multiselect('Attraction interests',tags)
    religious=st.selectbox('Religious tourism',['None','Islam','Christianity','Both']); query=st.text_input('Christian interests','church monastery'); include=st.checkbox('Include wellness destinations'); therapy=st.selectbox('Wellness type',['']+list(THERAPIES)); radius=st.slider('Religious / wellness radius (km)',5,100,25)
    st.subheader('Budget allocation (%)')
    shares=[st.number_input(k,0,100,v,key=k)/100 for k,v in [('Hotels',45),('Restaurants',25),('Attractions',15),('Religious',10),('Wellness',5)]]
    go=st.button('Generate recommendations',type='primary')
if go:
    st.session_state.pop('travora_results',None)
    try:
        req=Request(city,total,int(days),int(guests),int(nights),visitor,cuisine,pref,tuple(interests),religious,query,therapy,include or bool(therapy),radius,*shares)
        with st.spinner('Searching destinations...'):
            st.session_state['travora_results']=run_all(req,available if city=='All' else [city],enabled=demo)
        st.session_state['travora_search_scope']=(governorate,city)
    except ValueError as e: st.error(str(e)); st.stop()
if 'travora_results' in st.session_state:
    alternatives=st.session_state['travora_results']
    scope=st.session_state['travora_search_scope']
    st.caption(f'Last search: {scope[0]} / {scope[1]}')
    if len(alternatives)>1:
        st.info('Each destination is a separate trip alternative, not a combined itinerary. Budgets are not added across destinations.')
        st.dataframe(pd.DataFrame([{'Destination':c,'Original subtotal (EGP)':r['subtotal'],'Including demo wellness (EGP)':r.get('combined_subtotal',r['subtotal']),'Dummy modules':', '.join(r.get('dummy_modules',[])),'Engine errors':', '.join(r['errors'])} for c,r in alternatives.items()]),hide_index=True,use_container_width=True)
    selected=st.selectbox('View destination results',list(alternatives))
    result=alternatives[selected]; st.metric('Partial estimated subtotal (EGP)',f"{result['subtotal']:,.0f}")
    st.dataframe(pd.DataFrame({'Budget allocation':result['caps'],'Original estimated selected cost':result['estimated'],'Dummy selected cost':result.get('dummy_estimated',{})}))
    st.metric('Dummy wellness cost (EGP)',f"{result.get('demo_subtotal',0):,.2f}")
    st.metric('Subtotal including demo wellness (EGP)',f"{result.get('combined_subtotal',result['subtotal']):,.2f}")
    st.metric('Remaining after estimated costs (EGP)',f"{result.get('total_budget',sum(result['caps'].values()))-result.get('combined_subtotal',result['subtotal']):,.2f}")
    st.caption('Partial estimate only; unknown expenses and other unselected alternatives are not included.')
    if result.get('dummy_modules'): st.warning('DUMMY DATA — fictional examples in: '+', '.join(result['dummy_modules'])+'. Excluded from subtotal.')
    for name,df in result['results'].items():
        with st.expander(name,expanded=True):
            if name in result['errors']: st.error(result['errors'][name])
            elif df.empty: st.info('No matching results.')
            else:
                if name=='Wellness':
                    st.caption('One selected visit is counted. Maximum original price assumed per person; DUMMY PRICE is synthetic, not a verified fee.')
                if name in result.get('dummy_modules',[]): st.warning('DUMMY DATA / بيانات تجريبية — NOT real places or ML predictions')
                st.dataframe(df,use_container_width=True,hide_index=True)
    for note in result['notes']: st.caption(note)
