---
name: mejorar-accessibility
description: Skill para auditar, priorizar y corregir problemas de accesibilidad web (WCAG)
license: MIT
compatibility: opencode
metadata:
  audience: desarrolladores, QA, diseño
  workflow: accessibility
---

## Qué hago

- Ejecuto auditorías de accesibilidad automatizadas y manuales.
- Identifico violaciones WCAG (2.1/2.2) y problemas críticos: navegación por teclado, labels, contrastes.
- Proporciono un plan de corrección priorizado con snippets y pruebas reproducibles.

## Cuándo usarme

Usa esta skill antes de lanzamientos, auditorías de cumplimiento o cuando se detecten problemas de usabilidad para usuarios con discapacidad.

## Entradas

- Alcance: `site`, `route`, o `component`.
- URLs o rutas a auditar.
- Herramientas preferidas: `axe`, `Lighthouse`, `pa11y` (opcional).

## Proceso (pasos)

1. Recolectar contexto: frameworks (React), librerías de UI, y criterios de prioridad.
2. Ejecutar pruebas automáticas (`axe` CLI, Lighthouse accessibility) y generar reportes.
3. Revisar manualmente: navegación por teclado, focus order, roles ARIA y estados.
4. Comprobar contraste de color y alternativas para media (alt text, captions).
5. Priorizar fixes por severidad y frecuencia de uso; proponer cambios y snippets (HTML/React).
6. Generar checklist de QA con pasos manuales y automáticos.

## Puntos de decisión

- Si una librería UI causa la mayoría de problemas, evaluar upgrade o parche en wrappers.
- Para issues visuales (contrast), priorizar parches de CSS y tokens de diseño.

## Criterios de calidad / éxito

- Cumplimiento de WCAG 2.1 AA en las páginas críticas.
- Eliminación de fallos críticos reportados por `axe` y validación manual de navegación.
- Documentación de cambios y pruebas de regresión.

## Resultados

- Informe de auditoría con fallos, severidad y correcciones propuestas.
- Snippets de código y comandos para pruebas (`npx axe` / `lighthouse --only-categories=accessibility`).
- Checklist de verificación manual para QA.

## Ejemplos de prompts

- "Audita la accesibilidad de la ruta `/page` y devuelve 10 correcciones priorizadas con snippets React." 
- "Genera un checklist de pruebas manuales de accesibilidad para QA." 

## Iteración y seguimiento

- Re-ejecutar pruebas automáticas después de las correcciones y validar con pruebas manuales.
- Si persisten fallos, proponer cambios en la arquitectura de componentes o librerías UI.

## Skills relacionados

- `mejorar-performance` — para asegurar que las optimizaciones no rompan la accesibilidad.
---
