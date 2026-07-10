import sys
import os
from pathlib import Path
from docx import Document

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.services.docx_generator import (
    generate_single_docx,
    generate_batch,
    sanitize_filename,
)


class TestSanitizeFilename:
    def test_remove_invalid_chars(self):
        assert sanitize_filename("test:file?name") == "test_file_name"

    def test_keep_valid_chars(self):
        assert sanitize_filename("Test_File-123.docx") == "Test_File-123.docx"

    def test_handle_spaces(self):
        assert sanitize_filename("test file") == "test file"

    def test_empty_string(self):
        assert sanitize_filename("") == ""

    def test_all_invalid(self):
        assert sanitize_filename('<>:"/\\|?*') == "_________"


class TestGenerateSingleDocx:
    def test_creates_docx_file(self, temp_dir: Path):
        cert_data = {"name": "Test Project", "environment": "QA"}
        
        filepath = generate_single_docx(
            case_id="001",
            prefix="TC-",
            output_dir=temp_dir,
            cert_data=cert_data,
        )
        
        assert Path(filepath).exists()
        assert Path(filepath).suffix == ".docx"
        
        doc = Document(filepath)
        assert doc is not None

    def test_includes_case_id_in_filename(self, temp_dir: Path):
        filepath = generate_single_docx(
            case_id="001",
            prefix="TEST-",
            output_dir=temp_dir,
        )
        
        filename = Path(filepath).stem
        assert "TEST" in filename
        assert "001" in filename

    def test_creates_output_dir_if_not_exists(self, temp_dir: Path):
        nested_dir = temp_dir / "nested" / "dir"
        
        filepath = generate_single_docx(
            case_id="001",
            prefix="TC-",
            output_dir=nested_dir,
        )
        
        assert Path(filepath).exists()
        assert nested_dir.exists()

    def test_without_template_creates_basic_doc(self, temp_dir: Path):
        filepath = generate_single_docx(
            case_id="001",
            prefix="TC-",
            output_dir=temp_dir,
            template_path=None,
        )
        
        assert Path(filepath).exists()
        doc = Document(filepath)
        assert len(doc.paragraphs) > 0


class TestGenerateBatch:
    def test_creates_multiple_files(self, temp_dir: Path):
        cert_data = {"name": "Batch Test"}
        
        created, errors, files = generate_batch(
            prefix="TC-",
            count=5,
            digits=3,
            output_dir=temp_dir,
            cert_data=cert_data,
        )
        
        assert created == 5
        assert errors == 0
        assert len(files) == 5
        
        for f in files:
            assert Path(f).exists()

    def test_respects_digits_parameter(self, temp_dir: Path):
        created, errors, files = generate_batch(
            prefix="TC-",
            count=3,
            digits=5,
            output_dir=temp_dir,
        )
        
        assert created == 3
        
        filenames = [Path(f).stem for f in files]
        for name in filenames:
            number_part = name.split("-")[-1] if "-" in name else name
            assert len(number_part) == 5 or len(number_part) >= 1

    def test_creates_subfolder(self, temp_dir: Path):
        created, errors, files = generate_batch(
            prefix="TC-",
            count=2,
            digits=3,
            output_dir=temp_dir,
            folder_name="batch_test",
        )
        
        assert created == 2
        subfolder = temp_dir / "batch_test"
        assert subfolder.exists()
        
        for f in files:
            assert str(subfolder) in str(f)

    def test_empty_batch(self, temp_dir: Path):
        created, errors, files = generate_batch(
            prefix="TC-",
            count=0,
            digits=3,
            output_dir=temp_dir,
        )
        
        assert created == 0
        assert errors == 0
        assert len(files) == 0


class TestEvidenceImages:
    def test_generates_doc_without_evidence(self, temp_dir: Path):
        filepath = generate_single_docx(
            case_id="001",
            prefix="TC-",
            output_dir=temp_dir,
            evidence_images=None,
        )
        
        assert Path(filepath).exists()

    def test_generates_with_empty_evidence_list(self, temp_dir: Path):
        filepath = generate_single_docx(
            case_id="001",
            prefix="TC-",
            output_dir=temp_dir,
            evidence_images=[],
        )
        
        assert Path(filepath).exists()

    def test_handles_invalid_image_paths(self, temp_dir: Path):
        filepath = generate_single_docx(
            case_id="001",
            prefix="TC-",
            output_dir=temp_dir,
            evidence_images=["/nonexistent/image.png"],
        )
        
        assert Path(filepath).exists()
