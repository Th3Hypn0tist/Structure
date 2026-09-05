from __future__ import annotations

import io
import unittest


class _KnownGoodControl(unittest.TestCase):
    def runTest(self):
        self.assertEqual(2 + 2, 4)


class _KnownBadControl(unittest.TestCase):
    def runTest(self):
        self.assertEqual(2 + 2, 5, "INTENTIONAL_NEGATIVE_CONTROL")


class CICHarnessIntegrityTests(unittest.TestCase):
    def _run_control(self, case: unittest.TestCase) -> unittest.TestResult:
        stream = io.StringIO()
        runner = unittest.TextTestRunner(stream=stream, verbosity=0)
        return runner.run(unittest.TestSuite([case]))

    def test_CIC_TEST_000_known_good_control_passes(self):
        result = self._run_control(_KnownGoodControl())
        self.assertTrue(result.wasSuccessful())
        self.assertEqual(result.testsRun, 1)

    def test_CIC_TEST_001_known_bad_control_is_detected(self):
        result = self._run_control(_KnownBadControl())
        self.assertFalse(result.wasSuccessful())
        self.assertEqual(len(result.failures), 1)
        self.assertIn("INTENTIONAL_NEGATIVE_CONTROL", result.failures[0][1])

    def test_CIC_TEST_002_failure_is_not_silently_promoted_to_pass(self):
        result = self._run_control(_KnownBadControl())
        self.assertNotEqual(len(result.failures), 0)
        self.assertFalse(result.wasSuccessful())


if __name__ == "__main__":
    unittest.main()
