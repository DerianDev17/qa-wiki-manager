from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import GtiCertification, GtiTestCase, GtiDefect
from app.models.user import User
from app.config import settings
from app.routers.auth import get_current_active_user
from app.services.gti_documentation import (
    FINAL_CERTIFICATION_STATUSES,
    build_documentation_preview,
    certification_to_documentation_response,
    generate_documentation_package,
    is_download_path_allowed,
)
from app.services.gti_export_package import generate_certification_export_package
from app.schemas.gti import (
    GtiCertification as GtiCertSchema,
    GtiCertificationCreate,
    GtiCertificationUpdate,
    GtiTestCase as GtiCaseSchema,
    GtiTestCaseCreate,
    GtiTestCaseUpdate,
    GtiDefect as GtiDefectSchema,
    GtiDefectCreate,
    GtiDefectUpdate,
    GtiMigrateRequest,
)
import logging

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/gti",
    tags=["gti"],
    dependencies=[Depends(get_current_active_user)],
)

DEFECT_TRANSITIONS = {
    "nuevo": {"en_revision"},
    "en_revision": {"resuelto", "pendiente"},
    "resuelto": {"cerrado", "en_revision"},
    "pendiente": {"en_revision"},
    "cerrado": set(),
}

CLOSABLE_CERT_STATUSES = {
    "validando_ambiente_qa",
    "pendiente_cierre",
    "informe_elaboracion",
    "informe_revision",
    "certificada",
    "no_certificada",
    "cerrada",
}

COMPLETED_CASE_STATUSES = {"completo", "no_aplica", "cerrado_con_observacion"}
IN_PROGRESS_CASE_STATUSES = {"nuevo", "en_proceso", "fallido", "re_testing"}
OPEN_DEFECT_STATUSES = {"nuevo", "en_revision", "resuelto"}
FINAL_CERT_STATUSES = {"certificada", "no_certificada", "cerrada"}


class GtiCloseCertificationRequest(BaseModel):
    outcome: Literal["certificada", "no_certificada", "cerrada"]
    observation: str = ""
    closedBy: str = ""


class GtiDocumentationRequest(BaseModel):
    certification_id: int
    evidence_root: str = ""
    output_dir: str = ""
    template_path: str = ""
    include_cases_without_evidence: bool = True


class GtiAssignTesterRequest(BaseModel):
    tester_user_id: Optional[int] = None
    tester_user_ids: List[int] = []


class GtiAssignableTesterResponse(BaseModel):
    id: int
    username: str
    nombre: str
    email: str
    rol: str
    isSelf: bool = False


# ─── Helpers ─────────────────────────────────────────────────────────

def _field(item: Any, name: str, default: Any = None) -> Any:
    if isinstance(item, dict):
        return item.get(name, default)
    return getattr(item, name, default)


def _completion_percent(completed: int, total: int, empty_value: int) -> int:
    if total == 0:
        return empty_value
    return round((completed / total) * 100)


def _can_manage_certification_closure(user: User) -> bool:
    return bool(user.super_admin or user.rol == "administrador_qa")


def _can_view_all_certifications(user: User) -> bool:
    return bool(
        user.super_admin
        or user.rol in {"administrador_qa", "administrador_app"}
    )


def _assigned_tester_id_list(cert: GtiCertification) -> List[int]:
    assigned_ids: List[int] = []
    for tester_id in cert.tester_qa_ids or []:
        try:
            parsed_id = int(tester_id)
        except (TypeError, ValueError):
            continue
        if parsed_id not in assigned_ids:
            assigned_ids.append(parsed_id)
    if cert.tester_qa_id is not None and cert.tester_qa_id not in assigned_ids:
        assigned_ids.insert(0, cert.tester_qa_id)
    return assigned_ids


def _assigned_tester_ids(cert: GtiCertification) -> set[int]:
    return set(_assigned_tester_id_list(cert))


def _can_access_certification(cert: GtiCertification, user: User) -> bool:
    return _can_view_all_certifications(user) or user.id in _assigned_tester_ids(cert)


def _require_certification_access(cert: GtiCertification, user: User) -> None:
    if not _can_access_certification(cert, user):
        raise HTTPException(status_code=404, detail="GTI Certification not found")


def _accessible_certification_ids(db: Session, user: User) -> Optional[set[int]]:
    if _can_view_all_certifications(user):
        return None
    return {
        cert.id
        for cert in db.query(GtiCertification).all()
        if _can_access_certification(cert, user)
    }


def _require_certification_closure_manager(user: User) -> None:
    if not _can_manage_certification_closure(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo Admin QA o Super Admin puede cerrar o reabrir la certificacion.",
        )


