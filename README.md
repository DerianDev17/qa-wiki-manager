# QA Wiki & Certification Manager

Aplicación web tipo Confluence para gestión de documentación wiki y certificaciones QA.

## Características

### Wiki (Tipo Confluence)
- ✅ **Espacios**: Organiza tu documentación en espacios de trabajo
- ✅ **Páginas jerárquicas**: Estructura de árbol para organizar contenido
- ✅ **Editor WYSIWYG**: Editor moderno basado en TipTap
- ✅ **Historial de versiones**: Guarda todas las modificaciones de páginas
- ✅ **Comentarios**: Colabora en las páginas

### Gestión QA (GTI-CPP-PRO)
- ✅ **Certificaciones**: Ciclo completo de certificación en ambiente pre-productivo
- ✅ **Casos de prueba**: Creación manual e importación desde Excel (formato FOR-2)
- ✅ **Estados**: 28 estados en flujo de certificación
- ✅ **Defectos**: Reporte y seguimiento desde casos fallidos
- ✅ **Suspensiones**: Registro de causas y reanudación
- ✅ **Lecciones aprendidas**: Categorización y recomendaciones
- ✅ **Documentación**: Checklist obligatorio/optional por certificación
- ✅ **Evidencias**: Imágenes desde clipboard o archivo

### Time Tracker
- ✅ **Timer**: Control de tiempo por espacio/certificación
- ✅ **Reportes**: Export CSV/Excel de horas trabajadas

### Documentos
- ✅ **Generador DOCX**: Genera documentos desde plantillas
- ✅ **Motor de plantillas**: Reemplazo de tokens preservando formato
- ✅ **PDF Multiplataforma**: Conversión usando LibreOffice (sin Word)
- ✅ **Export FOR-2**: Generación de Excel formato certificación

## Almacenamiento de documentos generados

Los DOCX, PDF, Excel, evidencias y paquetes ZIP se guardan fuera del repositorio para que los archivos de ejecución no se mezclen con el código fuente.

- Windows: `%LOCALAPPDATA%\QA Wiki Manager\documents`
- Linux: `$XDG_DATA_HOME/QA Wiki Manager/documents` o `~/.local/share/QA Wiki Manager/documents`
- macOS: `~/Library/Application Support/QA Wiki Manager/documents`

En servidores y contenedores se recomienda definir `OUTPUT_DIR` con la ruta de un volumen persistente. Por ejemplo:

```env
OUTPUT_DIR=/var/lib/qa-wiki-manager/documents
```

La aplicación crea el directorio al iniciar. La ruta configurada debe persistirse y respaldarse de forma independiente al checkout del repositorio.

## Stack Tecnológico

### Backend
- **FastAPI** - Framework web moderno
- **SQLAlchemy 2.0** - ORM
- **SQLite** - Base de datos (portátil)
- **python-docx** - Generación de documentos
- **openpyxl** - Lectura/generación de Excel
- **Pydantic** - Validación de datos
- **pytest** - Tests unitarios

### Frontend
- **React 18** + **TypeScript**
- **Vite** - Build tool
- **Tailwind CSS** - Estilos
- **TanStack Query** - Data fetching
- **Zustand** - Estado global (client + server state)
- **TipTap** - Editor WYSIWYG
- **Lucide React** - Iconos
- **Playwright** - Tests E2E

## Estructura del Proyecto

