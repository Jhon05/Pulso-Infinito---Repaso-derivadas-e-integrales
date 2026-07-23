# Pulso Infinito v2.9

**Operación Delta–Sigma** es un videojuego web 2.5D para evaluar derivación e integración. El proyecto conserva la dinámica de vuelo, combate, encuentros opcionales y jefes del proyecto de referencia, pero presenta una identidad visual nueva y un banco matemático completamente enfocado en cálculo.

## Sectores académicos

La misión se organiza en cuatro sectores seleccionables:

1. **Órbita Fundamental**: regla de la potencia, constantes, polinomios, exponenciales, logaritmos y trigonométricas.
2. **Núcleo de Reglas**: producto, cociente, cadena y combinación de reglas.
3. **Portal Antiderivada**: antiderivadas elementales, constante de integración y sustitución.
4. **Frontera de Integración**: integración por partes y fracciones parciales.

El estudiante puede elegir entre dos y cuatro sectores. Cada sector activa automáticamente sus dos bloques internos.

## Dinámica del juego

- Nave principal **Náyade DX**, clase Vector, dibujada de forma procedimental.
- Vuelo libre con teclado, ratón y controles táctiles.
- Asteroides de preguntas, cinturones de fragmentos, drones interceptores, astros matemáticos y guardianes de sector.
- Veinticinco asteroides matemáticos obligatorios por sector, seleccionados con progresión de dificultad.
- Astros opcionales de mayor dificultad que pueden cubrir hasta dos desafíos normales.
- Oleada de enemigos y guardián al finalizar cada sector.
- Singularidad final de dos fases al completar la ruta.
- Modos **Entrenamiento** y **Evaluación**.

## Banco de preguntas

Incluye:

- 32 preguntas normales: 8 por sector.
- 8 preguntas de astros matemáticos: 2 por sector.
- 12 preguntas de guardianes: 3 por sector.
- Tipos de pregunta: selección múltiple, respuesta numérica, verdadero/falso y afirmaciones romanas.
- Visualizaciones procedimentales: gráficas, tablas, composiciones, catálogos de reglas y paneles de procedimiento.
- Fórmulas renderizadas localmente con MathJax.

## Calificación

- Desafíos normales: **4.00 puntos**.
- Guardianes de sector: **0.60 puntos** distribuidos entre los sectores elegidos.
- Singularidad final: **0.40 puntos**.
- Total: **5.00 puntos**.
- Una pista conserva el 75 % del valor del acierto.
- En Entrenamiento hay dos intentos; acertar en el segundo conserva el 60 % del valor.
- En Evaluación hay un intento y se registran incidencias de integridad.
- La quinta incidencia anula el intento y asigna nota 0.0.

## Compatibilidad

El mismo proyecto funciona como:

- sitio estático en GitHub Pages;
- paquete SCORM 1.2 para Brightspace;
- ejecución local desde un servidor web simple.

`imsmanifest.xml` se encuentra en la raíz del paquete.

## Archivos principales

- `index.html`: pantallas, HUD y paneles.
- `styles.css`: identidad visual adaptable.
- `game.js`: vuelo, combate, progreso, calificación, informe e integridad.
- `questions.js`: banco generativo de preguntas.
- `scorm.js`: comunicación SCORM 1.2.
- `mathjax-tex-svg.js`: MathJax local.
- `GUIA_DOCENTE.md`: estructura académica y personalización.

## Ejecución local

```bash
python3 -m http.server 8080
```

Abra `http://localhost:8080`.


## Cambios v1.1
- Ocho asteroides de preguntas obligatorios por sector.
- Hasta cuatro asteroides de preguntas visibles simultáneamente.
- Cinturones densos con muros de asteroides, diagonales y racimos con corredores maniobrables.
- Dos astros matemáticos especiales por sector, localizados con brújula.
- MathJax local con salida SVG y normalización de comandos LaTeX para preguntas, opciones, pistas y retroalimentación.


## Cambios v1.3 — astros ilimitados y puntaje por colisión

- Los astros matemáticos aparecen de forma indefinida mientras el sector esté activo.
- Puede haber hasta dos astros simultáneos y la brújula señala el más cercano.
- Cada astro correcto otorga un bono equivalente a tres asteroides normales; un error resta el valor de un asteroide.
- Los 25 asteroides obligatorios de cada sector solo cuentan como superados al responder correctamente.
- Respuesta correcta en asteroide: suma su valor y activa el Pulso Sigma que lo destruye.
- Respuesta incorrecta en asteroide: resta el 50 % de su valor, el asteroide escapa y no aumenta el progreso.
- Los bonos están limitados por la nota máxima de 5.0.


## Cambios v1.5 — pantalla completa, integridad, SCORM e informe