def _require_certification_assignment_manager(user: User) -> None:
    if not _can_manage_certification_closure(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo Super Admin o Admin QA puede asignar certificaciones.",
        )


def _validate_assignable_tester(tester: User, current_user: User) -> None:
    if not tester.activo:
        raise HTTPException(
            status_code=400,
            detail="El Tester QA seleccionado esta inactivo.",
        )
    is_manager_assigning_self = (
        tester.id == current_user.id
        and _can_manage_certification_closure(current_user)
    )
    if tester.rol != "tester_qa" and not is_manager_assigning_self:
        raise HTTPException(
            status_code=400,
            detail="El usuario seleccionado no tiene el rol Tester QA.",
        )


def _assignment_history_entry(
    cert_status: str,
    next_status: str,
    testers: List[User],
    current_user: User,
) -> dict:
    now = datetime.now(timezone.utc)
    tester_labels = ", ".join(
        f"{tester.nombre} (@{tester.username})" for tester in testers
    )
    reason = (
        f"Tester QA asignado: {tester_labels}"
        if len(testers) == 1
        else f"Testers QA asignados: {tester_labels}"
    )
    return {
        "id": int(now.timestamp() * 1000),
        "fromStatus": cert_status,
        "toStatus": next_status,
        "changedAt": now.isoformat(),
        "changedBy": current_user.nombre or current_user.username,
        "reason": reason,
    }


def _requested_tester_ids(data: GtiAssignTesterRequest) -> List[int]:
    requested_ids = [*data.tester_user_ids]
    if data.tester_user_id is not None and not requested_ids:
        requested_ids.append(data.tester_user_id)
    unique_ids = list(dict.fromkeys(requested_ids))
    if not unique_ids:
        raise HTTPException(
            status_code=400,
            detail="Selecciona al menos un Tester QA.",
        )
    return unique_ids


def _load_assignable_testers(
    db: Session,
    tester_ids: List[int],
    current_user: User,
) -> List[User]:
    testers_by_id = {
        tester.id: tester
        for tester in db.query(User).filter(User.id.in_(tester_ids)).all()
    }
    missing_ids = [tester_id for tester_id in tester_ids if tester_id not in testers_by_id]
    if missing_ids:
        raise HTTPException(status_code=404, detail="Uno de los Testers QA seleccionados no existe.")
    testers = [testers_by_id[tester_id] for tester_id in tester_ids]
    for tester in testers:
        _validate_assignable_tester(tester, current_user)
    return testers


def _apply_tester_assignment(cert: GtiCertification, testers: List[User]) -> None:
    cert.tester_qa_id = testers[0].id
    cert.tester_qa_ids = [tester.id for tester in testers]
    cert.tester_qa = testers[0].nombre
    cert.tester_qa_list = [tester.nombre for tester in testers]


def _evaluate_closure_readiness(
    cert: GtiCertification,
    test_cases: List[GtiTestCase],
    defects: List[GtiDefect],
) -> Dict[str, Any]:
    blockers: List[str] = []
    warnings: List[str] = []
    docs = cert.documentacion or []
    required_docs = [doc for doc in docs if not _field(doc, "optional", False)]
    incomplete_docs = [doc for doc in required_docs if not _field(doc, "completed", False)]
    cases_by_id = {case.id: case for case in test_cases}

    if cert.estado == "suspendida":
        blockers.append("La certificacion esta suspendida y debe reanudarse antes del cierre.")

    if cert.estado not in CLOSABLE_CERT_STATUSES:
        blockers.append("La certificacion no esta en una fase compatible con cierre.")

    if incomplete_docs:
        blockers.append(f"Hay {len(incomplete_docs)} documento(s) de documentacion obligatoria pendiente.")

    if not test_cases:
        blockers.append("Debe existir al menos un caso de prueba antes del cierre.")

    required_cases_pending = [
        case for case in test_cases
        if case.clasificacion == "obligatorio" and case.estado not in COMPLETED_CASE_STATUSES
    ]
    if required_cases_pending:
        blockers.append(f"Hay {len(required_cases_pending)} caso(s) obligatorio(s) sin completar.")

    in_progress_cases = [case for case in test_cases if case.estado in IN_PROGRESS_CASE_STATUSES]
    if in_progress_cases:
        blockers.append(f"Hay {len(in_progress_cases)} caso(s) en estado no final.")

    open_defects = [defect for defect in defects if defect.estado in OPEN_DEFECT_STATUSES]
    if open_defects:
        blockers.append(f"Hay {len(open_defects)} defecto abierto(s) sin cerrar.")

    pending_defects = [defect for defect in defects if defect.estado == "pendiente"]
    pending_required = []
    pending_desirable = []
    for defect in pending_defects:
        related_case = cases_by_id.get(defect.test_case_id)
        if related_case and related_case.clasificacion == "deseable":
            pending_desirable.append(defect)
        else:
            pending_required.append(defect)

    if pending_required:
        blockers.append(
            f"Hay {len(pending_required)} defecto(s) Pendiente asociado(s) a casos obligatorios o sin caso deseable."
        )

    if pending_desirable:
        warnings.append(f"Hay {len(pending_desirable)} defecto(s) Pendiente asociado(s) a casos deseables.")

    required_docs_completed = len(required_docs) - len(incomplete_docs)
    docs_progress = _completion_percent(required_docs_completed, len(required_docs), 100)
    completed_cases = len([case for case in test_cases if case.estado in COMPLETED_CASE_STATUSES])
    cases_progress = _completion_percent(completed_cases, len(test_cases), 0)
    resolved_defects = len([
        defect for defect in defects
        if defect.estado == "cerrado" or defect in pending_desirable
    ])
    defects_progress = _completion_percent(resolved_defects, len(defects), 100)
    progress = round((docs_progress + cases_progress + defects_progress) / 3)

    ready = len(blockers) == 0
    return {
        "ready": ready,
        "blockers": blockers,
        "warnings": warnings,
        "recommendedOutcome": "certificada" if ready else "pendiente",
        "progress": progress,
    }


