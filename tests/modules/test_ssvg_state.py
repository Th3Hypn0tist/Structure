from __future__ import annotations

import os
import tempfile
import threading
import unittest
from unittest import mock
from pathlib import Path

from server.ssvg_state import SSVG_STATE_VERSION, SsvgStateStore


def sample_state():
    return {
        "version": SSVG_STATE_VERSION,
        "document": {
            "format": "SSVG",
            "cw": {"entities": []},
            "projections": [],
            "items": [],
        },
        "workspace_manifest": {"format": "SSVG", "parents": [], "frames": []},
        "workspace_frames": [],
        "all_view": {"id": "all", "placements": {}},
        "active_view_ref": "all",
        "view": {"x": 12.0, "y": -7.0, "zoom": 0.8},
        "projection_sequence": 3,
        "cw_source": None,
    }


class SsvgStateStoreTests(unittest.TestCase):
    def test_missing_state_is_not_reinitialized(self):
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            self.assertIsNone(store.load())

    def test_round_trip_returns_same_persisted_state(self):
        state = sample_state()
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            self.assertEqual(store.save(state), state)
            self.assertEqual(store.load(), state)
            self.assertEqual(store.load(), state)

    def test_concurrent_saves_are_serialized_and_leave_valid_state(self):
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            errors = []

            def writer(index):
                state = sample_state()
                state["projection_sequence"] = index
                try:
                    store.save(state)
                except Exception as exc:
                    errors.append(exc)

            threads = [threading.Thread(target=writer, args=(index,)) for index in range(24)]
            for thread in threads:
                thread.start()
            for thread in threads:
                thread.join()

            self.assertEqual(errors, [])
            persisted = store.load()
            self.assertIsNotNone(persisted)
            self.assertIn(persisted["projection_sequence"], range(24))
            self.assertFalse(Path(f"{store.path}.{os.getpid()}.tmp").exists())

    def test_save_falls_back_when_atomic_replace_reports_missing_tempfile(self):
        state = sample_state()
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            with mock.patch("server.ssvg_state.os.replace", side_effect=FileNotFoundError(2, "missing")):
                self.assertEqual(store.save(state), state)
            self.assertEqual(store.load(), state)

    def test_save_falls_back_when_tempfile_creation_reports_missing_path(self):
        state = sample_state()
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            with mock.patch("server.ssvg_state.tempfile.mkstemp", side_effect=FileNotFoundError(2, "missing")):
                self.assertEqual(store.save(state), state)
            self.assertEqual(store.load(), state)

    def test_direct_write_retries_transient_missing_path(self):
        state = sample_state()
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            real_open = open
            calls = {"count": 0}

            def flaky_open(path, *args, **kwargs):
                mode = args[0] if args else kwargs.get("mode", "r")
                if path == store.path and "w" in mode:
                    calls["count"] += 1
                    if calls["count"] == 1:
                        raise FileNotFoundError(2, "transient")
                return real_open(path, *args, **kwargs)

            with mock.patch("server.ssvg_state.os.replace", side_effect=FileNotFoundError(2, "missing")):
                with mock.patch("builtins.open", side_effect=flaky_open):
                    self.assertEqual(store.save(state), state)
            self.assertEqual(store.load(), state)

    def test_cw_source_binding_round_trips(self):
        state = sample_state()
        state["cw_source"] = {
            "source_id": "ssvg:cw:test",
            "name": "Test CW",
        }
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            saved = store.save(state)
            self.assertEqual(saved["cw_source"], state["cw_source"])
            self.assertNotIn("cw", saved["document"])
            self.assertNotIn("cw", store.load()["document"])
            self.assertEqual(state["document"]["cw"], {"entities": []})
            self.assertEqual(store.load()["cw_source"], state["cw_source"])

    def test_legacy_bound_cw_copy_is_not_returned_as_semantic_authority(self):
        state = sample_state()
        state["cw_source"] = {"source_id": "cw:package:test", "name": "Test CW"}
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "ssvg-state.json"
            path.write_text(__import__("json").dumps(state), encoding="utf-8")
            restored = SsvgStateStore(str(path)).load()
            self.assertNotIn("cw", restored["document"])
            self.assertEqual(restored["cw_source"], state["cw_source"])

    def test_invalid_cw_source_binding_is_rejected(self):
        state = sample_state()
        state["cw_source"] = {"name": "Missing source id"}
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            with self.assertRaisesRegex(ValueError, "cw_source requires exactly source_id and name"):
                store.save(state)

    def test_projection_global_auto_align_state_is_rejected(self):
        state = sample_state()
        state["document"]["projections"] = [{"id": "p", "auto_align_enabled": True}]
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            with self.assertRaisesRegex(ValueError, "projection auto_align_enabled is obsolete"):
                store.save(state)

    def test_item_requires_node_local_auto_align_state(self):
        state = sample_state()
        state["document"]["items"] = [{"id": "n1"}]
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            with self.assertRaisesRegex(ValueError, "node-local auto_align_enabled"):
                store.save(state)

    def test_cw_navigation_and_per_page_placements_round_trip(self):
        state = sample_state()
        state["cw_source"] = {"source_id": "cw:package:test", "name": "Test CW"}
        state["cw_navigation"] = {"ref": "#ABS:Root", "page": 2}
        state["cw_view_states"] = [[
            __import__("json").dumps(["cw:package:test", "#ABS:Root", 2], separators=(",", ":")),
            {
                "origin": [100.0, -25.5],
                "items": {
                    "#ABS:Root": {
                        "x": 12.0, "y": -3.0, "output_anchor": "right",
                        "auto_align_enabled": True, "auto_align_position": None,
                        "primary_link_type_ref": "parent",
                    },
                },
                "child_group_positions": {"#ABS:Root": {"right": [10.0, 5.0]}},
                "child_group_settings": {"#ABS:Root": {"right": {"layout_mode": "top_down_horizontal", "array_width": 4, "connector_type": "curved"}}},
            },
        ]]
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            saved = store.save(state)
            self.assertEqual(saved["cw_navigation"], state["cw_navigation"])
            self.assertEqual(saved["cw_view_states"], state["cw_view_states"])
            loaded = store.load()
            self.assertEqual(loaded["cw_navigation"], state["cw_navigation"])
            self.assertEqual(loaded["cw_view_states"], state["cw_view_states"])
            self.assertNotIn("cw", loaded["document"])

    def test_cw_view_state_requires_matching_source_and_valid_address(self):
        state = sample_state()
        state["cw_source"] = {"source_id": "cw:package:test", "name": "Test CW"}
        state["cw_view_states"] = [["[\"cw:package:other\",\"#ABS:Root\",0]", {
            "origin": [0, 0], "items": {},
            "child_group_positions": {}, "child_group_settings": {},
        }]]
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            with self.assertRaisesRegex(ValueError, "invalid CW source/focus/page"):
                store.save(state)
            state["cw_view_states"] = []
            state["cw_navigation"] = {"ref": "#ABS:Root", "page": -1}
            with self.assertRaisesRegex(ValueError, "non-negative integer"):
                store.save(state)

    def test_unknown_ssvg_state_field_still_rejected(self):
        state = sample_state()
        state["unexpected"] = {}
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            with self.assertRaisesRegex(ValueError, "unsupported fields"):
                store.save(state)

    def test_reset_is_explicit(self):
        state = sample_state()
        with tempfile.TemporaryDirectory() as directory:
            store = SsvgStateStore(str(Path(directory) / "ssvg-state.json"))
            store.save(state)
            store.reset()
            self.assertIsNone(store.load())


if __name__ == "__main__":
    unittest.main()
