# ARQUITECTURA LÓGICA DEL SISTEMA  
## Instrumento Clínico ACT – PWA  
**Versión 1.1** · ver `22_enmienda_v1.1.md`

---

## 1. Principio general

La arquitectura del sistema debe reflejar el marco clínico:  
- sin linealidad obligatoria  
- sin persistencia por defecto  
- sin lógica de progreso  

La PWA es **orientada a estados**, no a flujos terapéuticos.

---

## 2. Modos del sistema

### 2.1 Modo Clínico (default)
- Control total del clínico
- Acceso a todos los módulos
- Sin guardado duradero automático
- Sin feedback interpretativo

### 2.2 Modo Paciente (futuro)
- No implementado en v1.x
- Requiere ruptura de versión

---

## 3. Estados globales

- `idle`: sistema en espera
- `active`: herramienta en uso
- `paused`: ejercicio detenido
- `exit`: salida voluntaria

No existen estados de “éxito” o “fracaso”.

---

## 4. Navegación

- Acceso directo a cualquier módulo
- No se fuerza secuencia
- El clínico decide inicio y cierre

Cómo se cumple en pantalla (2026-12-23, `core/back.js` y `ui/shell.js`):

- Una sola barra: volver, título, SOS y menú de sesión. El título abre todas las herramientas; se salta de una a otra sin pasar por el inicio.
- Pausar, Resumen, Exportar, Cargar y Nueva están en el menú, desde cualquier pantalla.
- «Atrás» del sistema, la flecha, Escape y tocar fuera de una hoja recorren el mismo camino. Desde cualquier herramienta, un paso lleva al inicio.
- Nueva y Cargar ofrecen exportar antes de reemplazar.
- Al recargar se vuelve a la misma pantalla. Solo se recuerda su nombre. Una sesión en pausa sigue tapada.
- El orden de la lista no es una secuencia ni marca lo ya usado.

---

## 5. Memoria y datos

- Sistema **stateless por defecto**
- Ningún dato se conserva fuera de la pestaña sin acción explícita: exportar el `.json`
- Un respaldo volátil (`sessionStorage`) protege de una recarga accidental y se borra al cerrar la pestaña o iniciar otra sesión
- No hay historial longitudinal

---

## 6. Errores y fallos

- Todo error debe permitir salida inmediata
- Nunca mostrar mensajes de culpa o advertencia clínica

---

## 7. Módulos y herramientas transversales

- Los módulos son cuatro. El Hexaflex muestra seis procesos porque Abrirse y Hacer lo que Importa tienen dos entradas cada uno, igual que Estar Presente.
- SOS, Vaso de estrés, Resumen y Hoja del consultante no son módulos. Se especifican en `23_herramientas_transversales.md`.

---

## 8. Estado del documento

Define la lógica mínima para implementación técnica.