def _cert_to_response(db_cert: GtiCertification) -> dict:
    return {
        "id": db_cert.id,
        "space_id": db_cert.space_id,
        "codigoRequerimiento": db_cert.codigo_requerimiento,
        "nombre": db_cert.nombre,
        "tipo": db_cert.tipo,
        "solicitante": db_cert.solicitante,
        "responsableFuncional": db_cert.responsable_funcional,
        "administradorQA": db_cert.administrador_qa,
        "testerQA": db_cert.tester_qa,
        "testerQaId": db_cert.tester_qa_id,
        "testerQaIds": _assigned_tester_id_list(db_cert),
        "estado": db_cert.estado,
        "prioridad": db_cert.prioridad,
        "fechaSolicitud": db_cert.fecha_solicitud,
        "fechaPlanInicio": db_cert.fecha_plan_inicio,
        "fechaPlanFin": db_cert.fecha_plan_fin,
        "fechaRealInicio": db_cert.fecha_real_inicio,
        "fechaRealFin": db_cert.fecha_real_fin,
        "descripcion": db_cert.descripcion,
        "documentacion": db_cert.documentacion or [],
        "suspensiones": db_cert.suspensiones or [],
        "leccionesAprendidas": db_cert.lecciones_aprendidas or [],
        "historialEstado": db_cert.historial_estado or [],
        "etiquetas": db_cert.etiquetas or [],
        "testerQaList": db_cert.tester_qa_list or [],
        "createdAt": db_cert.created_at.isoformat() if db_cert.created_at else "",
        "updatedAt": db_cert.updated_at.isoformat() if db_cert.updated_at else "",
    }


def _case_to_response(db_case: GtiTestCase) -> dict:
    return {
        "id": db_case.id,
        "certificationId": db_case.certification_id,
        "identificador": db_case.identificador,
        "tipoPrueba": db_case.tipo_prueba,
        "origenTransaccion": db_case.origen_transaccion,
        "preRequisitos": db_case.pre_requisitos,
        "nombre": db_case.nombre,
        "descripcion": db_case.descripcion,
        "resultadoEsperado": db_case.resultado_esperado,
        "tipoLectura": db_case.tipo_lectura,
        "restriccionResultado": db_case.restriccion_resultado,
        "clasificacion": db_case.clasificacion,
        "evidencias": db_case.evidencias or [],
        "evidenciaImagenes": db_case.evidencia_imagenes or [],
        "ipOrigen": db_case.ip_origen,
        "ipDestino": db_case.ip_destino,
        "puerto": db_case.puerto,
        "estado": db_case.estado,
        "request": db_case.request or "",
        "response": db_case.response or "",
        "observaciones": db_case.observaciones,
        "hoja": db_case.hoja,
        "etiquetas": db_case.etiquetas or [],
        "createdAt": db_case.created_at.isoformat() if db_case.created_at else "",
        "updatedAt": db_case.updated_at.isoformat() if db_case.updated_at else "",
    }


