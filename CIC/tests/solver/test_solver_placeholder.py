from __future__ import annotations

import unittest

from CIC import import_files
from CIC.solver import SolverPolicy, run_solver


class CICSolverPlaceholderTests(unittest.TestCase):
    def test_SOLVER_001_default_import_is_off_and_zero_token(self):
        bundle = import_files([{"path": "app.py", "content": "def f(x):\n    return x\n"}])
        report = bundle.ir["solver"]
        self.assertEqual(report["status"], "PASS_THROUGH_DISABLED")
        self.assertEqual(report["mode"], "off")
        self.assertEqual(report["token_budget"], 0)
        self.assertEqual(report["tokens_used"], 0)
        self.assertEqual(report["proposal_count"], 0)
        self.assertEqual(report["canonical_changes"], 0)
        self.assertTrue(report["placeholder"])

    def test_SOLVER_002_off_mode_is_identity_pass_through(self):
        ir = {"kind": "cic_code_ir", "files": [{"path": "a.py"}]}
        result = run_solver(ir)
        self.assertIs(result.ir, ir)
        self.assertEqual(result.proposals, ())
        self.assertEqual(result.canonical_changes, 0)
        self.assertEqual(result.tokens_used, 0)

    def test_SOLVER_003_manual_mode_requires_positive_budget(self):
        with self.assertRaises(ValueError):
            SolverPolicy(mode="manual", token_budget=0)

    def test_SOLVER_004_off_mode_rejects_nonzero_budget(self):
        with self.assertRaises(ValueError):
            SolverPolicy(mode="off", token_budget=1)

    def test_SOLVER_005_manual_placeholder_still_consumes_zero_tokens(self):
        ir = {"kind": "cic_code_ir", "files": []}
        result = run_solver(ir, policy=SolverPolicy(mode="manual", token_budget=512))
        self.assertEqual(result.status, "PASS_THROUGH_PLACEHOLDER")
        self.assertEqual(result.token_budget, 512)
        self.assertEqual(result.tokens_used, 0)
        self.assertEqual(result.proposals, ())
        self.assertEqual(result.canonical_changes, 0)
        self.assertIs(result.ir, ir)

    def test_SOLVER_006_unresolved_evidence_does_not_activate_solver(self):
        bundle = import_files([{"path": "app.py", "content": "import definitely_external_package\n"}])
        report = bundle.ir["solver"]
        self.assertEqual(report["mode"], "off")
        self.assertEqual(report["tokens_used"], 0)
        self.assertEqual(report["proposal_count"], 0)


if __name__ == "__main__":
    unittest.main()
