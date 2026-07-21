import os
from pathlib import Path
from unittest.mock import patch

from app.config import Settings


def test_output_dir_defaults_to_platform_app_data(tmp_path):
    environment = {
        "LOCALAPPDATA": str(tmp_path / "windows-app-data"),
        "XDG_DATA_HOME": str(tmp_path / "xdg-app-data"),
    }

    with patch.dict(os.environ, environment, clear=True):
        config = Settings(_env_file=None)

    app_data_root = (
        Path(environment["LOCALAPPDATA"])
        if os.name == "nt"
        else Path(environment["XDG_DATA_HOME"])
    )
    assert config.OUTPUT_DIR == app_data_root / "QA Wiki Manager" / "documents"
    assert config.BASE_DIR not in config.OUTPUT_DIR.parents


def test_output_dir_can_be_overridden_for_persistent_volume(tmp_path):
    persistent_volume = tmp_path / "persistent-documents"

    with patch.dict(
        os.environ,
        {"OUTPUT_DIR": str(persistent_volume)},
        clear=True,
    ):
        config = Settings(_env_file=None)

    assert config.OUTPUT_DIR == persistent_volume
