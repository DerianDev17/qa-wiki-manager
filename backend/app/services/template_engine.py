from docx import Document
from docx.text.run import Run
from typing import Dict, Any


def _clear_run(run: Run):
    run.text = ""
    for element in list(run._element):
        run._element.remove(element)


def _copy_run_style(source: Run, target: Run):
    target.font.name = source.font.name
    target.font.size = source.font.size
    target.bold = source.bold
    target.italic = source.italic
    target.underline = source.underline
    if source.font.color and source.font.color.rgb:
        target.font.color.rgb = source.font.color.rgb


def replace_tokens_with_runs(paragraph, data: Dict[str, str]):
    if not paragraph.runs:
        return

    full_text = "".join(run.text for run in paragraph.runs)
    tokens_found = {k: v for k, v in data.items() if k in full_text}
    if not tokens_found:
        return

    segments = [full_text]
    for token, replacement in tokens_found.items():
        new_segments = []
        for seg in segments:
            parts = seg.split(token)
            for i, part in enumerate(parts):
                new_segments.append(part)
                if i < len(parts) - 1:
                    new_segments.append(replacement)
        segments = new_segments

    for run in paragraph.runs:
        _clear_run(run)

    ref_run = paragraph.runs[0]
    first_run = paragraph.runs[0]
    
    for i, seg_text in enumerate(segments):
        if seg_text:
            if i == 0:
                first_run.text = seg_text
            else:
                new_run = paragraph.add_run(seg_text)
                _copy_run_style(first_run, new_run)


def replace_in_doc(doc: Document, data: Dict[str, str]):
    for p in doc.paragraphs:
        replace_tokens_with_runs(p, data)
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    replace_tokens_with_runs(p, data)


def build_replacement_data(cert: Dict[str, Any], case_id: str, extra: Dict[str, str] = None) -> Dict[str, str]:
    created_at = cert.get("created_at")
    fecha = cert.get("fecha", "") or (str(created_at)[:10] if created_at else "")
    
    data = {
        "{{FECHA_INICIO}}": fecha,
        "{{PROYECTO}}": cert.get("name", cert.get("project", "")),
        "{{AMBIENTE}}": cert.get("environment", ""),
        "{{VERSION}}": cert.get("version", ""),
        "{{TIPO_TERMINAL}}": cert.get("terminal_type", ""),
        "{{RESPONSABLE}}": cert.get("responsible", ""),
        "{{CASE_ID}}": case_id,
        "{{IMAGEN}}": "",
        "{{REQ_XML}}": "",
        "{{RESP_XML}}": "",
        "{{OBSERVACIONES}}": "",
    }
    if extra:
        data.update(extra)
    return data
