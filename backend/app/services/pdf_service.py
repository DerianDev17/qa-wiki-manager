import os
import sys
import subprocess
import tempfile
from pathlib import Path
from typing import List, Optional
import shutil


def find_libreoffice() -> Optional[str]:
    possible_paths = [
        "libreoffice",
        "soffice",
        "/usr/bin/libreoffice",
        "/usr/bin/soffice",
        "/Applications/LibreOffice.app/Contents/MacOS/soffice",
        "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
        "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe",
    ]
    
    if sys.platform == "win32":
        import winreg
        try:
            key = winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\LibreOffice\LibreOffice")
            value, _ = winreg.QueryValueEx(key, None)
            winreg.CloseKey(key)
            possible_paths.insert(0, os.path.join(value, "program", "soffice.exe"))
        except Exception:
            pass
    
    for path in possible_paths:
        if shutil.which(path):
            return path
        if os.path.exists(path):
            return path
    
    return None


LIBREOFFICE_PATH = find_libreoffice()


def is_libreoffice_available() -> bool:
    return LIBREOFFICE_PATH is not None


def convert_docx_to_pdf(docx_path: str | Path, output_dir: str | Path | None = None) -> str:
    docx_path = Path(docx_path)
    if not docx_path.exists():
        raise FileNotFoundError(f"DOCX file not found: {docx_path}")
    
    if output_dir is None:
        output_dir = docx_path.parent
    else:
        output_dir = Path(output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)
    
    if not is_libreoffice_available():
        raise RuntimeError(
            "LibreOffice not found. Please install LibreOffice for PDF conversion.\n"
            "Download: https://www.libreoffice.org/download/download/"
        )
    
    pdf_filename = docx_path.stem + ".pdf"
    pdf_path = output_dir / pdf_filename
    
    with tempfile.TemporaryDirectory() as tmp_dir:
        cmd = [
            LIBREOFFICE_PATH,
            "--headless",
            "--nolockcheck",
            "--nologo",
            "--nofirststartwizard",
            "--convert-to", "pdf",
            "--outdir", tmp_dir,
            str(docx_path)
        ]
        
        try:
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=120
            )
            
            tmp_pdf = Path(tmp_dir) / pdf_filename
            if tmp_pdf.exists():
                shutil.copy2(tmp_pdf, pdf_path)
                return str(pdf_path)
            else:
                files_in_tmp = list(Path(tmp_dir).glob("*.pdf"))
                if files_in_tmp:
                    shutil.copy2(files_in_tmp[0], pdf_path)
                    return str(pdf_path)
                
                raise RuntimeError(
                    f"PDF conversion failed. LibreOffice output:\n"
                    f"stdout: {result.stdout}\nstderr: {result.stderr}"
                )
                
        except subprocess.TimeoutExpired:
            raise RuntimeError("PDF conversion timed out after 120 seconds")
        except subprocess.CalledProcessError as e:
            raise RuntimeError(f"PDF conversion failed: {e.stderr}")


def convert_batch(docx_paths: List[str | Path], output_dir: str | Path) -> tuple[List[str], List[str]]:
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    
    success = []
    errors = []
    
    for docx_path in docx_paths:
        try:
            pdf_path = convert_docx_to_pdf(docx_path, output_dir)
            success.append(pdf_path)
        except Exception as e:
            errors.append(f"{docx_path}: {str(e)}")
    
    return success, errors
