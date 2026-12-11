import unittest
from recommendation import load_data,recommend
class Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls): cls.d=load_data()
    def test_filters(self):
        r=recommend(self.d,city='Alexandria',category='Seafood',budget=500)
        self.assertGreater(len(r),0)
        self.assertTrue((r.city_norm=='Alexandria').all())
        self.assertTrue((r.category_norm=='Seafood').all())
        self.assertTrue((r.price_mid_egp<=500).all())
        self.assertTrue(r.recommendation_score.between(0,100).all())
    def test_empty(self): self.assertTrue(recommend(self.d,city='nonexistent').empty)
    def test_diversity(self): self.assertFalse(recommend(self.d,top_n=100).name.duplicated().any())
    def test_distance(self):
        r=recommend(self.d,city='Alexandria',latitude=31.2,longitude=29.92,radius=10)
        self.assertGreater(len(r),0); self.assertTrue((r.distance_km<=10).all())
    def test_flag(self): self.assertTrue((recommend(self.d,verified_only=True).unverified_heuristic==0).all())
    def test_maximum(self): self.assertTrue((recommend(self.d,budget=500,budget_mode='maximum').max_price_egp<=500).all())
if __name__=='__main__': unittest.main()