def _defect_to_response(db_defect: GtiDefect) -> dict:
    return {
        "id": db_defect.id,
        "certificationId": db_defect.certification_id,
        "testCaseId": db_defect.test_case_id,
        "identificador": db_defect.identificador,
        "descripcion": db_defect.descripcion,
        "pasosReproducir": db_defect.pasos_reproducir,
        "fechaIdentificacion": db_defect.fecha_identificacion,
        "estado": db_defect.estado,
        "clasificacion": db_defect.clasificacion,
        "evidencias": db_defect.evidencias or [],
        "versionProducto": db_defect.version_producto,
        "responsableSolucion": db_defect.responsable_solucion,
        "fechaSolucion": db_defect.fecha_solucion,
        "detalleSolucion": db_defect.detalle_solucion,
        "etiquetas": db_defect.etiquetas or [],
        "createdAt": db_defect.created_at.isoformat() if db_defect.created_at else "",
        "updatedAt": db_defect.updated_at.isoformat() if db_defect.updated_at else "",
    }


def _get_defect_case(db: Session, defect: GtiDefect, payload: dict) -> Optional[GtiTestCase]:
    case_id = payload.get("test_case_id", defect.test_case_id)
    if case_id is None:
        return None
    return db.query(GtiTestCase).filter(GtiTestCase.id == case_id).first()


def _validate_defect_create(cert: GtiCertification, data: GtiDefectCreate, db: Session) -> None:
    if data.estado != "nuevo":
        raise HTTPException(status_code=400, detail="Todo defecto debe registrarse inicialmente en estado Nuevo.")
    if data.test_case_id is not None:
        case = db.query(GtiTestCase).filter(GtiTestCase.id == data.test_case_id).first()
        if not case or case.certification_id != cert.id:
            raise HTTPException(status_code=400, detail="El caso de prueba no pertenece a la certificacion del defecto.")


def _validate_defect_update(defect: GtiDefect, payload: dict, db: Session) -> None:
    next_status = payload.get("estado")
    if not next_status or next_status == defect.estado:
        return

    allowed = DEFECT_TRANSITIONS.get(defect.estado, set())
    if next_status not in allowed:
        raise HTTPException(
            status_code=400,
            detail=(
                "Transicion de defecto no permitida por el proceso. "
                "Desde Nuevo a En revision; desde En revision a Resuelto o Pendiente; "
                "desde Resuelto a Cerrado o En revision."
            ),
        )

    if next_status == "pendiente":
        case = _get_defect_case(db, defect, payload)
        if not case or case.clasificacion != "deseable":
            raise HTTPException(
                status_code=400,
                detail="El estado Pendiente solo se puede activar cuando el caso de prueba relacionado es Deseable.",
            )

    if next_status == "resuelto":
        solution_date = payload.get("fecha_solucion", defect.fecha_solucion) or ""
        solution_detail = payload.get("detalle_solucion", defect.detalle_solucion) or ""
        if not solution_date.strip() or not solution_detail.strip():
            raise HTTPException(
                status_code=400,
                detail="Para marcar Resuelto se requiere fecha de solucion y detalle de solucion.",
            )


# ─── Documentacion de evidencias ─────────────────────────────────────

@router.get("/documentation/certifications/completed")
def list_completed_documentation_certifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    certs = (
        db.query(GtiCertification)
        .filter(GtiCertification.estado.in_(FINAL_CERTIFICATION_STATUSES))
        .order_by(GtiCertification.updated_at.desc())
        .all()
    )
    return [
        certification_to_documentation_response(cert)
        for cert in certs
        if _can_access_certification(cert, current_user)
    ]


