# Guía docente — Pulso Infinito

## 1. Propósito

Pulso Infinito evalúa si el estudiante reconoce y aplica correctamente métodos de derivación e integración. La dinámica evita que la evaluación se reduzca a una sucesión de ventanas estáticas: el estudiante navega, combate y desbloquea sectores, pero los avances académicos dependen de resolver desafíos obligatorios.

## 2. Organización académica

### Sector 1 — Órbita Fundamental

- Derivada de constantes y potencias.
- Derivación término a término.
- Polinomios.
- Exponencial natural y exponenciales básicas.
- Logaritmo natural.
- Seno, coseno y tangente.
- Evaluación de la derivada en un punto.

### Sector 2 — Núcleo de Reglas

- Regla del producto.
- Regla del cociente.
- Regla de la cadena.
- Composiciones trigonométricas, exponenciales y logarítmicas.
- Identificación de las reglas necesarias antes de calcular.
- Problemas que combinan dos o tres reglas.

### Sector 3 — Portal Antiderivada

- Regla de potencia para antiderivadas.
- Polinomios, exponenciales y trigonométricas.
- Constante de integración.
- Sustitución directa.
- Selección de la función interna.
- Cambio de variable y cambio de límites en integrales definidas sencillas.

### Sector 4 — Frontera de Integración

- Fórmula de integración por partes.
- Selección de `u` y `dv`.
- Criterio LIATE como orientación.
- Aplicación repetida o tabular.
- Forma de la descomposición en fracciones parciales.
- Factores lineales distintos y repetidos.
- Cálculo de coeficientes e integración de términos logarítmicos.

## 3. Flujo de una misión

1. El estudiante selecciona entre dos y cuatro sectores.
2. En cada sector debe destruir correctamente 25 asteroides matemáticos obligatorios.
3. En cada sector pueden aparecer dos astros matemáticos opcionales; cada uno puede cubrir hasta dos desafíos si se responde correctamente.
4. Después aparece una oleada de interceptores.
5. El guardián del sector posee un escudo que solo se desactiva resolviendo una pregunta avanzada.
6. Al completar los sectores elegidos aparece la singularidad final de dos fases.
7. Se genera un informe HTML y se envía la nota a SCORM.

## 4. Distribución de la nota

- Desafíos normales: 4.00.
- Guardianes de sector: 0.60.
- Singularidad final: 0.40.
- Total: 5.00.

La ponderación de cada desafío se adapta al número de sectores elegidos.

## 5. Modos

### Entrenamiento

- Dos intentos por pregunta.
- Pistas disponibles.
- El segundo intento correcto conserva el 60 % del valor.

### Evaluación

- Un intento por pregunta.
- Registro de cambios de pestaña, pérdida de foco, salida de pantalla completa, menú contextual y atajos bloqueados.
- Primera incidencia: advertencia.
- Incidencias intermedias: descuento de 0.05.
- Quinta incidencia: intento anulado y nota 0.0.

## 6. Banco de preguntas

Cada pregunta contiene:

- sector y subtema;
- nivel de dificultad;
- tipo de respuesta;
- enunciado MathJax;
- pista;
- explicación;
- visualización procedimental;
- respuesta correcta o tolerancia numérica.

Los bancos se generan con semilla para variar valores y orden sin perder coherencia matemática.

## 7. Personalización

Los metadatos de los sectores están al comienzo de `questions.js`. Para añadir preguntas, use la misma estructura de los objetos existentes y conserve uno de estos tipos:

- `mcq`;
- `numeric`;
- `tf`;
- `roman`.

Las visualizaciones disponibles incluyen:

- `plot`;
- `model`;
- `composition`;
- `table`;
- `catalog`;
- `transformCards`.

## 8. SCORM

El proyecto usa SCORM 1.2 y reporta:

- nota mínima 0;
- nota máxima 5;
- nota obtenida;
- estado `passed`, `failed` o `incomplete`;
- ubicación de la misión;
- resumen compacto del progreso en `suspend_data`.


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


## Consola docente y contraseña

Durante la misión, el botón **DOCENTE** y el comando **FINALIZAR** solicitan una contraseña de cuatro dígitos. La contraseña es la hora actual del dispositivo en formato militar `HHMM`; por ejemplo, a las 18:07 la clave es `1807`. La validación se realiza en el momento de pulsar **VALIDAR**.

Desde la consola docente se puede descargar un informe provisional, reactivar pantalla completa o finalizar el intento y enviar la nota a SCORM.

## Integridad

En modo evaluación se registran salida de pantalla completa, cambio de pestaña o ventana, pérdida de foco, clic derecho, copiar/cortar/pegar, navegación del navegador, PrintScreen y atajos restringidos. La primera incidencia es advertencia, las incidencias 2 a 4 descuentan 0.05 y la quinta anula el intento con nota 0.00.

## Bloqueo docente de integridad v1.5

En modo Evaluación, las incidencias 1 a 4 detienen el motor y abren una ventana no cerrable. Solo se reanuda con la hora del dispositivo en formato `HHMM`. La clave acepta el minuto actual y una tolerancia de un minuto para evitar que un cambio de minuto bloquee al docente durante la escritura. La quinta incidencia anula el intento.

