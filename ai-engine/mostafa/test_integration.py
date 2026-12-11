import unittest
from ai_engine.unified import *

class IntegrationTests(unittest.TestCase):
    def test_restaurants(self):
        x=restaurants('Alexandria',500,'Seafood'); self.assertFalse(x.empty); self.assertTrue(eq(x.city_norm,'Alexandria').all()); self.assertTrue((x.price_mid_egp<=500).all()); self.assertTrue(eq(x.category_norm,'Seafood').all())
    def test_attractions(self):
        x=attractions('Luxor',1000,2,3,'egyptian',['ancient']); self.assertFalse(x.empty); self.assertTrue(eq(x.city,'Luxor').all()); self.assertLessEqual(x.ticket_cost_egp.sum(),1000); self.assertFalse(x.place_id.duplicated().any()); self.assertLessEqual(x.day.max(),3)
    def test_islamic(self):
        x,c=islamic(CENTERS['Cairo'],25,1500,2,2,'egyptian'); self.assertFalse(x.empty); self.assertLessEqual(c,1500); self.assertTrue((distance(x.latitude,x.longitude,CENTERS['Cairo'])<=25).all())
    def test_christian(self):
        x=christian(CENTERS['Cairo'],25); self.assertFalse(x.empty); self.assertTrue((x.distance_km_straight_line<=25).all())
    def test_wellness(self):
        x=wellness('Siwa',CENTERS['Siwa'],25,5000,'sand'); self.assertFalse(x.empty); self.assertTrue(x.medical_warning.str.contains('no validated').all())
    def test_empty(self):
        self.assertTrue(restaurants('not_a_city',500).empty); self.assertTrue(attractions('not_a_city',500,1,1,'egyptian',[]).empty)
    def test_invalid(self):
        with self.assertRaises(ValueError): run(Request(total=-1))
        with self.assertRaises(ValueError): run(Request(hotel_share=.8))
    def test_combined_without_hotel(self):
        r=run(Request(nights=0,religious='Both',include_wellness=True)); self.assertEqual(r['errors'],{}); self.assertLessEqual(r['subtotal'],15000); self.assertNotIn('Hotels',r['results']); self.assertTrue(all(r['estimated'][k]<=r['caps'][k]+1e-6 for k in r['estimated']))
    def test_hotel(self):
        x=hotels('Cairo',5000,2); self.assertFalse(x.empty); self.assertTrue(eq(x.city,'Cairo').all()); self.assertTrue((x.min_egp_price_per_night<=5000).all())

if __name__=='__main__': unittest.main(verbosity=2)
