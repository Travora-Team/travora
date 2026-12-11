"""Small content-retrieval baseline. Similarity is NOT a probability or user rating.

Usage: python scripts/search_baseline.py --query "المتحف المصري" --top-k 5
Install optional dependencies: pip install -r scripts/requirements-search.txt
"""
import argparse
import csv
import json
from pathlib import Path

def main():
    from sklearn.feature_extraction.text import TfidfVectorizer
    p=argparse.ArgumentParser()
    p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    p.add_argument('--query',required=True)
    p.add_argument('--top-k',type=int,default=5)
    p.add_argument('--entity-type',choices=['attraction','accommodation','food_service','religious_site','culture','nature_recreation','wellness_site'])
    args=p.parse_args()
    if args.top_k<1:p.error('--top-k must be positive')
    with (args.root/'model_input/places_content.csv').open(encoding='utf-8-sig',newline='') as f:
        rows=[r for r in csv.DictReader(f) if not args.entity_type or r['entity_type']==args.entity_type]
    if not rows:raise SystemExit('No rows match the selected entity type.')
    vectorizer=TfidfVectorizer(analyzer='char_wb',ngram_range=(3,5),min_df=1,max_features=150000,sublinear_tf=True)
    matrix=vectorizer.fit_transform([r['content_text'] for r in rows])
    query=vectorizer.transform([args.query])
    names=vectorizer.transform([' | '.join(json.loads(r['name_aliases'])) for r in rows])
    scores=0.75*(names@query.T).toarray().ravel()+0.25*(matrix@query.T).toarray().ravel()
    indices=scores.argsort()[::-1][:args.top_k]
    results=[{**{k:rows[i][k] for k in ['item_id','name','entity_type','city','nearest_locality','source_url']},'alias_source_urls':json.loads(rows[i]['alias_source_urls']),'retrieval_score':round(float(scores[i]),6)} for i in indices if scores[i]>0]
    print(json.dumps({'query':args.query,'method':'character_TFIDF_weighted_name_075_content_025_baseline','score_is_not_probability':True,'results':results},ensure_ascii=False,indent=2))

if __name__=='__main__':main()
