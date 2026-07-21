from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, field_validator

# ─── Enum validation ────────────────────────────────────────────────

CERT_STATES = Literal[
    "nueva_solicitud",
    "validando_ambiente_qa",
    "ambiente_no_disponible",
    "validando_documentacion",
    "documentacion_incompleta",
    "pendiente_asignacion_qa",
    "tester_qa_asignado",
    "plan_pruebas_elaboracion",
    "plan_pruebas_revision",
    "plan_pruebas_aprobado",
    "guion_pruebas_elaboracion",
    "guion_pruebas_validacion_funcional",
    "guion_pruebas_aprobado",
    "pendiente_autorizacion_paso_ambiente",
    "autorizado_para_qa",
    "despliegue_en_qa",
    "validacion_seguridad",
    "ejecucion_pruebas",
    "suspendida",
    "con_defectos",
    "en_re_testing",
    "pendiente_cierre",
    "informe_elaboracion",
    "informe_revision",
    "certificada",
    "no_certificada",
    "cerrada",
]

CERT_PRIORIDADES = Literal["baja", "media", "alta", "critica"]

CERT_TIPOS = Literal["requerimiento_interno", "solicitud_entidad", "mantenimiento_preventivo", "seguimiento_defectos"]

CASE_ESTADOS = Literal["nuevo", "en_proceso", "pendiente", "fallido", "completo", "no_aplica", "re_testing", "cerrado_con_observacion"]

CASE_CLASIFICACION = Literal["obligatorio", "deseable"]

DEFECT_ESTADOS = Literal["nuevo", "en_revision", "pendiente", "resuelto", "cerrado"]

DEFECT_CLASIFICACION = Literal["bajo", "medio", "alto"]


def validate_enum(value: str, allowed: tuple, field_name: str) -> str:
    if value not in allowed:
        raise ValueError(f"{field_name} debe ser uno de: {', '.join(allowed)}")
    return value


class GtiStatusChange(BaseModel):
    id: int
    fromStatus: str = ""
    toStatus: str = ""
    changedAt: str = ""
    changedBy: str = ""
    reason: Optional[str] = None


class GtiDocChecklistItem(BaseModel):
    id: str
    label: str
    completed: bool = False
    optional: bool = False
    justificacion: str = ""


class GtiSuspensionRecord(BaseModel):
    id: int
    date: str
    cause: str
    causeLabel: str
    detail: str
    suspendedBy: str
    resumeType: Optional[str] = None
    resumedAt: Optional[str] = None
    resumedBy: Optional[str] = None


class GtiLessonLearned(BaseModel):
    id: int
    date: str
    category: str
    description: str
    impact: str
    recommendation: str
    author: str


class GtiCertificationBase(BaseModel):
    space_id: Optional[int] = None
    codigo_requerimiento: str = ""
    nombre: str = ""
    tipo: CERT_TIPOS = "requerimiento_interno"
    solicitante: str = ""
    responsable_funcional: str = ""
    administrador_qa: str = ""
    tester_qa: str = ""
    tester_qa_id: Optional[int] = None
    tester_qa_ids: List[int] = []
    estado: CERT_STATES = "nueva_solicitud"
    prioridad: CERT_PRIORIDADES = "media"
    fecha_solicitud: str = ""
    fecha_plan_inicio: str = ""
    fecha_plan_fin: str = ""
    fecha_real_inicio: Optional[str] = None
    fecha_real_fin: Optional[str] = None
    descripcion: str = ""
    documentacion: List[GtiDocChecklistItem] = []
    suspensiones: List[GtiSuspensionRecord] = []
    lecciones_aprendidas: List[GtiLessonLearned] = []
    historial_estado: List[GtiStatusChange] = []
    etiquetas: List[str] = []
    tester_qa_list: List[str] = []

    @field_validator("estado")
    @classmethod
    def validate_estado(cls, v: str) -> str:
        return validate_enum(v, CERT_STATES.__args__, "estado")

    @field_validator("prioridad")
    @classmethod
    def validate_prioridad(cls, v: str) -> str:
        return validate_enum(v, CERT_PRIORIDADES.__args__, "prioridad")

    @field_validator("tipo")
    @classmethod
    def validate_tipo(cls, v: str) -> str:
        return validate_enum(v, CERT_TIPOS.__args__, "tipo")


class GtiCertificationCreate(GtiCertificationBase):
    pass


