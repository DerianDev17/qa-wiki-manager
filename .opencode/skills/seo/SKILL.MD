---
name: mejorar-seo
description: Guía práctica y checklist para auditar y mejorar el SEO técnico y de contenido
license: MIT
compatibility: opencode
metadata:
  audience: desarrolladores, contenido
  workflow: seo
---

## Qué hago

- Realizo una auditoría SEO técnica y de contenido.
- Identifico problemas de indexación, meta tags, estructura y datos estructurados.
- Propongo acciones priorizadas (impacto/esfuerzo) y comandos/tests reproducibles.

## Cuándo usarme

Usa esta skill cuando necesites mejorar la visibilidad orgánica: auditorías, optimizaciones on-page o preparación para migraciones.

## Entradas

- Alcance: `site`, `routes`, `content` (opcional). Si no se especifica, se preguntará.
- URLs o sitemap a auditar.
- Acceso a Search Console / Analytics (opcional).

## Proceso (pasos)

1. Recolectar contexto: sitemap, hosting, framework (React/Vite), y metas de negocio.
2. Crawlear el sitio (e.g., `crawler`, `Screaming Frog` o `site:` checks) para detectar páginas no indexables.
3. Revisar meta tags, headings, canonicales, y status codes.
4. Verificar datos estructurados (JSON-LD) y rich snippets.
5. Identificar issues de contenido: thin content, duplicados, keywords mal orientadas.
6. Proponer optimizaciones técnicas: mejorar robots.txt, sitemaps, redirects 301, y velocidad (Core Web Vitals).
7. Priorizar acciones por impacto/esfuerzo y generar checklist de implementación.

## Puntos de decisión

- Si hay problemas de crawling por infraestructura, recomendar ajustes de hosting/CDN o robots.
- Si el contenido es insuficiente, recomendar estrategia de contenido sobre reworking técnico.

## Criterios de calidad / éxito

- Aumento en páginas indexadas y cobertura limpia en Search Console.
- Mejoras medibles en CTR orgánico y posiciones para keywords objetivo.
- No romper URLs existentes; todas las redirecciones deben estar documentadas.

## Resultados

- Informe priorizado con problemas detectados y acciones concretas.
- Checklist de implementación con comandos y ejemplos (e.g., `curl -I` para verificar status codes).
- Recomendaciones de medición (Search Console, Google Analytics, log-based metrics).

## Ejemplos de prompts

- "Audita el SEO técnico del `site` y sugiere 10 acciones priorizadas con comandos para verificar cada una."
- "Revisa los meta tags y canonicales de estas URLs: [lista], y sugiere correcciones."

## Iteración y seguimiento

- Aplicar cambios, re-crawlear y comparar métricas de cobertura e impresiones.
- Si las mejoras no generan ganancia, iterar en contenido o estructura de temas.

## Skills relacionados

- `mejorar-performance` — para alinear mejoras de velocidad con SEO.
---
