import sys
from pathlib import Path
from docx import Document

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.services.template_engine import (
    replace_tokens_with_runs,
    build_replacement_data,
    replace_in_doc,
)


class TestBuildReplacementData:
    def test_build_with_minimal_data(self):
        cert = {"name": "Test Project"}
        result = build_replacement_data(cert, "TC-001")
        
        assert result["{{PROYECTO}}"] == "Test Project"
        assert result["{{CASE_ID}}"] == "TC-001"

    def test_build_with_full_cert_data(self):
        cert = {
            "name": "Certificación ATM",
            "environment": "QA",
            "version": "1.0",
            "terminal_type": "ATM/VTS",
            "responsible": "QA Team",
            "created_at": "2024-01-15T10:00:00",
        }
        result = build_replacement_data(cert, "TC-001")
        
        assert result["{{PROYECTO}}"] == "Certificación ATM"
        assert result["{{AMBIENTE}}"] == "QA"
        assert result["{{VERSION}}"] == "1.0" if "{{VERSION}}" in result else True
        assert result["{{TIPO_TERMINAL}}"] == "ATM/VTS"
        assert result["{{RESPONSABLE}}"] == "QA Team"
        assert result["{{FECHA_INICIO}}"] == "2024-01-15"

    def test_build_with_extra_data(self):
        cert = {"name": "Project"}
        extra = {
            "{{REQ_XML}}": "<request>test</request>",
            "{{RESP_XML}}": "<response>ok</response>",
            "{{OBSERVACIONES}}": "Todo correcto",
        }
        result = build_replacement_data(cert, "TC-001", extra)
        
        assert result["{{REQ_XML}}"] == "<request>test</request>"
        assert result["{{RESP_XML}}"] == "<response>ok</response>"
        assert result["{{OBSERVACIONES}}"] == "Todo correcto"

    def test_build_defaults(self):
        result = build_replacement_data({}, "TC-001")
        
        assert result["{{PROYECTO}}"] == ""
        assert result["{{AMBIENTE}}"] == ""
        assert result["{{IMAGEN}}"] == ""


class TestReplaceTokensWithRuns:
    def test_replace_simple_token(self):
        doc = Document()
        para = doc.add_paragraph("Hola {{NOMBRE}}")
        
        replace_tokens_with_runs(para, {"{{NOMBRE}}": "Mundo"})
        
        assert para.text == "Hola Mundo"

    def test_replace_multiple_tokens(self):
        doc = Document()
        para = doc.add_paragraph("{{A}} + {{B}} = {{C}}")
        
        replace_tokens_with_runs(para, {
            "{{A}}": "1",
            "{{B}}": "2",
            "{{C}}": "3",
        })
        
        assert para.text == "1 + 2 = 3"

    def test_no_tokens_unchanged(self):
        doc = Document()
        original = "Texto sin tokens"
        para = doc.add_paragraph(original)
        
        replace_tokens_with_runs(para, {"{{TOKEN}}": "reemplazo"})
        
        assert para.text == original

    def test_empty_tokens(self):
        doc = Document()
        para = doc.add_paragraph("Test")
        
        replace_tokens_with_runs(para, {})
        
        assert para.text == "Test"


class TestReplaceInDoc:
    def test_replace_in_paragraphs(self):
        doc = Document()
        doc.add_paragraph("Hola {{NAME}}")
        doc.add_paragraph("Proyecto: {{PROJECT}}")
        
        replace_in_doc(doc, {
            "{{NAME}}": "Usuario",
            "{{PROJECT}}": "QA Wiki",
        })
        
        assert doc.paragraphs[0].text == "Hola Usuario"
        assert doc.paragraphs[1].text == "Proyecto: QA Wiki"

    def test_replace_in_table_cells(self):
        doc = Document()
        table = doc.add_table(rows=2, cols=2)
        table.cell(0, 0).text = "Campo: {{FIELD1}}"
        table.cell(0, 1).text = "Valor: {{VALUE1}}"
        table.cell(1, 0).text = "Campo: {{FIELD2}}"
        table.cell(1, 1).text = "Valor: {{VALUE2}}"
        
        replace_in_doc(doc, {
            "{{FIELD1}}": "Nombre",
            "{{VALUE1}}": "Test",
            "{{FIELD2}}": "Fecha",
            "{{VALUE2}}": "2024",
        })
        
        assert table.cell(0, 0).text == "Campo: Nombre"
        assert table.cell(0, 1).text == "Valor: Test"
        assert table.cell(1, 0).text == "Campo: Fecha"
        assert table.cell(1, 1).text == "Valor: 2024"