class GtiCertificationUpdate(BaseModel):
    space_id: Optional[int] = None
    codigo_requerimiento: Optional[str] = None
    nombre: Optional[str] = None
    tipo: Optional[CERT_TIPOS] = None
    solicitante: Optional[str] = None
    responsable_funcional: Optional[str] = None
    administrador_qa: Optional[str] = None
    tester_qa: Optional[str] = None
    tester_qa_id: Optional[int] = None
    tester_qa_ids: Optional[List[int]] = None
    estado: Optional[CERT_STATES] = None
    prioridad: Optional[CERT_PRIORIDADES] = None
    fecha_solicitud: Optional[str] = None
    fecha_plan_inicio: Optional[str] = None
    fecha_plan_fin: Optional[str] = None
    fecha_real_inicio: Optional[str] = None
    fecha_real_fin: Optional[str] = None
    descripcion: Optional[str] = None
    documentacion: Optional[List[GtiDocChecklistItem]] = None
    suspensiones: Optional[List[GtiSuspensionRecord]] = None
    lecciones_aprendidas: Optional[List[GtiLessonLearned]] = None
    historial_estado: Optional[List[GtiStatusChange]] = None
    etiquetas: Optional[List[str]] = None
    tester_qa_list: Optional[List[str]] = None

    @field_validator("estado")
    @classmethod
    def validate_estado(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return validate_enum(v, CERT_STATES.__args__, "estado")
        return v

    @field_validator("prioridad")
    @classmethod
    def validate_prioridad(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return validate_enum(v, CERT_PRIORIDADES.__args__, "prioridad")
        return v

    @field_validator("tipo")
    @classmethod
    def validate_tipo(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return validate_enum(v, CERT_TIPOS.__args__, "tipo")
        return v


class GtiCertification(GtiCertificationBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class GtiTestCaseBase(BaseModel):
    certification_id: int
    identificador: str = ""
    tipo_prueba: str = "Funcional"
    origen_transaccion: str = ""
    pre_requisitos: str = ""
    nombre: str = ""
    descripcion: str = ""
    resultado_esperado: str = ""
    tipo_lectura: str = ""
    restriccion_resultado: str = ""
    clasificacion: CASE_CLASIFICACION = "obligatorio"
    evidencias: List[str] = []
    evidencia_imagenes: List[str] = []
    ip_origen: str = ""
    ip_destino: str = ""
    puerto: str = ""
    estado: CASE_ESTADOS = "nuevo"
    request: str = ""
    response: str = ""
    observaciones: str = ""
    hoja: str = ""
    etiquetas: List[str] = []

    @field_validator("estado")
    @classmethod
    def validate_estado(cls, v: str) -> str:
        return validate_enum(v, CASE_ESTADOS.__args__, "estado")

    @field_validator("clasificacion")
    @classmethod
    def validate_clasificacion(cls, v: str) -> str:
        return validate_enum(v, CASE_CLASIFICACION.__args__, "clasificacion")


class GtiTestCaseCreate(GtiTestCaseBase):
    pass


class GtiTestCaseUpdate(BaseModel):
    tipo_prueba: Optional[str] = None
    origen_transaccion: Optional[str] = None
    pre_requisitos: Optional[str] = None
    nombre: Optional[str] = None
    descripcion: Optional[str] = None
    resultado_esperado: Optional[str] = None
    tipo_lectura: Optional[str] = None
    restriccion_resultado: Optional[str] = None
    clasificacion: Optional[CASE_CLASIFICACION] = None
    evidencias: Optional[List[str]] = None
    evidencia_imagenes: Optional[List[str]] = None
    ip_origen: Optional[str] = None
    ip_destino: Optional[str] = None
    puerto: Optional[str] = None
    estado: Optional[CASE_ESTADOS] = None
    request: Optional[str] = None
    response: Optional[str] = None
    observaciones: Optional[str] = None
    hoja: Optional[str] = None
    etiquetas: Optional[List[str]] = None

    @field_validator("estado")
    @classmethod
    def validate_estado(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return validate_enum(v, CASE_ESTADOS.__args__, "estado")
        return v

    @field_validator("clasificacion")
    @classmethod
    def validate_clasificacion(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return validate_enum(v, CASE_CLASIFICACION.__args__, "clasificacion")
        return v


class GtiTestCase(GtiTestCaseBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class GtiDefectBase(BaseModel):
    certification_id: int
    test_case_id: Optional[int] = None
    identificador: str
    descripcion: str
    pasos_reproducir: str = ""
    fecha_identificacion: str = ""
    estado: DEFECT_ESTADOS = "nuevo"
    clasificacion: DEFECT_CLASIFICACION = "medio"
    evidencias: List[Any] = []
    version_producto: str = ""
    responsable_solucion: str = ""
    fecha_solucion: Optional[str] = None
    detalle_solucion: str = ""
    etiquetas: List[str] = []

    @field_validator("estado")
    @classmethod
    def validate_estado(cls, v: str) -> str:
        return validate_enum(v, DEFECT_ESTADOS.__args__, "estado")

    @field_validator("clasificacion")
    @classmethod
    def validate_clasificacion(cls, v: str) -> str:
        return validate_enum(v, DEFECT_CLASIFICACION.__args__, "clasificacion")


class GtiDefectCreate(GtiDefectBase):
    pass


class GtiDefectUpdate(BaseModel):
    descripcion: Optional[str] = None
    pasos_reproducir: Optional[str] = None
    estado: Optional[DEFECT_ESTADOS] = None
    clasificacion: Optional[DEFECT_CLASIFICACION] = None
    evidencias: Optional[List[Any]] = None
    version_producto: Optional[str] = None
    responsable_solucion: Optional[str] = None
    test_case_id: Optional[int] = None
    fecha_solucion: Optional[str] = None
    detalle_solucion: Optional[str] = None
    etiquetas: Optional[List[str]] = None

    @field_validator("estado")
    @classmethod
    def validate_estado(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return validate_enum(v, DEFECT_ESTADOS.__args__, "estado")
        return v

    @field_validator("clasificacion")
    @classmethod
    def validate_clasificacion(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return validate_enum(v, DEFECT_CLASIFICACION.__args__, "clasificacion")
        return v


class GtiDefect(GtiDefectBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class GtiMigrateRequest(BaseModel):
    certifications: List[dict] = []
    test_cases: List[dict] = []
    defects: List[dict] = []
