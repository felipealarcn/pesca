# Pesca

PWA para registrar personas que necesitan visitación o quieren acercarse a la iglesia. Funciona 100 % sin internet.
HTML/CSS/JS sin build. Datos en IndexedDB (en el teléfono). Sin PIN ni código de equipo: solo pide el nombre la primera vez.

- Probar local: `python3 -m http.server 8731` y abrir http://localhost:8731 (el service worker necesita http://localhost o https)
- Plan completo: `PLAN.md` · Logo (ichthys) generado con `assets/fuente/generar-logo.py icons`
- Para cambiar el ícono: subir a `v4` en los nombres (iOS cachea por URL) y actualizar `index.html`, `manifest.webmanifest` y `sw.js`.
- Tras cambiar archivos: subir `CACHE` en `sw.js`.

## Versión 1 (esta)
Registro en 5 pasos + registro rápido, personas con búsqueda y filtros, ficha (llamar, WhatsApp, cómo llegar), estados, visitas,
actividades, respaldo en archivo `.json` (compartir/guardar), importar y unir respaldos sin duplicar, planilla CSV para Excel,
letra normal/grande/muy grande, aviso de duplicados por teléfono, borrar persona (no resucita al importar).

## Pendiente
Nube común (Supabase), mapa, tablero de coordinación, asignar visitas, PDF por sector.
