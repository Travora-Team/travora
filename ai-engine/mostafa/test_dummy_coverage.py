import unittest
from unittest.mock import patch
import pandas as pd
from ai_engine.demo_coverage import GOVERNORATES, MODULE_CAP, augment, fixture_rows, run_with_demo
from ai_engine.unified import Request

class DummyCoverageTests(unittest.TestCase):
    def test_all_governorates_and_modules(self):
        self.assertEqual(len(GOVERNORATES),27)
        for cities in GOVERNORATES.values():
            for city in cities:
                r=Request(city=city,cuisine='Seafood',hotel_preferences='wifi pool',interests=('ancient',),therapy='sand')
                for module in MODULE_CAP:
                    d=fixture_rows(module,r,1000)
                    self.assertEqual(len(d),3)
                    self.assertTrue(d.is_dummy.all())
                    self.assertTrue((d.illustrative_group_cost_egp<=1000).all())
                    self.assertTrue(d.record_id.is_unique)
    def test_preserve_original_and_errors(self):
        original=pd.DataFrame({'name':['original']})
        result=dict(results={'Hotels':original,'Restaurants':pd.DataFrame(),'Islamic':pd.DataFrame()},errors={'Islamic':'broken'},caps={'Hotels':1000,'Restaurants':500,'Religious':100},estimated={'Hotels':400},subtotal=400,notes=[])
        out=augment(result,Request())
        self.assertEqual(out['dummy_modules'],['Restaurants'])
        self.assertFalse(out['results']['Hotels'].is_dummy.any())
        self.assertNotIn('is_dummy',original)
        self.assertTrue(out['results']['Islamic'].empty)
        self.assertEqual(out['subtotal'],400)
        self.assertTrue(augment(result,Request(),False)['results']['Restaurants'].empty)
    def test_zero_budget_and_nights(self):
        self.assertTrue(fixture_rows('Hotels',Request(nights=0),100).empty)
        self.assertTrue(fixture_rows('Restaurants',Request(),0).empty)
    def test_selected_features(self):
        r=Request(cuisine='Seafood',hotel_preferences='pool wifi',interests=('ancient','museum'),therapy='salt')
        self.assertEqual(fixture_rows('Restaurants',r,500).category_norm.iloc[0],'Seafood')
        self.assertEqual(fixture_rows('Hotels',r,500).requested_preferences.iloc[0],'pool wifi')
        self.assertEqual(fixture_rows('Attractions',r,500).requested_interests.iloc[0],'ancient | museum')
        self.assertEqual(fixture_rows('Wellness',r,500).therapy_type.iloc[0],'salt')
    def test_wrapper(self):
        result=dict(results={'Hotels':pd.DataFrame()},errors={},caps={'Hotels':1000},estimated={},subtotal=0,notes=[])
        with patch('ai_engine.demo_coverage.u.run',return_value=result) as run:
            out=run_with_demo(Request(city='Cairo'))
            run.assert_called_once()
            self.assertEqual(out['dummy_modules'],['Hotels'])
            self.assertEqual(out['subtotal'],0)
if __name__=='__main__': unittest.main()