```
QA_Wiki_Manager/
├── backend/                          # FastAPI
│   ├── app/
│   │   ├── main.py                   # Entry point, lifespan, CORS
│   │   ├── config.py                 # Settings (pydantic)
│   │   ├── database.py               # SQLAlchemy engine/session
│   │   ├── models/                   # SQLAlchemy ORM models
│   │   │   ├── __init__.py           # Todos los modelos (Space, Page, Certification, etc.)
│   │   │   ├── wiki.py               # Re-exports wiki models
│   │   │   └── qa.py                 # Re-exports QA models
│   │   ├── schemas/                  # Pydantic schemas
│   │   │   ├── wiki.py               # Space, Page, Version, Comment
│   │   │   ├── qa.py                 # Certification, TestCase, Task, Evidence
│   │   │   └── time_tracker.py       # TimeEntry, Timer, Report
│   │   ├── routers/                  # API endpoints
│   │   │   ├── spaces.py             # Space CRUD + bulk delete
│   │   │   ├── pages.py              # Page CRUD, tree, versions, comments
│   │   │   ├── certifications.py     # Cert CRUD, Excel import
│   │   │   ├── test_cases.py         # TestCase CRUD, batch, stats
│   │   │   ├── documents/            # 🆕 Document generation (refactored)
│   │   │   │   ├── __init__.py       # Router combinado /api/documents
│   │   │   │   ├── generate.py       # DOCX generation endpoints
│   │   │   │   ├── convert.py        # PDF conversion endpoints
│   │   │   │   ├── download.py       # File download endpoints
│   │   │   │   ├── exports.py        # FOR-2 Excel export
│   │   │   │   └── utils.py          # Shared helpers
│   │   │   ├── dashboard.py          # Stats, recent activity
│   │   │   ├── evidence.py           # Evidence file upload/download
│   │   │   ├── tasks.py              # Task CRUD, toggle
│   │   │   ├── templates.py          # Excel template management
│   │   │   ├── cleanup.py            # Test data cleanup
│   │   │   └── time_entries.py       # Timer, reports, CSV/Excel export
│   │   └── services/                 # Business logic
│   │       ├── docx_generator.py     # DOCX generation
│   │       ├── template_engine.py    # Token replacement (run-level)
│   │       ├── pdf_service.py        # LibreOffice conversion
│   │       ├── excel_generator.py    # FOR-2 Excel generation
│   │       └── excel_importer.py     # Smart Excel import with column mapping
│   ├── assets/                       # Plantillas DOCX y Excel incluidas
│   ├── tests/                        # Pytest unit tests
│   ├── requirements.txt
│   ├── migrate_db.py
│   └── pytest.ini
│
├── frontend/                         # React + TypeScript
│   ├── src/
│   │   ├── main.tsx                  # Entry point
│   │   ├── App.tsx                   # Router + providers
│   │   ├── types/
│   │   │   └── index.ts              # TypeScript interfaces (~580 líneas)
│   │   ├── services/
│   │   │   └── api.ts                # API client (fetch wrapper)
│   │   ├── store/
│   │   │   ├── appStore.ts           # Zustand: spaces, pages, certs (server)
│   │   │   └── gtiStore.ts           # Zustand: GTI-CPP-PRO state (localStorage)
│   │   ├── context/
│   │   │   └── AuthContext.tsx       # Auth + role-based permissions
│   │   ├── hooks/
│   │   │   ├── useAssignments.ts
│   │   │   ├── useFavorites.ts
│   │   │   └── useVisitedItems.ts
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx         # Combined wiki + GTI dashboard
│   │   │   ├── Home.tsx
│   │   │   ├── ForYou.tsx
│   │   │   ├── PageEditor.tsx
│   │   │   ├── PageView.tsx
│   │   │   ├── TimeTracker.tsx
│   │   │   ├── TimeReports.tsx
│   │   │   ├── GtiDefects.tsx
│   │   │   ├── GtiFormats.tsx
│   │   │   ├── GtiLogin.tsx
│   │   │   ├── spaces/               # 🆕 Refactored from Spaces.tsx (977→~600)
│   │   │   │   ├── index.ts
│   │   │   │   ├── CreateSpacePage.tsx
│   │   │   │   ├── SpaceViewPage.tsx
│   │   │   │   ├── ManageSpacesPage.tsx
│   │   │   │   └── components/
│   │   │   │       ├── CreateSpaceForm.tsx
│   │   │   │       ├── EditSpaceModal.tsx
│   │   │   │       ├── SpaceHeader.tsx
│   │   │   │       ├── SpaceStats.tsx
│   │   │   │       ├── QuickActions.tsx
│   │   │   │       ├── PageTree.tsx
│   │   │   │       └── DeleteConfirmModal.tsx
│   │   │   ├── certifications/       # 🆕 Refactored from GtiCertifications.tsx (1077→~800)
│   │   │   │   ├── index.ts
│   │   │   │   ├── constants.ts      # STATUS_FLOW, COLORS, LABELS, etc.
│   │   │   │   ├── helpers.ts
│   │   │   │   ├── GtiCreateCertificationPage.tsx
│   │   │   │   ├── GtiCertificationsListPage.tsx
│   │   │   │   ├── GtiCertificationDetailPage.tsx  # Orchestrator
│   │   │   │   ├── components/
│   │   │   │   │   ├── StatusBadge.tsx
│   │   │   │   │   ├── ProgressBar.tsx
│   │   │   │   │   └── CertificationCard.tsx
│   │   │   │   ├── tabs/
│   │   │   │   │   ├── SummaryTab.tsx
│   │   │   │   │   ├── DocumentationTab.tsx
│   │   │   │   │   ├── TestCasesTab.tsx
│   │   │   │   │   ├── DefectsTab.tsx
│   │   │   │   │   ├── SuspensionsTab.tsx
│   │   │   │   │   └── LessonsTab.tsx
│   │   │   │   └── modals/
│   │   │   │       ├── StatusChangeModal.tsx
│   │   │   │       ├── SuspendModal.tsx
│   │   │   │       ├── ResumeModal.tsx
│   │   │   │       ├── AssignTesterModal.tsx
│   │   │   │       └── LessonModal.tsx
│   │   │   └── test-cases/           # 🆕 Refactored from GtiTestCases.tsx (990→~700)
│   │   │       ├── index.ts
│   │   │       ├── constants.ts
│   │   │       ├── GtiCreateTestCasePage.tsx
│   │   │       ├── GtiImportExcelPage.tsx            # Orchestrator
│   │   │       ├── GtiTestCaseDetailPage.tsx         # Orchestrator
│   │   │       ├── steps/
│   │   │       │   ├── UploadStep.tsx
│   │   │       │   ├── MapColumnsStep.tsx
│   │   │       │   ├── PreviewStep.tsx
│   │   │       │   └── DoneStep.tsx
│   │   │       └── components/
│   │   │           ├── TestCaseView.tsx
│   │   │           ├── TestCaseEdit.tsx
│   │   │           ├── DefectsSection.tsx
│   │   │           ├── CreateDefectModal.tsx
│   │   │           ├── EvidenceImageGallery.tsx
│   │   │           └── TestCaseStatusBadge.tsx
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Layout.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── TopBar.tsx
│   │   │   │   ├── menuConfig.tsx
│   │   │   │   ├── contextualSidebarConfig.tsx
│   │   │   │   ├── CreateMenu.tsx
│   │   │   │   ├── CreateActivityModal/  # 🆕 Refactored (640→~500)
│   │   │   │   │   ├── index.tsx           # Orchestrator
│   │   │   │   │   ├── index.ts
│   │   │   │   │   ├── constants.ts
│   │   │   │   │   ├── FormField.tsx
│   │   │   │   │   ├── SelectField.tsx
│   │   │   │   │   ├── SuccessOverlay.tsx
│   │   │   │   │   ├── BasicFields.tsx
│   │   │   │   │   ├── AssignmentFields.tsx
│   │   │   │   │   ├── PlanningFields.tsx
│   │   │   │   │   ├── AttachmentField.tsx
│   │   │   │   │   ├── LinkedFields.tsx
│   │   │   │   │   ├── RestrictionFields.tsx
│   │   │   │   │   └── ModalFooter.tsx
│   │   │   │   ├── GlobalSearch.tsx
│   │   │   │   ├── AppSwitcher.tsx
│   │   │   │   ├── NotificationsMenu.tsx
│   │   │   │   ├── UserProfileMenu.tsx
│   │   │   │   ├── SettingsMenu.tsx
│   │   │   │   └── HelpMenu.tsx
│   │   │   ├── editor/
│   │   │   │   └── TiptapEditor.tsx
│   │   │   └── ui/
│   │   │       ├── Toast.tsx
│   │   │       ├── ErrorBoundary.tsx
│   │   │       ├── Pagination.tsx
│   │   │       ├── FloatingTimer.tsx
│   │   │       ├── TimeTrackerWidget.tsx
│   │   │       ├── TasksSection.tsx
│   │   │       ├── SpaceTasksSection.tsx
│   │   │       └── CertificationsSummary.tsx
│   │   └── utils/
│   │       ├── cn.ts
│   │       ├── sanitize.ts
│   │       ├── excelParser.ts
│   │       └── for2Importer/
│   │           ├── index.ts
│   │           ├── types.ts
│   │           ├── validation.ts
│   │           ├── caseRules.ts
│   │           ├── headerDetection.ts
│   │           ├── mapping.ts
│   │           ├── normalize.ts
│   │           ├── reader.ts
│   │           ├── sheetParser.ts
│   │           └── importer.ts
│   ├── tests/e2e/                    # Playwright tests
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── tsconfig.json
│
├── data/                             # SQLite database
└── README.md
```

