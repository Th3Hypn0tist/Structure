from __future__ import annotations

import unittest

from app import current_contract_payload


class ContractApiTests(unittest.TestCase):
    def test_payload_contains_only_current_indexed_authority_set(self):
        payload = current_contract_payload()
        self.assertEqual(
            set(payload["contracts"]),
            {
                "application_architecture",
                "interaction",
                "projection",
                "runtime_view",
                "reader",
                "code_import",
                "cw_sharding",
                "solver",
                "hierarchy",
                "implementation_correspondence",
                "structuretree_comparison",
                "pipeline",
            },
        )
        self.assertEqual(payload["index"]["version"], "1.13.0")
        self.assertEqual(payload["contracts"]["application_architecture"]["identity"]["version"], "1.4.0")
        self.assertEqual(payload["contracts"]["interaction"]["identity"]["version"], "1.6.0")
        self.assertEqual(payload["contracts"]["projection"]["identity"]["version"], "1.7.0")
        self.assertEqual(payload["contracts"]["runtime_view"]["identity"]["version"], "1.6.0")
        self.assertEqual(payload["contracts"]["reader"]["identity"]["version"], "1.7.0")
        self.assertEqual(payload["contracts"]["code_import"]["identity"]["version"], "1.0.0")
        self.assertEqual(payload["contracts"]["cw_sharding"]["identity"]["version"], "1.0.0")
        self.assertEqual(payload["contracts"]["solver"]["identity"]["version"], "1.0.0")
        self.assertEqual(payload["contracts"]["hierarchy"]["identity"]["version"], "1.5.0")
        self.assertEqual(payload["contracts"]["implementation_correspondence"]["identity"]["version"], "1.3.0")
        self.assertEqual(payload["contracts"]["structuretree_comparison"]["identity"]["version"], "1.0.0")
        self.assertEqual(payload["contracts"]["pipeline"]["identity"]["version"], "1.0.0")
        self.assertEqual(payload["specification_set"]["version"], "1.3.0")
        self.assertEqual(
            payload["specification_ref"],
            payload["contracts"]["interaction"]["specification_ref"],
        )

    def test_payload_does_not_expose_legacy_documents_as_contracts(self):
        payload = current_contract_payload()
        self.assertNotIn("legacy_documents", payload["contracts"])
        self.assertFalse(payload["index"]["legacy_documents"]["authority"])
        self.assertFalse(payload["index"]["ruleset_mapping"]["authority"])


if __name__ == "__main__":
    unittest.main()