@router.post("/documentation/preview")
def preview_documentation(
    data: GtiDocumentationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cert = db.query(GtiCertification).filter(GtiCertification.id == data.certification_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")
    _require_certification_access(cert, current_user)
    if cert.estado not in FINAL_CERTIFICATION_STATUSES:
        raise HTTPException(status_code=400, detail="Solo se puede generar documentacion de certificaciones terminadas.")

    test_cases = (
        db.query(GtiTestCase)
        .filter(GtiTestCase.certification_id == cert.id)
        .order_by(GtiTestCase.identificador)
        .all()
    )
    return build_documentation_preview(cert, test_cases, data.evidence_root)


@router.post("/documentation/generate")
def generate_documentation(
    data: GtiDocumentationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cert = db.query(GtiCertification).filter(GtiCertification.id == data.certification_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")
    _require_certification_access(cert, current_user)
    if cert.estado not in FINAL_CERTIFICATION_STATUSES:
        raise HTTPException(status_code=400, detail="Solo se puede generar documentacion de certificaciones terminadas.")

    test_cases = (
        db.query(GtiTestCase)
        .filter(GtiTestCase.certification_id == cert.id)
        .order_by(GtiTestCase.identificador)
        .all()
    )
    return generate_documentation_package(
        cert=cert,
        test_cases=test_cases,
        evidence_root=data.evidence_root,
        output_dir=data.output_dir or None,
        template_path=data.template_path,
        include_cases_without_evidence=data.include_cases_without_evidence,
    )


@router.get("/documentation/download")
def download_documentation_file(path: str = Query("")):
    file_path = Path(path).expanduser()
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Archivo no encontrado")
    media_type = (
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        if file_path.suffix.lower() == ".docx"
        else "application/zip"
    )
    return FileResponse(path=str(file_path), filename=file_path.name, media_type=media_type)


# ─── Certificaciones ─────────────────────────────────────────────────

@router.get("/certifications")
def list_certifications(
    space_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(GtiCertification)
    if space_id is not None:
        query = query.filter(GtiCertification.space_id == space_id)
    certs = query.order_by(GtiCertification.created_at.desc()).all()
    return [
        _cert_to_response(cert)
        for cert in certs
        if _can_access_certification(cert, current_user)
    ]


@router.get("/certifications/{cert_id}")
def get_certification(
    cert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cert = db.query(GtiCertification).filter(GtiCertification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")
    _require_certification_access(cert, current_user)
    return _cert_to_response(cert)


@router.get("/certifications/{cert_id}/export-package")
def export_certification_package(
    cert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cert = db.query(GtiCertification).filter(GtiCertification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")
    _require_certification_access(cert, current_user)
    test_cases = (
        db.query(GtiTestCase)
        .filter(GtiTestCase.certification_id == cert_id)
        .order_by(GtiTestCase.id)
        .all()
    )
    defects = (
        db.query(GtiDefect)
        .filter(GtiDefect.certification_id == cert_id)
        .order_by(GtiDefect.id)
        .all()
    )
    package_path = generate_certification_export_package(cert, test_cases, defects)
    return FileResponse(
        path=str(package_path),
        filename=package_path.name,
        media_type="application/zip",
    )


@router.get("/certifications/{cert_id}/closure-readiness")
def get_certification_closure_readiness(
    cert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cert = db.query(GtiCertification).filter(GtiCertification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")
    _require_certification_access(cert, current_user)
    test_cases = db.query(GtiTestCase).filter(GtiTestCase.certification_id == cert_id).all()
    defects = db.query(GtiDefect).filter(GtiDefect.certification_id == cert_id).all()
    return _evaluate_closure_readiness(cert, test_cases, defects)


@router.post("/certifications/{cert_id}/close")
def close_certification(
    cert_id: int,
    data: GtiCloseCertificationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    _require_certification_closure_manager(current_user)

    cert = db.query(GtiCertification).filter(GtiCertification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")

    observation = data.observation.strip()
    if data.outcome == "no_certificada" and not observation:
        raise HTTPException(status_code=400, detail="La observacion es obligatoria para no_certificada.")

    test_cases = db.query(GtiTestCase).filter(GtiTestCase.certification_id == cert_id).all()
    defects = db.query(GtiDefect).filter(GtiDefect.certification_id == cert_id).all()
    readiness = _evaluate_closure_readiness(cert, test_cases, defects)

    hard_blockers = [
        blocker for blocker in readiness["blockers"]
        if (
            "suspendida" in blocker
            or "fase compatible" in blocker
            or "caso de prueba" in blocker
        )
    ]
    if data.outcome == "no_certificada" and hard_blockers:
        raise HTTPException(
            status_code=400,
            detail={"message": "No se puede cerrar como no_certificada.", "blockers": hard_blockers},
        )

    if data.outcome in {"certificada", "cerrada"} and not readiness["ready"]:
        raise HTTPException(
            status_code=400,
            detail={"message": "No se puede cerrar la certificacion.", "blockers": readiness["blockers"]},
        )

    now = datetime.now(timezone.utc)
    history = list(cert.historial_estado or [])
    history.append({
        "id": int(now.timestamp() * 1000),
        "fromStatus": cert.estado,
        "toStatus": data.outcome,
        "changedAt": now.isoformat(),
        "changedBy": data.closedBy.strip() or "Sistema",
        "reason": observation,
    })

    cert.estado = data.outcome
    cert.fecha_real_fin = cert.fecha_real_fin or now.date().isoformat()
    cert.historial_estado = history
    db.commit()
    db.refresh(cert)
    return _cert_to_response(cert)


@router.get("/assignable-testers", response_model=List[GtiAssignableTesterResponse])
def list_assignable_testers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    _require_certification_assignment_manager(current_user)
    testers = (
        db.query(User)
        .filter(User.rol == "tester_qa", User.activo.is_(True))
        .order_by(User.nombre.asc(), User.username.asc())
        .all()
    )
    if current_user.id not in {tester.id for tester in testers}:
        testers.insert(0, current_user)
    return [
        GtiAssignableTesterResponse(
            id=tester.id,
            username=tester.username,
            nombre=tester.nombre,
            email=tester.email,
            rol=tester.rol,
            isSelf=tester.id == current_user.id,
        )
        for tester in testers
    ]


@router.post("/certifications/{cert_id}/assign-tester")
def assign_tester_to_certification(
    cert_id: int,
    data: GtiAssignTesterRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    _require_certification_assignment_manager(current_user)

    cert = db.query(GtiCertification).filter(GtiCertification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")
    if cert.estado in FINAL_CERT_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="No se puede reasignar una certificacion cerrada.",
        )

    testers = _load_assignable_testers(
        db,
        _requested_tester_ids(data),
        current_user,
    )

    previous_status = cert.estado
    next_status = (
        "tester_qa_asignado"
        if previous_status == "pendiente_asignacion_qa"
        else previous_status
    )
    history = list(cert.historial_estado or [])
    history.append(_assignment_history_entry(previous_status, next_status, testers, current_user))

    _apply_tester_assignment(cert, testers)
    cert.estado = next_status
    cert.historial_estado = history
    db.commit()
    db.refresh(cert)
    return _cert_to_response(cert)


@router.post("/certifications", status_code=status.HTTP_201_CREATED)
def create_certification(
    data: GtiCertificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    payload = data.model_dump()
    tester_user_id = payload.pop("tester_qa_id", None)
    tester_user_ids = payload.pop("tester_qa_ids", [])
    payload["documentacion"] = payload.get("documentacion") or []
    payload["suspensiones"] = payload.get("suspensiones") or []
    payload["lecciones_aprendidas"] = payload.get("lecciones_aprendidas") or []
    payload["historial_estado"] = payload.get("historial_estado") or []
    payload["etiquetas"] = payload.get("etiquetas") or []

    requested_tester_ids = list(dict.fromkeys(tester_user_ids or []))
    if tester_user_id is not None and not requested_tester_ids:
        requested_tester_ids.append(tester_user_id)

    if requested_tester_ids:
        _require_certification_assignment_manager(current_user)
        testers = _load_assignable_testers(db, requested_tester_ids, current_user)
        previous_status = payload.get("estado") or "nueva_solicitud"
        payload["tester_qa_id"] = testers[0].id
        payload["tester_qa_ids"] = [tester.id for tester in testers]
        payload["tester_qa"] = testers[0].nombre
        payload["tester_qa_list"] = [tester.nombre for tester in testers]
        payload["estado"] = "tester_qa_asignado"
        payload["historial_estado"] = [
            *payload["historial_estado"],
            _assignment_history_entry(
                previous_status,
                "tester_qa_asignado",
                testers,
                current_user,
            ),
        ]

    cert = GtiCertification(**payload)
    db.add(cert)
    db.commit()
    db.refresh(cert)
    return _cert_to_response(cert)


@router.put("/certifications/{cert_id}")
def update_certification(
    cert_id: int,
    data: GtiCertificationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cert = db.query(GtiCertification).filter(GtiCertification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")
    _require_certification_access(cert, current_user)
    payload = data.model_dump(exclude_unset=True)
    assignment_fields = {"tester_qa", "tester_qa_id", "tester_qa_ids", "tester_qa_list"}
    if assignment_fields.intersection(payload) and not _can_manage_certification_closure(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo Super Admin o Admin QA puede cambiar el equipo asignado.",
        )
    next_status = payload.get("estado")
    if next_status in FINAL_CERT_STATUSES and next_status != cert.estado:
        raise HTTPException(
            status_code=400,
            detail="Los estados finales deben gestionarse desde el endpoint de cierre de certificacion.",
        )
    if cert.estado in FINAL_CERT_STATUSES and next_status and next_status != cert.estado:
        _require_certification_closure_manager(current_user)
    for key, value in payload.items():
        setattr(cert, key, value)
    db.commit()
    db.refresh(cert)
    return _cert_to_response(cert)


@router.delete("/certifications/{cert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_certification(
    cert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cert = db.query(GtiCertification).filter(GtiCertification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")
    _require_certification_access(cert, current_user)
    db.delete(cert)
    db.commit()


# ─── Casos de Prueba ─────────────────────────────────────────────────

@router.get("/test-cases")
def list_test_cases(
    certification_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(GtiTestCase)
    if certification_id is not None:
        query = query.filter(GtiTestCase.certification_id == certification_id)
    accessible_ids = _accessible_certification_ids(db, current_user)
    if accessible_ids is not None:
        query = query.filter(GtiTestCase.certification_id.in_(accessible_ids))
    cases = query.order_by(GtiTestCase.id).all()
    return [_case_to_response(c) for c in cases]


@router.get("/test-cases/{case_id}")
def get_test_case(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    case = db.query(GtiTestCase).filter(GtiTestCase.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="GTI TestCase not found")
    cert = db.query(GtiCertification).filter(GtiCertification.id == case.certification_id).first()
    if not cert or not _can_access_certification(cert, current_user):
        raise HTTPException(status_code=404, detail="GTI TestCase not found")
    return _case_to_response(case)


@router.post("/test-cases", status_code=status.HTTP_201_CREATED)
def create_test_case(
    data: GtiTestCaseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cert = db.query(GtiCertification).filter(GtiCertification.id == data.certification_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")
    _require_certification_access(cert, current_user)
    case = GtiTestCase(**data.model_dump())
    db.add(case)
    db.commit()
    db.refresh(case)
    return _case_to_response(case)


@router.put("/test-cases/{case_id}")
def update_test_case(
    case_id: int,
    data: GtiTestCaseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    case = db.query(GtiTestCase).filter(GtiTestCase.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="GTI TestCase not found")
    cert = db.query(GtiCertification).filter(GtiCertification.id == case.certification_id).first()
    if not cert or not _can_access_certification(cert, current_user):
        raise HTTPException(status_code=404, detail="GTI TestCase not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(case, key, value)
    db.commit()
    db.refresh(case)
    return _case_to_response(case)


@router.delete("/test-cases/{case_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_test_case(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    case = db.query(GtiTestCase).filter(GtiTestCase.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="GTI TestCase not found")
    cert = db.query(GtiCertification).filter(GtiCertification.id == case.certification_id).first()
    if not cert or not _can_access_certification(cert, current_user):
        raise HTTPException(status_code=404, detail="GTI TestCase not found")
    db.delete(case)
    db.commit()


# ─── Defectos ────────────────────────────────────────────────────────

@router.get("/defects")
def list_defects(
    certification_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(GtiDefect)
    if certification_id is not None:
        query = query.filter(GtiDefect.certification_id == certification_id)
    accessible_ids = _accessible_certification_ids(db, current_user)
    if accessible_ids is not None:
        query = query.filter(GtiDefect.certification_id.in_(accessible_ids))
    defects = query.order_by(GtiDefect.id).all()
    return [_defect_to_response(d) for d in defects]


@router.get("/defects/{defect_id}")
def get_defect(
    defect_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    defect = db.query(GtiDefect).filter(GtiDefect.id == defect_id).first()
    if not defect:
        raise HTTPException(status_code=404, detail="GTI Defect not found")
    cert = db.query(GtiCertification).filter(GtiCertification.id == defect.certification_id).first()
    if not cert or not _can_access_certification(cert, current_user):
        raise HTTPException(status_code=404, detail="GTI Defect not found")
    return _defect_to_response(defect)


@router.post("/defects", status_code=status.HTTP_201_CREATED)
def create_defect(
    data: GtiDefectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cert = db.query(GtiCertification).filter(GtiCertification.id == data.certification_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="GTI Certification not found")
    _require_certification_access(cert, current_user)
    _validate_defect_create(cert, data, db)
    defect = GtiDefect(**data.model_dump())
    db.add(defect)
    db.commit()
    db.refresh(defect)
    return _defect_to_response(defect)


@router.put("/defects/{defect_id}")
def update_defect(
    defect_id: int,
    data: GtiDefectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    defect = db.query(GtiDefect).filter(GtiDefect.id == defect_id).first()
    if not defect:
        raise HTTPException(status_code=404, detail="GTI Defect not found")
    cert = db.query(GtiCertification).filter(GtiCertification.id == defect.certification_id).first()
    if not cert or not _can_access_certification(cert, current_user):
        raise HTTPException(status_code=404, detail="GTI Defect not found")
    payload = data.model_dump(exclude_unset=True)
    _validate_defect_update(defect, payload, db)
    for key, value in payload.items():
        setattr(defect, key, value)
    db.commit()
    db.refresh(defect)
    return _defect_to_response(defect)


@router.delete("/defects/{defect_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_defect(
    defect_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    defect = db.query(GtiDefect).filter(GtiDefect.id == defect_id).first()
    if not defect:
        raise HTTPException(status_code=404, detail="GTI Defect not found")
    cert = db.query(GtiCertification).filter(GtiCertification.id == defect.certification_id).first()
    if not cert or not _can_access_certification(cert, current_user):
        raise HTTPException(status_code=404, detail="GTI Defect not found")
    db.delete(defect)
    db.commit()


# ─── Migración desde localStorage ───────────────────────────────────

@router.post("/migrate")
def migrate_from_localstorage(data: GtiMigrateRequest, db: Session = Depends(get_db)):
    created_certs = 0
    created_cases = 0
    created_defects = 0

    for c in data.certifications:
        payload = {
            "space_id": c.get("space_id") or c.get("spaceId"),
            "codigo_requerimiento": c.get("codigoRequerimiento", ""),
            "nombre": c.get("nombre", ""),
            "tipo": c.get("tipo", "requerimiento_interno"),
            "solicitante": c.get("solicitante", ""),
            "responsable_funcional": c.get("responsableFuncional", ""),
            "administrador_qa": c.get("administradorQA", ""),
            "tester_qa": c.get("testerQA", ""),
            "estado": c.get("estado", "nueva_solicitud"),
            "prioridad": c.get("prioridad", "media"),
            "fecha_solicitud": c.get("fechaSolicitud", ""),
            "fecha_plan_inicio": c.get("fechaPlanInicio", ""),
            "fecha_plan_fin": c.get("fechaPlanFin", ""),
            "fecha_real_inicio": c.get("fechaRealInicio"),
            "fecha_real_fin": c.get("fechaRealFin"),
            "descripcion": c.get("descripcion", ""),
            "documentacion": c.get("documentacion") or [],
            "suspensiones": c.get("suspensiones") or [],
            "lecciones_aprendidas": c.get("leccionesAprendidas") or [],
            "historial_estado": c.get("historialEstado") or [],
            "etiquetas": c.get("etiquetas") or [],
        }
        existing = db.query(GtiCertification).filter(GtiCertification.id == c.get("id")).first()
        if not existing:
            db.add(GtiCertification(id=c.get("id"), **payload))
            created_certs += 1

    for tc in data.test_cases:
        existing = db.query(GtiTestCase).filter(GtiTestCase.id == tc.get("id")).first()
        if not existing:
            db.add(GtiTestCase(
                id=tc.get("id"),
                certification_id=tc.get("certificationId"),
                identificador=tc.get("identificador", ""),
                tipo_prueba=tc.get("tipoPrueba", "Funcional"),
                origen_transaccion=tc.get("origenTransaccion", ""),
                pre_requisitos=tc.get("preRequisitos", ""),
                nombre=tc.get("nombre", ""),
                descripcion=tc.get("descripcion", ""),
                resultado_esperado=tc.get("resultadoEsperado", ""),
                tipo_lectura=tc.get("tipoLectura", ""),
                restriccion_resultado=tc.get("restriccionResultado", ""),
                clasificacion=tc.get("clasificacion", "obligatorio"),
                evidencias=tc.get("evidencias") or [],
                evidencia_imagenes=tc.get("evidenciaImagenes") or [],
                ip_origen=tc.get("ipOrigen", ""),
                ip_destino=tc.get("ipDestino", ""),
                puerto=tc.get("puerto", ""),
                estado=tc.get("estado", "nuevo"),
                observaciones=tc.get("observaciones", ""),
                hoja=tc.get("hoja", ""),
                etiquetas=tc.get("etiquetas") or [],
            ))
            created_cases += 1

    for d in data.defects:
        existing = db.query(GtiDefect).filter(GtiDefect.id == d.get("id")).first()
        if not existing:
            db.add(GtiDefect(
                id=d.get("id"),
                certification_id=d.get("certificationId"),
                test_case_id=d.get("testCaseId"),
                identificador=d.get("identificador", ""),
                descripcion=d.get("descripcion", ""),
                pasos_reproducir=d.get("pasosReproducir", ""),
                fecha_identificacion=d.get("fechaIdentificacion", ""),
                estado=d.get("estado", "nuevo"),
                clasificacion=d.get("clasificacion", "medio"),
                evidencias=d.get("evidencias") or [],
                version_producto=d.get("versionProducto", ""),
                responsable_solucion=d.get("responsableSolucion", ""),
                fecha_solucion=d.get("fechaSolucion"),
                detalle_solucion=d.get("detalleSolucion", ""),
                etiquetas=d.get("etiquetas") or [],
            ))
            created_defects += 1

    db.commit()
    return {
        "message": "Migración completada",
        "certifications": created_certs,
        "testCases": created_cases,
        "defects": created_defects,
    }
