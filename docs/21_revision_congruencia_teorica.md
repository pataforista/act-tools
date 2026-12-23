# REVISIÓN DE CONGRUENCIA TEÓRICA Y UX
## Sistema Clínico ACT — PWA v1.x
**Fecha:** 2026-12-22 · **Alcance:** todas las herramientas: qué proceso dicen trabajar y qué hace realmente la persona al usarlas.

No añade módulos, puntuaciones ni promesas de alivio. Si algo aquí contradice el Marco Canónico, prevalece el Marco.

---

## 1. Hallazgos y cambios por herramienta

| Herramienta | Qué hacía | Qué hace ahora |
|---|---|---|
| Hexaflex | Mostraba Análisis funcional como si fuera un proceso y fundía Defusión con Aceptación | Los seis procesos; Análisis funcional es una herramienta aparte. Triflex agrupa los pilares de dos en dos |
| Títulos | «Lucha» aparecía bajo Defusión y «Cielo y Clima» bajo Momento presente | El título nombra el proceso de la herramienta abierta |
| Visualizador | Inclinación y espejo no producían ningún cambio visible | Cambia la forma, el mensaje es el mismo |
| Hojas | Las hojas no cruzaban y giraban hasta quedar ilegibles | Entran a la vista, cruzan y vuelven |
| Radio | Bajar el volumen encogía u ocultaba el mensaje (control del pensamiento) | «Atención que le das»: el mensaje sigue legible. La repetición no promete que pierda peso |
| Lucha | Daba por hecho que había lucha, contaba segundos y sugería alivio | Pregunta primero. La barra de la emoción no cambia; solo cambia la del esfuerzo |
| STOP | Decía «no cambies la respiración» mientras marcaba un ritmo | Sin ritmo |
| 5 Sentidos | Cuenta atrás y «Ejercicio completado» | El número es una invitación; cierra con «Nota que sigues aquí» |
| Diana | «Al centro» se guardaba igual que «sin marcar»: la cercanía máxima desaparecía del resumen | Se distinguen. Pregunta por acciones recientes, no por compromiso |
| Paso mínimo | «24 h» frente a «Esta semana»; se perdía en la hoja si había otra acción | Hoy / Esta semana; siempre aparece |
| FEAR → DARE | Recorrido obligatorio y nombres distintos según la pantalla | Se empieza por la barrera más viva; nombres unificados |
| Matriz ACT (antes Matrix Swipe) | No había gesto de deslizar y el botón de mover no funcionaba | Se toca el cuadrante para poner o mover. Conducta arriba, interior abajo. Azul y naranja, no verde y rojo |
| Coste de evitar (DOTS) | «Otros» trataba pedir apoyo como evitación | «Dejar de ir o hacer» (*Opting out*) |
| Vaso de estrés | La app asignaba porcentajes a cada problema | La persona dice «pesa poco / pesa / pesa mucho». Más espacio es un vaso mayor con la misma carga |
| SOS | Círculo desfasado de las palabras; 5-4-3-2-1 no añadía nada si se abría sobre 5 Sentidos | Un solo reloj; la herramienta funciona. Declara que no evalúa riesgo |
| Resumen | Radar de 0 a 1 (excluido por `04_matriz_de_riesgo.md` §4); marcaba Valores en una sesión vacía | Lista de sí o no: qué procesos aparecieron |

## 2. Interfaz

- SOS está en la barra superior fija: siempre a mano y nunca encima de un control.
- Todas las pestañas a la vista, preguntas como etiquetas visibles en lugar de textos que se borran al escribir.
- Objetivos táctiles de 44 px (32 px en los botones de quitar), contraste mínimo 5:1 en los colores de texto de ambos temas, uso con teclado, movimiento reducido y pantallas de 320 px.
- Se retiró el botón «Guardar»: la app no conserva sesiones y el aviso prometía lo contrario. El respaldo es el `.json`.

### Lenguaje visual compartido con «Valores del Valle» (2026-12-22)

Cambia la forma, no el propósito clínico. Se adoptan la paleta, las tarjetas, la barra de herramientas y las escenas ilustradas de la app hermana.

