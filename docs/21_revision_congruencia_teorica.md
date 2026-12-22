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
| Matriz ACT (antes Matrix Swipe) | No había gesto de deslizar y el botón de mover no funcionaba | Se toca el cuadrante para poner o mover. Azul y naranja, no verde y rojo |
| Coste de evitar (DOTS) | «Otros» trataba pedir apoyo como evitación | «Dejar de ir o hacer» (*Opting out*) |
| Vaso de estrés | La app asignaba porcentajes a cada problema | La persona dice «pesa poco / pesa / pesa mucho». Más espacio es un vaso mayor con la misma carga |
| SOS | Círculo desfasado de las palabras; 5-4-3-2-1 no añadía nada si se abría sobre 5 Sentidos | Un solo reloj; la herramienta funciona. Declara que no evalúa riesgo |
| Resumen | Radar de 0 a 1 (excluido por `04_matriz_de_riesgo.md` §4); marcaba Valores en una sesión vacía | Lista de sí o no: qué procesos aparecieron |

## 2. Interfaz

- SOS está en la barra superior fija: siempre a mano y nunca encima de un control.
- Todas las pestañas a la vista, preguntas como etiquetas visibles en lugar de textos que se borran al escribir.
- Objetivos táctiles de 44 px (32 px en los botones de quitar), contraste mínimo 5:1 en los colores de texto de ambos temas, uso con teclado, movimiento reducido y pantallas de 320 px.
- Se retiró el botón «Guardar»: la app no conserva sesiones y el aviso prometía lo contrario. El respaldo es el `.json`.

## 3. Compatibilidad

Los `.json` anteriores se cargan. En la Diana, un área antigua en (0, 0) se lee como «sin marcar», porque el formato viejo no permite distinguirla del centro. Los estilos de un archivo importado se validan antes de usarse.

## 4. Decisiones pendientes del propietario

1. **Orientación vertical de la Matriz.** Se conserva lo interior arriba. No se pudo verificar qué orientación es la de referencia.
2. **Diana sin campo para nombrar el valor.** Marca áreas de vida, no valores en palabras. La guía clínica lo pregunta en voz alta; un campo nuevo ampliaría un módulo congelado.
3. **Especificaciones que se contradicen con la app.** La respiración guiada en SOS y la hoja con acciones futuras están en tensión con `modulos_funcionales`; `06_modulos_especificacion.md` y ese directorio tampoco coinciden sobre la respiración guiada.
4. **Base empírica.** Esta revisión comprueba congruencia conceptual. No evalúa eficacia, usabilidad con pacientes ni la validez de la Diana como medida.

## 5. Fuentes consultadas

- Seis procesos: https://contextualscience.org/six_core_processes_act
- Matriz: https://contextualscience.org/act_matrix
- DOTS: https://psychwire.com/free-resources/clinical-tools/resource-8enhkq/join-the-dots-worksheet
- FEAR / DARE: https://cms.heroic.us/plus-one/fear-dare (fuente secundaria)