Las preguntas tipo I–IV fueron revisadas para que la combinación correcta no se repita sistemáticamente.


## Verificación de arranque v1.6

Al iniciar la misión deben verse inmediatamente la nave, estrellas, cinco asteroides matemáticos y obstáculos. Si el navegador cambia la orientación o tarda en redimensionar, el vigilante interno reconstruye el campo sin reiniciar la evaluación.


## Revisión académica v1.7

El banco se reconstruyó con familias matemáticas verificadas. Cada sector dispone de 25 preguntas normales y los astros cuentan con cuatro familias complejas por sector. Las imágenes auxiliares no muestran la solución. Las claves I–IV se recalculan al cambiar el orden de las afirmaciones. Se validaron las identidades con SymPy y todas las expresiones visibles con MathJax SVG.


## Calificación por mundos asegurados — v1.8

- Dos mundos seleccionados: cada mundo vale 2.50; superar el primero fija un piso de 2.50.
- Tres mundos seleccionados: cada mundo vale aproximadamente 1.67; los pisos son 1.67 y 3.33 antes del nivel final.
- Cuatro mundos seleccionados: cada mundo vale 1.25; los pisos son 1.25, 2.50 y 3.75.
- Las ganancias y penalizaciones del mundo actual se limitan al intervalo entre el piso asegurado y el techo de ese mundo.
- En el último mundo se reserva el tramo final de la nota para la Singularidad Sigma. Al superarla, la nota queda en 5.00.
- La quinta incidencia de integridad es la única excepción: anula todo el intento y fija 0.00.


## Regla de escuadras y guardián final — v1.9

Durante cada escuadra se activa una evaluación obligatoria al alcanzar el 50 % de enemigos destruidos. El fallo reconstruye todos los enemigos eliminados hasta ese punto. El guardián final debe ser destruido y validado matemáticamente cuatro veces. Cada fallo en la validación devuelve una vida al guardián.

## Interfaz de vuelo v2.0

La antigua tarjeta grande de navegación fue retirada. El estudiante consulta el estado de la misión en una banda compacta situada bajo el HUD principal. El botón de ayuda `?` abre las instrucciones completas sin ocupar permanentemente el campo de vuelo.

La brújula señala el astro matemático más cercano mediante una flecha luminosa. Además de la distancia, indica una dirección descriptiva. Los astros poseen colores y nombres diferenciados y generan avisos breves en tres niveles: detectado, cerca y muy cerca.


## Versión 2.5 · Integrales parametrizadas
- Los coeficientes, exponentes, límites y constantes de integración cambian con la semilla de la misión.
- Se parametrizaron preguntas normales, astros matemáticos, guardianes y validaciones finales de los mundos de integración.
- El constructor elimina opciones visualmente repetidas mediante una clave canónica de LaTeX.
- Las familias se restringen para impedir distractores algebraicamente equivalentes en casos especiales.
- Las respuestas racionales exactas se presentan como fracciones reducidas.


## Respuestas exactas con calculadora matemática
Las preguntas numéricas muestran un teclado matemático. El estudiante puede ingresar valores exactos con π, e, raíces, potencias, fracciones y paréntesis. Ejemplos aceptados: `π`, `3π/2`, `sqrt(2)`, `e^2`, `2pi`. La expresión se previsualiza con MathJax antes de validarse.


## Actualización v2.8
La calculadora matemática permanece disponible en todas las preguntas. Los guardianes del sector aparecen en grupos según el número del mundo: 1, 2, 3 y 4 guardianes simultáneos. La banda flotante de misión fue retirada para despejar el campo de combate. Los mundos de integración incorporan nuevas familias parametrizadas y posiciones de respuesta distribuidas.

## Actualización v2.9
- La calculadora matemática aparece únicamente cuando la respuesta debe escribirse.
- La banda flotante de combate fue retirada y sus datos se integraron al HUD superior.
- Pausa, progreso, bitácora, acceso docente, finalizar, ayuda y sonido permanecen visibles durante la misión y las preguntas.
- Finalizar solicita confirmación; al aceptar, envía la nota SCORM y genera el informe HTML detallado con MathJax.
- Los cuatro mundos incorporan nuevas familias parametrizadas y opciones aleatorizadas sin repeticiones.


## v3.0 · Informe matemático autónomo
- El informe renderiza todas las expresiones con MathJax SVG antes de descargarse.
- Las fórmulas quedan incrustadas en el HTML y no dependen de conexión a internet.
- Se corrigieron cadenas LaTeX que podían convertir `\frac` en caracteres de control.
- Se mejoró el tamaño y la nitidez del formulario teórico y del esquema de calificación.


## v3.3 · Integridad tipo Conquista Integral
- Compuerta de seguridad dedicada con contador de incidencias, detalle, penalización, contraseña docente y retorno obligatorio a pantalla completa.
- Primera incidencia: advertencia. Incidencias 2 a 4: −0.05. Quinta incidencia: quiz anulado y nota SCORM 0.00.
- Ventana de deduplicación para evitar contar Escape y fullscreenchange como dos eventos distintos.