- La misión solicita pantalla completa al pulsar **INICIAR MISIÓN**; cuando la API está disponible no permite comenzar hasta autorizarla.
- Diseño adaptado a PC, portátil, tableta y celular con unidades dinámicas `dvh`, reorganización del HUD y controles táctiles.
- En evaluación se registran salida de pantalla completa, cambio de pestaña, pérdida de foco, clic derecho, copiar/cortar/pegar, navegación y atajos restringidos.
- La quinta incidencia anula el intento, fija la nota en 0.00, genera el informe y envía el resultado por SCORM 1.2.
- Consola docente protegida con la hora del dispositivo en formato militar **HHMM**.
- Informe HTML reconstruido con el estilo académico-aventura de Nexo Vectorial, MathJax SVG, métricas, integridad, desempeño por sector, plan de mejora, formulario y tarjetas detalladas.

### Correcciones técnicas v1.5

- Se corrigió la capa del `canvas`: ahora la nave, estrellas, asteroides, astros, proyectiles y partículas quedan visibles sobre el fondo.
- Cada incidencia de integridad del 1 al 4 pausa completamente el juego y muestra **JUEGO BLOQUEADO**. Para reanudar se exige la contraseña docente `HHMM`.
- La quinta incidencia conserva la regla de anulación automática con nota 0.00 y envío SCORM.
- Las preguntas de afirmaciones I–IV ya no usan siempre la combinación I, II y III; se distribuyen entre II–III–IV, I–III–IV e I–II–IV según el enunciado.


## Revisión académica v1.7 — banco verificado y MathJax corregido

- 100 preguntas normales únicas por misión: 25 por sector.
- 16 preguntas de astros matemáticos: 4 familias por sector, reutilizadas con semilla y orden variable para apariciones ilimitadas.
- 12 preguntas de guardianes: 3 por sector.
- Las familias parametrizadas cambian coeficientes, exponentes, argumentos y puntos de evaluación según la semilla de la misión.
- Las expresiones se construyen con cadenas LaTeX crudas (`String.raw`) para conservar `\dfrac`, `\int`, `\sin`, `\cos`, `\ln` y demás comandos.
- Las visualizaciones laterales son neutrales: muestran la función original o una guía de análisis, pero nunca la respuesta, la derivada ni la antiderivada correcta.
- Las preguntas I–IV guardan la veracidad de cada afirmación y recalculan la combinación correcta después de barajarla.
- Auditoría estructural ejecutada con cuatro semillas: claves válidas, opciones no duplicadas, cantidades por sector y ausencia de cadenas LaTeX dañadas.
- Auditoría MathJax: 3528 expresiones procesadas con salida SVG sin errores.
- Auditoría simbólica independiente con SymPy: 34 identidades paramétricas y 3 integrales definidas verificadas.

## Corrección crítica v1.6 — arranque del campo de vuelo

- El espacio, la nave y los primeros objetos se crean antes de mostrar el Canvas.
- El bloqueo de orientación ya no interrumpe el arranque.
- El bucle `requestAnimationFrame` siempre programa el siguiente fotograma mediante `try/finally`.
- Se añadieron cinco asteroides matemáticos y siete obstáculos iniciales para que el campo sea visible desde el primer instante.
- Un vigilante de arranque repara automáticamente el estado si el navegador retrasa el Canvas o la orientación.
- El Canvas ocupa exactamente el viewport mediante `100dvh` y no queda detrás de capas opacas.


## Sistema de nota asegurada v1.8

La nota de 5.00 se divide en partes iguales entre los mundos seleccionados. Si el estudiante selecciona `N` mundos, cada uno vale `5/N`. Al superar un mundo no final, su valor se convierte en un piso fijo que ya no puede disminuir por respuestas incorrectas, colisiones, asteroides o penalizaciones ordinarias. Solo varía el saldo correspondiente al mundo actual. En el último mundo se reserva una fracción para el nivel final; al derrotar la Singularidad Sigma, la nota se fija en 5.00. La quinta incidencia de integridad conserva su comportamiento excepcional: anula el intento y envía 0.00 a SCORM.


## Combate matemático avanzado — v1.9

- Cada escuadra contiene entre 8 y 14 interceptores según el mundo.
- Al destruir el 50 % aparece un control matemático avanzado renderizado con MathJax SVG.
- Si el estudiante acierta, la reconstrucción enemiga queda desactivada y puede eliminar la mitad restante.
- Si falla, reaparecen exactamente todos los interceptores destruidos y debe volver a alcanzar el 50 %.
- El guardián final dispone de cuatro vidas matemáticas. Cada destrucción abre una pregunta altamente compleja.
- Una respuesta correcta elimina definitivamente esa vida; una respuesta incorrecta la restaura y obliga a destruir nuevamente la misma fase.
- Solo cuatro validaciones correctas completan el nivel final y aseguran la nota 5.00.

## Interfaz compacta y navegación astral — v2.0

