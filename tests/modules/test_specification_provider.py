from __future__ import annotations

import copy
import unittest

from server.specification_provider import (
    ImmutableArtifactProvider,
    SpecificationResolutionError,
    resolve_current_pinned_closure,
)


class SpecificationProviderTests(unittest.TestCase):
    def provider(self):
        provider = ImmutableArtifactProvider()
        provider.register(
            "CANONICAL_CONTRACT_FORMAT",
            "2.4.3",
            {"name": "Canonical Contract Format", "version": "2.4.3", "status": "locked"},
        )
        provider.register(
            "CW_NODETYPES",
            "1.15.1",
            {"id": "CW_NODETYPES", "version": "1.15.1"},
        )
        provider.register(
            "CW_RULESETS",
            "3.11.1",
            {"id": "CW_RULESETS", "version": "3.11.1"},
        )
        return provider

    def test_exact_pinned_closure_resolves_without_latest_fallback(self):
        resolved = resolve_current_pinned_closure(self.provider())
        self.assertEqual(
            set(resolved["members"]),
            {"CANONICAL_CONTRACT_FORMAT", "CW_NODETYPES", "CW_RULESETS"},
        )
        self.assertEqual(resolved["members"]["CW_NODETYPES"]["version"], "1.15.1")
        self.assertEqual(resolved["members"]["CW_RULESETS"]["version"], "3.11.1")

    def test_missing_exact_version_is_resolution_failure(self):
        provider = self.provider()
        replacement = ImmutableArtifactProvider()
        replacement.register(
            "CANONICAL_CONTRACT_FORMAT",
            "2.4.3",
            provider.resolve("CANONICAL_CONTRACT_FORMAT", "2.4.3"),
        )
        replacement.register(
            "CW_NODETYPES",
            "1.15.0",
            {"id": "CW_NODETYPES", "version": "1.15.0"},
        )
        replacement.register(
            "CW_RULESETS",
            "3.11.1",
            provider.resolve("CW_RULESETS", "3.11.1"),
        )
        with self.assertRaisesRegex(
            SpecificationResolutionError,
            "CW_NODETYPES@1.15.1",
        ):
            resolve_current_pinned_closure(replacement)

    def test_same_identity_and_version_cannot_change_content(self):
        provider = ImmutableArtifactProvider()
        first = {"id": "CW_NODETYPES", "version": "1.15.1", "value": 1}
        provider.register("CW_NODETYPES", "1.15.1", first)
        provider.register("CW_NODETYPES", "1.15.1", copy.deepcopy(first))
        with self.assertRaisesRegex(
            SpecificationResolutionError,
            "changed content",
        ):
            provider.register(
                "CW_NODETYPES",
                "1.15.1",
                {"id": "CW_NODETYPES", "version": "1.15.1", "value": 2},
            )

    def test_provider_returns_copies_not_mutable_authority(self):
        provider = self.provider()
        resolved = provider.resolve("CW_RULESETS", "3.11.1")
        resolved["version"] = "MUTATED"
        self.assertEqual(provider.resolve("CW_RULESETS", "3.11.1")["version"], "3.11.1")

    def test_resolved_member_identity_must_match_pinned_identity(self):
        provider = self.provider()
        broken = ImmutableArtifactProvider()
        broken.register(
            "CANONICAL_CONTRACT_FORMAT",
            "2.4.3",
            provider.resolve("CANONICAL_CONTRACT_FORMAT", "2.4.3"),
        )
        broken.register(
            "CW_NODETYPES",
            "1.15.1",
            {"id": "NOT_CW_NODETYPES", "version": "1.15.1"},
        )
        broken.register(
            "CW_RULESETS",
            "3.11.1",
            provider.resolve("CW_RULESETS", "3.11.1"),
        )
        with self.assertRaisesRegex(SpecificationResolutionError, "declares id"):
            resolve_current_pinned_closure(broken)


if __name__ == "__main__":
    unittest.main()
