import unittest
from unittest.mock import patch
from ai_engine.unified import Request
from ai_engine.all_destinations import run_all

class AllDestinationsTests(unittest.TestCase):
    @patch('ai_engine.all_destinations.run_with_demo')
    def test_scope_and_budget(self, run):
        run.side_effect=lambda req,enabled: (req.city,req.total,enabled)
        req=Request(city='All',total=15000)
        results=run_all(req,['Marsa Matrouh','Siwa','Siwa'],False)
        self.assertEqual(results,{'Marsa Matrouh':('Marsa Matrouh',15000,False),'Siwa':('Siwa',15000,False)})
        self.assertEqual(req.city,'All')
