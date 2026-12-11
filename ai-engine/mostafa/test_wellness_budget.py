import unittest
from unittest.mock import patch
import pandas as pd
from ai_engine import unified as u
from ai_engine.demo_coverage import run_with_demo

class WellnessBudgetTests(unittest.TestCase):
    def run_case(self, city='Marsa Matrouh', therapy='salt', demo=False, total=10000):
        req=u.Request(city=city,therapy=therapy,guests=2,nights=0,total=total)
        with patch.object(u,'restaurants',return_value=pd.DataFrame()), patch.object(u,'attractions',return_value=pd.DataFrame()):
            return run_with_demo(req,enabled=demo)
    def test_salt_cave(self):
        out=self.run_case(); self.assertEqual(out['estimated']['Wellness'],300); self.assertEqual(out['subtotal'],300)
        self.assertEqual(out['results']['Wellness'].included_in_estimate.sum(),1)
    def test_unknown(self):
        out=self.run_case('Safaga','salt'); self.assertNotIn('Wellness',out['estimated']); self.assertTrue(out['results']['Wellness'].group_cost_egp.isna().all())
    def test_unknown_demo(self):
        out=self.run_case('Safaga','salt',True); self.assertEqual(out['dummy_estimated']['Wellness'],175); self.assertEqual(out['combined_subtotal'],175)
    def test_budget(self):
        out=self.run_case(total=1000); self.assertTrue(out['results']['Wellness'].empty)
    def test_dummy_place(self):
        out=self.run_case('Shebin El Kom','salt',True); self.assertEqual(out['dummy_estimated']['Wellness'],175); self.assertTrue(out['results']['Wellness'].is_dummy.all())
if __name__=='__main__': unittest.main()
