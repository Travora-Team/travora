"""Regenerate the release's coverage report and column profile; Python stdlib."""
import argparse
import csv
import json
from collections import Counter
from pathlib import Path

def main():
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1]);args=p.parse_args();root=args.root
    def read(name):
        with (root/name).open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
    summary=json.loads((root/'quality/summary.json').read_text())
    validation=json.loads((root/'quality/validation.json').read_text())
    schema=json.loads((root/'quality/schema.json').read_text())
    profiles=[]
    for name,info in schema['tables'].items():
        rows=read(name)
        for col in info['columns']:
            vals=[r[col] for r in rows];nonempty=[v for v in vals if v!='']
            profiles.append({'table':name,'column':col,'row_count':len(rows),'empty_cells':len(rows)-len(nonempty),'empty_percent':round(100*(len(rows)-len(nonempty))/len(rows),2) if rows else '', 'distinct_nonempty_values':len(set(nonempty)),'empty_json_containers':sum(v in ['[]','{}'] for v in vals),'json_encoded':str(col in schema['json_columns'].get(name,[])).lower()})
    with (root/'quality/column_profile.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(profiles[0]));w.writeheader();w.writerows(profiles)
    osm=read('expanded/osm_places.csv');hotel=read('cleaned/hotels.csv');issues=read('review/issues.csv')
    coverage={k:sum(bool(r[k]) for r in osm) for k in ['name','latitude','name_ar','name_en','description','city','opening_hours_osm','website','wikidata_id','wheelchair']}
    lines=['# تقرير جودة بيانات Travora','',f'إصدار المعالجة: {summary["created_at"]}. لقطة المصدر الخارجي: {summary["snapshot"]["timestamp_osm_base"]}.','',
    '**الحكم:** البيانات أصبحت أوضح بنيويًا وأوسع، وتصلح كبداية للبحث والتوصية بالمحتوى. ما زالت بعض الحقائق والنصوص والهوّيات بحاجة لمراجعة، ولا توجد تقييمات أداء لمودل مدرب أو تفاعلات بشرية حقيقية في الحزمة.','',
    '## الأعداد','', '| المؤشر | العدد |','|---|---:|',
    f'| سجلات المحتوى الأصلية، تشمل الوصفات | {summary["original_content_records"]:,} |',
    f'| ملفات التفضيلات المرفقة، أمثلة بلا سلوك مثبت | {summary["original_profiles"]:,} |',
    f'| عناصر OSM الخام | {summary["osm_raw_elements"]:,} |',
    f'| سجلات OSM المسماة المقبولة | {summary["osm_retained_named_places"]:,} |',
    f'| عناصر OSM المستبعدة | {summary["osm_excluded_elements"]:,} |',
    f'| مدن وبلدات مسماة للمساعدة الجغرافية | {summary["osm_localities"]:,} |',
    f'| روابط هوية قديمة جرى توحيدها مع OSM | {summary["catalog_source_identity_merges"]:,} |',
    f'| سجلات الكتالوج الكامل | {summary["catalog_rows"]:,} |',
    f'| أماكن في مدخلات البحث بعد الفلترة | {summary["model_content_places"]:,} |',
    f'| وثائق البحث بعد إضافة الوصفات | {summary["retrieval_documents_including_recipes"]:,} |',
    f'| تصحيحات وتحويلات مهمة مسجلة | {summary["field_changes_logged"]:,} |',
    f'| تنبيهات مراجعة على الحقول/السجلات | {summary["issues_to_review"]:,} |',
    f'| أزواج مرشحة للتكرار | {summary["possible_duplicate_pairs"]:,} |','',
    'أعداد السجلات لا تعني أن جميعها كيانات فريدة مؤكدة؛ ملف التكرارات يحتوي مرشحات وليست عمليات حذف نهائية. التنبيهات قد تتعلق بأكثر من حقل لنفس السجل، وقد توثّق مشكلة عولجت بتحفظ؛ ليست عدد سجلات فاسدة.','',
    '## تغطية الحقول في الإضافات','', '| الحقل | متوفر | نسبة التغطية |','|---|---:|---:|']
    for k,n in coverage.items():lines.append(f'| `{k}` | {n:,} | {100*n/len(osm):.1f}% |')
    lines+=['','التوفر لا يثبت صحة القيمة. `name_ar` قد يأتي من الاسم الرئيسي المكتوب بالعربية. عدم وجود `city` لا يُعالج باختلاق مدينة؛ أقرب مدينة مؤشر مستقل، لا يمثل حدودًا إدارية. نقص وصف المكان يحد من الأسئلة التي يستطيع RAG الإجابة عنها.','',
    '## الاختبارات','',f'- اجتاز الإصدار {validation["passed"]} فحصًا بنيويًا وفحص مصدر؛ عدد الفحوص الفاشلة: {validation["failed"]}.',
    '- شملت الاختبارات: عدد الأعمدة والصفوف، تفرد المعرفات، سلامة JSON، نطاق الإحداثيات العددي، ترتيب أسعار النطاقات، غياب تقييمات للفنادق بلا مراجعات، فصْل آخر دخول عن الإغلاق، تطابق الجدول الديني مع GeoJSON، مصدر كل إضافة وربط IDs بين الجداول.',
    '- توجد نسخة مفصلة في `validation.json`. هذه الفحوص لا تقيس صحة الإحداثيات ميدانيًا أو حداثة الأسعار والمواعيد أو جودة ترتيب النتائج.',
    f'- يوجد {sum(r["number_of_reviews"]=="0" for r in hotel)} فندقًا بلا مراجعات؛ تقييمها الفعال فارغ. أعيد ترتيب {sum(r["price_status"]=="endpoints_reordered_unverified" for r in hotel)} نطاقات أسعار مع وضع علامة للمراجعة.','',
    '## توزيع تنبيهات المراجعة','', '| سبب التنبيه | العدد |','|---|---:|']
    for code,n in Counter(r['code'] for r in issues).most_common():lines.append(f'| `{code}` | {n:,} |')
    lines+=['','## قيود يجب مراعاتها في مشروع التخرج','',
    '- ملفات المصدر الأولى والأرشيف يحتفظان بالنصوص المفقودة/المتعارضة للمراجعة. لم يُمكن استرجاع حروف فقدها المصدر نفسه. المجهول يظل مجهولًا.',
    '- أسعار البيانات الأصلية بلا تاريخ تحقق؛ لا تستخدمها لتأكيد ميزانية رحلة فعلية أو تدريب تنبؤ سعر مرجعي دون تحديث وتحديد الوحدة.',
    '- أوقات العمل المبلغ عنها ليست خدمة مواعيد حية؛ لا تثبت أن المكان مفتوح الآن. لا توجد حركة مرور أو طقس أو سجل إغلاقات أو حجوزات فعلية في التوسعة.',
    '- إحداثيات فروع المطاعم الأصلية غير متحقق منها، ولهذا استُبعدت من مجموعة التوصية الافتراضية. بقيت في الجدول المنظف للمراجعة.',
    '- معلومات العلاج والدواعي الطبية ليست ملصقات تدريب صحيحة؛ محفوظة في ملفات مراجعة منفصلة. أسماء الينابيع الجديدة لا تثبت فائدة علاجية.',
    '- `name_aliases` يحفظ أسماء فعلية متاحة في مصادر مرشحة لنفس المكان وفق تطابق اسم مُطبّع ومسافة لا تتجاوز 150 مترًا. هذا إثراء آلي قابل للمراجعة، وليس ترجمة جديدة أو تحققًا قطعيًا من الهوية.',
    '- ملفات تفضيلات المستخدمين المرفقة أمثلة دون دليل سلوكي. قوالب جمع البيانات الجديدة فارغة عمدًا؛ زيادة صفوف تقييمات مولدة لا تثبت جودة نظام التوصية.',
    '- سكريبت البحث خط أساس عملي يستعمل 75% تشابه الاسم و25% تشابه المحتوى. الأوزان اختيارات بداية وليست مضبوطة على تقييم مستقل؛ النتيجة ليست احتمالًا ولا تقييمًا بشريًا.',
    '- درّب/اضبط الترتيب بعد جمع بيانات صلة أو تفاعلات حقيقية، وافصل مجموعات الأماكن المكررة بين التدريب والاختبار حسب هدف التقييم.','',
    '## ملفات المراجعة','',
    '`column_profile.csv` يحصي الخانات الفارغة والحاويات JSON الفارغة لكل عمود، دون تحويل النقص إلى صفر. `schema.json` يسجل أسماء الأعمدة وتمثيل JSON. `field_changes.csv` يتيح مراجعة القرارات المهمة. `input_inventory.csv` يصف الملفات الأولى وترميزها وصفوفها الفارغة وبصمتها. المصادر والتراخيص موضحة في `sources/SOURCES_AND_LICENSES.md`.','']
    (root/'quality/QUALITY_REPORT_AR.md').write_text('\n'.join(lines),encoding='utf-8')
    print(json.dumps({'column_profiles':len(profiles),'report':'quality/QUALITY_REPORT_AR.md'},ensure_ascii=False))

if __name__=='__main__':main()
