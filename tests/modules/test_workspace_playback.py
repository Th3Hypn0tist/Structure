from __future__ import annotations

import copy
import unittest

from server.workspace import DEFAULT_WORKSPACE, WorkspaceStore


class WorkspacePlaybackTests(unittest.TestCase):
    def validate(self, workspace):
        return WorkspaceStore("unused")._validate(workspace)

    def test_workspace_declares_complete_playback_timing_state(self):
        workspace = self.validate(copy.deepcopy(DEFAULT_WORKSPACE))
        playback = workspace["settings"]["event_playback"]
        self.assertEqual(set(playback), {
            "active_link_speed",
            "event_activation_duration",
            "effect_travel_duration",
            "target_effect_duration",
            "next_event_delay",
            "branch_delay",
            "completion_hold",
            "fade_out_duration",
            "playback_speed",
        })
        self.assertGreater(playback["playback_speed"], 0)
        for field, value in playback.items():
            if field != "playback_speed":
                self.assertGreaterEqual(value, 0)

    def test_playback_speed_must_be_positive(self):
        workspace = copy.deepcopy(DEFAULT_WORKSPACE)
        workspace["settings"]["event_playback"]["playback_speed"] = 0
        with self.assertRaisesRegex(ValueError, "playback_speed must be positive"):
            self.validate(workspace)

    def test_playback_timing_cannot_be_negative(self):
        workspace = copy.deepcopy(DEFAULT_WORKSPACE)
        workspace["settings"]["event_playback"]["branch_delay"] = -0.01
        with self.assertRaisesRegex(ValueError, "branch_delay must be non-negative"):
            self.validate(workspace)

    def test_runtime_clock_state_is_not_workspace_state(self):
        workspace = self.validate(copy.deepcopy(DEFAULT_WORKSPACE))
        serialized = repr(workspace)
        for forbidden in ("startedAt", "pausedAt", "activeEventRef", "schedules", "eventHitTargets"):
            self.assertNotIn(forbidden, serialized)


if __name__ == "__main__":
    unittest.main()
