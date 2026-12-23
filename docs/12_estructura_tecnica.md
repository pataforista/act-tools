# ESTRUCTURA TÉCNICA MÍNIMA  
**Versión 1.1** · ver `22_enmienda_v1.1.md`

---

/index.html  
/app.js  
/core/ — estado, exportación, arroyo, navegación atrás, audio, animación, seguridad  
/data/ — nombres y configuración  
/modules/ — una pantalla por archivo  
/ui/ — piezas compartidas, shell y arte SVG  
/styles/main.css  
/assets/ — ilustraciones estáticas (p. ej. `orilla.svg`)  
/fonts/ — fuentes locales (Outfit `.woff2`)  
/icons/ — iconos PWA  
/vendor/ — librerías incluidas en la app (`anime.min.js`, `lucide.min.js`)  
/tests/ — `npm test` (`node --test`)  
/manifest.json  
/service-worker.js  

---

Offline-first.  
Sin backend obligatorio.

---

## Estado del documento

Base para MVP clínico.