- **Hojas.** Las hojas nunca se tapan entre sí. Todas vuelven, en tono otoñal: en «Valores» vuelven cada vez menos, y aquí eso prometería que mirarlas las elimina.
- **Lucha.** Escena de la cuerda con el monstruo. El monstruo es idéntico en ambas posiciones; solo cambian las manos.
- **Cielo y Clima.** Valle fijo y nubes que no se enciman al añadirlas.
- **Diana.** Un color por área, siempre junto a su número.
- **No se trajo** por contradecir `04` §4, `11` y `19` §5: conteo de pensamientos, puntajes de la Diana, logros, historial de reflexiones y personaje que comenta.

## 3. Compatibilidad

Los `.json` anteriores se cargan. En la Diana, un área antigua en (0, 0) se lee como «sin marcar», porque el formato viejo no permite distinguirla del centro. Los estilos de un archivo importado se validan antes de usarse.

## 4. Decisiones del propietario (2026-12-22)

1. **Diana:** solo áreas de vida. No se añade campo para escribir el valor.
2. **Especificaciones:** se actualizan. Ver `22_enmienda_v1.1.md` y `23_herramientas_transversales.md`.
3. **Matriz:** se pidió contrastar con otras fuentes. Resultado en la sección 5.

Esta revisión comprueba congruencia conceptual. No evalúa eficacia, usabilidad con pacientes ni la validez de la Diana como medida.

## 5. Cómo disponen la Matriz otras fuentes

| Fuente | Arriba | Abajo | «Alejarse» |
|---|---|---|---|
| Polk y Schoendorff, Praxis | Conducta que todos pueden ver | Mundo interior; importante abajo a la derecha | De la experiencia no deseada |
| App de Utah State University | Conducta observable | Experiencia mental | No consta en el extracto |
| Therapy Resource (hoja de trabajo) | Conducta observable | Interior y valores | No consta en el extracto |
| Paz & Felicidad, basada en Polk | Experiencia externa | Experiencia interna | Del malestar |
| Contextual Consulting | Experiencia interna | — | No consta en el extracto |
| Observing Solution | Ejes intercambiados | Ejes intercambiados | No consta en el extracto |
| *Choice Point* de Harris (otra herramienta) | No aplica | No aplica | De los valores |

**Decisión:** conducta arriba e interior abajo, por ser la disposición de los autores de la herramienta y la más repetida. «Alejarse» se escribe completo, «del malestar», porque Harris advierte que en la Matriz no significa alejarse de los valores.

**Cotejo (2026-12-23):** verificado contra la disposición descrita en *The Essential Guide to the ACT Matrix* (Polk y Schoendorff): eje vertical = experiencia de los cinco sentidos arriba / experiencia mental abajo; eje horizontal = movimientos de alejamiento (izquierda, para escapar de experiencias internas no deseadas) / movimientos de acercamiento (derecha, hacia lo que importa). Los cuatro cuadrantes coinciden con lo implementado: interior-alejamiento (abajo-izquierda), exterior-alejamiento (arriba-izquierda), interior-acercamiento (abajo-derecha) y exterior-acercamiento (arriba-derecha).

## 6. Fuentes consultadas

- Seis procesos: https://contextualscience.org/six_core_processes_act
- Matriz, Polk y Schoendorff: https://www.praxiscet.com/posts/moving-toward-what-is-important-intro-act-matrix/
- Matriz, app de Utah State: https://www.utahact.com/uploads/5/1/3/4/51340265/the_acceptance_and_commitment_therapy_matrix_mobile_app__a_pilot.pdf
- Matriz, hoja de trabajo: https://www.therapyresource.net/worksheets/act-matrix
- Matriz, en español: http://pazyfelicidad.org/matrix_guia_valores.pdf
- Disposición distinta: https://contextualconsulting.co.uk/knowledge/therapy-approaches/the-act-matrix/ y https://observingsolution.com/library/techniques/act-matrix/
- Choice Point, Harris: https://www.actmindfully.com.au/wp-content/uploads/2018/10/Choice-Point-2.0-An-Overview-Russ-Harris-Updated-October-2018.pdf
- DOTS: https://psychwire.com/free-resources/clinical-tools/resource-8enhkq/join-the-dots-worksheet
- FEAR / DARE: https://cms.heroic.us/plus-one/fear-dare (fuente secundaria)