## Refactorización de Código

Los archivos monolíticos originales han sido refactorizados en componentes más pequeños y mantenibles:

| Archivo Original | Líneas | Refactorizado En | Archivos |
|-----------------|--------|-----------------|----------|
| `GtiCertifications.tsx` | 1,077 | `pages/certifications/` | 20 archivos (~20-150 líneas c/u) |
| `GtiTestCases.tsx` | 990 | `pages/test-cases/` | 15 archivos (~25-170 líneas c/u) |
| `Spaces.tsx` | 977 | `pages/spaces/` | 12 archivos (~50-200 líneas c/u) |
| `CreateActivityModal.tsx` | 640 | `components/layout/CreateActivityModal/` | 13 archivos (~20-140 líneas c/u) |
| `documents.py` | 604 | `routers/documents/` | 6 archivos (~60-210 líneas c/u) |

**Total eliminado**: ~4,288 líneas en 5 archivos monolíticos
**Total creado**: ~76 archivos modularizados con responsabilidad única

## Instalación y Ejecución

### Prerrequisitos
- Python 3.8+
- Node.js 18+
- LibreOffice (para conversión PDF)

### Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# Linux/Mac
source .venv/bin/activate

pip install -r requirements.txt

python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

API Docs: http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:3000

## Tests

### Unitarios (Backend)