- Se retiró la tarjeta grande de navegación que cubría parte del campo de vuelo.
- La información esencial quedó concentrada en una banda superior compacta: fase, sector, desafíos, enemigos, racha y progreso.
- Se añadió un botón de ayuda `?` directamente en la cabecera superior.
- La brújula astral permanece visible también en tabletas y celulares, apunta al astro más cercano y describe la dirección: arriba, abajo, izquierda o derecha.
- Los astros matemáticos tienen halos, rayos, órbitas, núcleo luminoso, placa de nombre y colores propios.
- Se muestran avisos rápidos al detectar un astro, al acercarse y al entrar en distancia crítica.
- El muelle inferior quedó reservado únicamente para las funciones Docente y Finalizar.


## Versión 2.5 · Integrales parametrizadas
- Los coeficientes, exponentes, límites y constantes de integración cambian con la semilla de la misión.
- Se parametrizaron preguntas normales, astros matemáticos, guardianes y validaciones finales de los mundos de integración.
- El constructor elimina opciones visualmente repetidas mediante una clave canónica de LaTeX.
- Las familias se restringen para impedir distractores algebraicamente equivalentes en casos especiales.
- Las respuestas racionales exactas se presentan como fracciones reducidas.


## v2.7 · Teclado matemático
- Las preguntas numéricas incluyen calculadora contextual con π, e, raíz, potencias, fracciones, operaciones y paréntesis.
- Se aceptan expresiones exactas como `pi`, `π`, `3*pi/2`, `sqrt(2)`, `e^2` y multiplicación implícita como `2pi`.
- La expresión se muestra con vista previa MathJax antes de validarse.


## v2.8 · Calculadora permanente, campo despejado y guardianes múltiples
- La calculadora matemática aparece en todas las preguntas. En preguntas numéricas funciona como entrada evaluada; en selección múltiple y verdadero/falso funciona como borrador matemático.
- Se retiró la banda flotante de misión que cubría parte de los enemigos y guardianes.
- Los enemigos conservan una forma diferente por mundo.
- Mundo 1: un guardián; mundo 2: dos guardianes simultáneos; mundo 3: tres; mundo 4: cuatro.
- Cada conjunto comparte un escudo matemático inicial, pero cada guardián tiene energía y colisiones propias.
- Se añadieron 35 nuevas familias parametrizadas de integración en los mundos 3 y 4.
- Las opciones se mezclan y se evita repetir consecutivamente la posición de la respuesta correcta.


## v2.9 · HUD permanente, calculadora contextual y finalización confirmada
- La calculadora aparece únicamente en preguntas de respuesta escrita.
- La banda flotante de combate fue retirada; fase, progreso, enemigos y racha están en el HUD principal.
- Pausa, progreso, bitácora, docente, finalizar, ayuda y sonido permanecen disponibles.
- Finalizar abre una confirmación y luego genera el informe HTML detallado con MathJax y envía la nota por SCORM.
- Se añadieron familias parametrizadas en los cuatro mundos y se reforzó la eliminación de opciones repetidas.


## v3.0 · Informe matemático autónomo
- El informe renderiza todas las expresiones con MathJax SVG antes de descargarse.
- Las fórmulas quedan incrustadas en el HTML y no dependen de conexión a internet.
- Se corrigieron cadenas LaTeX que podían convertir `\frac` en caracteres de control.
- Se mejoró el tamaño y la nitidez del formulario teórico y del esquema de calificación.


## v3.2 · Integridad reforzada
- Escape se registra inmediatamente como riesgo de seguridad.
- Se controlan salida de pantalla completa, PrintScreen, cambio de foco/pestaña, clic derecho, copiar, pegar, imprimir, navegación y atajos restringidos.
- Cada incidencia muestra una alarma roja numerada y bloquea toda la misión.
- No existe botón de cierre: solo la contraseña docente puede levantar los bloqueos 1–4.
- El desbloqueo exige recuperar pantalla completa antes de continuar.
- La quinta incidencia anula el quiz, fija la nota en 0.00 y envía el resultado a SCORM 1.2.


## v3.3 · Integridad tipo Conquista Integral
- Compuerta de seguridad dedicada con contador de incidencias, detalle, penalización, contraseña docente y retorno obligatorio a pantalla completa.
- Primera incidencia: advertencia. Incidencias 2 a 4: −0.05. Quinta incidencia: quiz anulado y nota SCORM 0.00.
- Ventana de deduplicación para evitar contar Escape y fullscreenchange como dos eventos distintos.


## v3.4 · Activación real de integridad
- Los bloqueos se activan en toda misión iniciada, incluso si la pantalla inicial quedó en Entrenamiento.
- Escape/salida de pantalla completa, clic derecho, PrintScreen y cambio de foco abren inmediatamente la compuerta roja numerada.
- La quinta incidencia anula el intento y fija 0.00.
