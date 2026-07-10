---
name: mejorar-performance
description: Guía y checklist automatizada para identificar y mejorar el performance de la aplicación
license: MIT
compatibility: opencode
metadata:
  audience: desarrolladores
  workflow: performance
---

## Qué hago

- Analizo y sintetizo una lista de acciones para mejorar el rendimiento (frontend/backend)
- Propongo métricas, pruebas y prioridades (impacto/esfuerzo)
- Genero checklists reproducibles y comandos/ejemplos para medir antes/después

## Cuándo usarme

Usa esta skill cuando quieras planificar o ejecutar una mejora de performance: auditorías, optimizaciones y mediciones.
Si hay ambigüedad sobre el alcance (solo frontend, backend o ambos), la skill preguntará.

## Entradas

- Alcance: `frontend`, `backend` o `full-stack` (opcional; si no se da, se pregunta)
- Prioridad: `rápido`, `prioritario`, `programado` (opcional)
- Acceso a repositorio y entorno de ejecución (URLs, comandos de prueba)

## Proceso (pasos)

1. Recopilar contexto: stack (React/Vite, Python/FastAPI), métricas actuales, y escenarios críticos.
2. Ejecutar auditoría rápida: Lighthouse (frontend), traces/apm (backend), y pruebas de carga básicas.
3. Identificar hotspots: tiempos de carga, consultas lentas, operaciones sin caché, assets pesados.
4. Priorizar mejoras por impacto/esfuerzo; proponer 3-5 acciones concretas.
5. Generar checklist de implementación con comandos o snippets (e.g., `npm run build -- --profile`, consultas SQL con EXPLAIN).
6. Definir métricas de éxito y cómo medir (antes/después), incluir comandos y endpoints de prueba.
7. Sugerir pasos de validación y regresión para asegurar estabilidad.

## Puntos de decisión

- Si la auditoría muestra problemas de infraestructura (CPU/memory), recomendar escalado o tuning en vez de cambios de código.
- Si el problema es de assets (imágenes, bundles grandes), priorizar optimización de frontend y CDN.
- Si hay consultas SQL lentas, proponer índices o refactorización con ejemplos `EXPLAIN`.

## Criterios de calidad / éxito

- Reducción medible en métricas clave (p. ej. Time to Interactive, P95 latency) por al menos 20% o según objetivo acordado.
- No introducir regresiones funcionales; todas las optimizaciones deben tener pruebas automatizadas o pasos de validación.
- Documentación clara de cambios y comandos reproducibles para replicar mediciones.

## Resultados

- Documento con lista priorizada de acciones y motivos.
- Checklist de implementación con comandos/snippets.
- Scripts o comandos de medición para comparar antes/después.

## Ejemplos de prompts

- "Audita el performance del `frontend` y sugiere 5 mejoras rápidas con comandos para medir antes/después."
- "Revisa queries lentas en el `backend` y propone índices o reescrituras con ejemplos de `EXPLAIN`."
- "Genera checklist para reducir bundle size en React/Vite y comandos para crear un build profilado."

## Iteración y seguimiento

- Después de aplicar cambios, ejecutar nuevamente las mediciones y comparar contra las métricas de éxito.
- Si las mejoras no alcanzan el objetivo, re-evaluar priorización o escalar a optimizaciones más profundas.

## Skills relacionados

- `agent-customization` — para crear/ajustar esta skill.
---