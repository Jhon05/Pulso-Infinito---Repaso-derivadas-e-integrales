# Despliegue de Pulso Infinito v2.7

## GitHub Pages

1. Descomprime el ZIP.
2. Sube **el contenido de la carpeta**, dejando `index.html` en la raíz del repositorio.
3. En GitHub abre **Settings → Pages**.
4. Selecciona **Deploy from a branch**, rama `main` y carpeta `/root`.
5. Guarda y abre la URL publicada.

`imsmanifest.xml` puede permanecer en el repositorio: no interfiere con GitHub Pages.

## Brightspace SCORM 1.2

1. No descomprimas el ZIP para cargarlo en Brightspace.
2. En el curso crea o agrega un objeto SCORM y carga el ZIP completo.
3. Brightspace detectará `imsmanifest.xml` en la raíz.
4. La calificación se envía en `cmi.core.score.raw`, con mínimo 0 y máximo 5.
5. Al finalizar se envía `passed` o `failed`; la quinta incidencia usa `failed` y ubicación `integrity-disqualified`.

## Integridad

El control se activa únicamente en modo **Evaluación**. Las acciones detectables por el navegador generan bloqueos numerados. Cada bloqueo exige autorización docente. Al quinto bloqueo el intento termina con nota 0.00.


## v3.0 · Informe matemático autónomo
- El informe renderiza todas las expresiones con MathJax SVG antes de descargarse.
- Las fórmulas quedan incrustadas en el HTML y no dependen de conexión a internet.
- Se corrigieron cadenas LaTeX que podían convertir `\frac` en caracteres de control.
- Se mejoró el tamaño y la nitidez del formulario teórico y del esquema de calificación.


## v3.3 · Integridad tipo Conquista Integral
- Compuerta de seguridad dedicada con contador de incidencias, detalle, penalización, contraseña docente y retorno obligatorio a pantalla completa.
- Primera incidencia: advertencia. Incidencias 2 a 4: −0.05. Quinta incidencia: quiz anulado y nota SCORM 0.00.
- Ventana de deduplicación para evitar contar Escape y fullscreenchange como dos eventos distintos.
