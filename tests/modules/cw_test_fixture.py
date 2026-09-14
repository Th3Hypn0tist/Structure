from __future__ import annotations


def non_package_cw_upload() -> list[dict[str, str]]:
    """Minimal deliberately invalid ingress used only to prove package-only rejection."""
    return [{
        "path": "model.cw",
        "content": "{\n  \"id\": \"NOT_A_SELF_CONTAINED_CW_PACKAGE\"\n}\n",
    }]