```bash
cd backend
pytest -v
```

### E2E (Playwright)

```bash
cd frontend
npx playwright install
npm run test:e2e
```

### TypeScript

```bash
cd frontend
npx tsc --noEmit
```

## Plantillas incluidas

El repositorio incluye la plantilla DOCX principal en `backend/assets/plantilla.docx`,
las 10 plantillas de casos en `backend/assets/excel_templates/` y los formularios
oficiales en `backend/assets/official_templates/`.

En Windows puedes instalar LibreOffice con:

```powershell
winget install --id TheDocumentFoundation.LibreOffice --exact
```

Tokens disponibles:
- `{{PROYECTO}}` - Nombre del proyecto
- `{{AMBIENTE}}` - QA, UAT, Producción
- `{{VERSION}}` - Versión
- `{{TIPO_TERMINAL}}` - Tipo de terminal
- `{{RESPONSABLE}}` - Responsable
- `{{CASE_ID}}` - ID del caso
- `{{REQ_XML}}` - XML Request
- `{{RESP_XML}}` - XML Response
- `{{OBSERVACIONES}}` - Observaciones
- `{{FECHA_INICIO}}` - Fecha

## Características Tipo Confluence

| Característica | Estado |
|----------------|--------|
| Espacios de trabajo | ✅ |
| Páginas jerárquicas (árbol) | ✅ |
| Editor WYSIWYG (TipTap) | ✅ |
| Formateo de texto | ✅ |
| Listas ordenadas/desordenadas | ✅ |
| Citas y código | ✅ |
| Historial de versiones | ✅ |
| Comentarios en páginas | ✅ |

## Migración Desde la App Original

Tu código original se ha **portado y mejorado**:

| Original (Tkinter) | Nuevo (Web) |
|---------------------|-------------|
| `docx_generator.py` | ✅ Portado |
| `template_engine.py` | ✅ Portado con mejoras |
| SQLite | ✅ SQLAlchemy ORM |
| COM Word para PDF | ✅ LibreOffice multiplataforma |
| UI escritorio | ✅ React Web moderna |

## Licencia

Proyecto interno de QA.
