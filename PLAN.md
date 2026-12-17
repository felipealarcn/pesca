# Pesca — Plan v1 (para revisar)

> **Decisión de Felipe (13/12/2026): SIN PIN y SIN código de equipo.** La app abre directo y solo pide el nombre la primera vez. Se construyó la Fase 1 con esto; los roles y la nube con acceso por código quedan por rediseñar (ver README).

App para registrar a las personas que necesitan visitación o quieren acercarse a la iglesia, durante la avanzada misionera en Chiloé y la actividad en La Pintana. Funciona sin señal y sube los datos a una base común cuando vuelve la conexión.

Logo: pescadito cristiano (ichthys) — ver sección 8.

---

## 1. Principios (lo que manda sobre todo lo demás)

1. **Que lo use una persona de 70 años sin explicarle nada.** Si necesita instrucciones, está mal diseñado.
2. **Nunca se pierde un dato.** Se guarda en el celular al instante; internet es un extra, no un requisito.
3. **Registrar en menos de 30 segundos** (modo rápido) y en 2 minutos con ficha completa.
4. **Minimalista y calmo:** fondo claro, una acción principal por pantalla, sin difuminados ni sombras suaves, sin animaciones que mareen.
5. **Datos de terceros = cuidado.** Son personas reales con teléfono y dirección: consentimiento, acceso con código y bloqueo con PIN.

## 2. Para quién (y qué ve cada uno)

| Rol | Quién | Qué puede hacer |
|---|---|---|
| **Voluntario** | Cualquier miembro del equipo, incluidos los mayores | Registrar personas, ver y editar *lo que él registró*, anotar visitas |
| **Coordinador** | Tú, el pastor, líderes de equipo | Ver todo, asignar visitas, cambiar estados, exportar, administrar actividades y códigos |

Acceso **sin contraseña**: un código de equipo de 6 caracteres (ej. `PESC-24`) + escribir su nombre la primera vez. Después entra directo. Opcional: PIN de 4 dígitos para abrir la app (recomendado, por si se pierde el celular).

## 3. Pantallas (solo 4, siempre visibles abajo)

Barra inferior con texto + ícono grande: **Inicio · Personas · Mapa · Más**.

### Inicio
Tres botones gigantes, nada más:
- **➕ Registrar persona** (el principal, ocupa media pantalla)
- **📋 Mis visitas pendientes**
- **🔄 Sincronizar** — con estado en palabras: *"Todo guardado en la nube ✓"* / *"12 registros esperando conexión"*

Arriba: nombre de la actividad activa (ej. "Chiloé 2026") y un indicador verde/ámbar de conexión.

### Registrar persona (un asistente de 4 pasos, una pregunta por pantalla)
1. **¿Cómo se llama?** — nombre (obligatorio), apellido (opcional)
2. **¿Cómo la contactamos?** — teléfono (teclado numérico), "No tiene" como opción válida
3. **¿Dónde vive?** — botón *"Usar mi ubicación actual"* (GPS, funciona sin internet) + dirección/sector escrita a mano + referencia ("casa verde, al lado de la feria")
4. **¿Qué necesita?** — botones grandes de selección múltiple:
   - Quiere ser visitado
   - Pide oración
   - Quiere conocer más de Dios / estudio bíblico
   - Quiere venir a la iglesia
   - Necesita ayuda (alimentos, salud, otra)
   - Solo dejó sus datos

Después: nota libre (con **dictado por voz**), foto opcional. Sin casilla de consentimiento (se quitó el 17/12/2026: enredaba a la gente mayor; se asume que la persona sabe que anotamos sus datos).

Pantalla final: **"Guardado ✓"** con botones *Registrar otra* / *Volver*. Siempre se puede **deshacer** durante 10 segundos.

**Modo rápido** (interruptor en Más): solo nombre + teléfono + qué necesita, en una pantalla. Para cuando hay fila de gente en La Pintana.

### Personas
- Lista con **buscador grande** (por nombre, teléfono, sector)
- Filtros como chips: *Por visitar · Visitados · Seguimiento · Mis registros · Hoy*
- Cada tarjeta: nombre, sector, qué necesita, color de estado
- **Ficha de la persona:** datos, botones **Llamar · WhatsApp · Cómo llegar** (abre Mapas), historial de visitas, estado, quién la registró
- **Registrar visita:** fecha automática, ¿se logró contactar? (Sí / No estaba / Reprogramar), nota, próximo paso

Estados (con color + palabra, nunca solo color): **Nuevo → Por visitar → Visitado → En seguimiento → Se integró a la iglesia** (+ *No contactable*).

### Mapa
Pines de las personas registradas, coloreados por estado. Offline muestra los pines sobre fondo simple (sin teselas del mapa); con internet, mapa completo. Útil para que el coordinador arme **rutas de visita por sector**.

### Más
Actividad activa, sincronización y respaldo, modo rápido, tamaño de letra, PIN, ayuda ("¿Cómo uso Pesca?" en 5 pasos con dibujos), Acerca de.

## 4. Funciones para coordinadores

- **Actividades/misiones:** crear "Avanzada Chiloé 2026", "La Pintana"; cada registro pertenece a una actividad. Se pueden cerrar y archivar.
- **Asignar visitas:** elegir una persona (o varias por sector) y asignarla a un voluntario; el voluntario la ve en *Mis visitas pendientes*.
- **Tablero simple:** total registrados, por necesidad, por estado, por sector, por voluntario.
- **Exportar:** Excel/CSV y PDF imprimible por sector (para el pastor y los líderes).
- **Detectar duplicados:** aviso si el teléfono o el nombre+sector ya existe, con opción de fusionar.
- **Códigos de equipo:** crear, cambiar, revocar.

## 5. Sin conexión: cómo funciona de verdad

**Almacenamiento:** todo se guarda primero en el celular (IndexedDB). La app instalada (PWA) carga sin internet gracias a la caché del service worker.

**Cola de sincronización:** cada cambio queda en una cola. Cuando hay señal, sube solo, en segundo plano, y se muestra en palabras simples cuántos faltan.

**Identificadores:** cada persona/visita nace con un ID único generado en el celular, así dos celulares offline nunca chocan al subir.

**Conflictos:** si dos personas editan la misma ficha sin conexión, se conserva el cambio más reciente *por campo*, y las notas de visita se **suman** (nunca se pisan).

**Plan B si nunca hay señal (y no hay forma de volver a la nube):**
- **Respaldo a archivo:** botón *"Guardar respaldo"* genera un archivo `.pesca` con todo; se manda por WhatsApp/AirDrop/correo al coordinador.
- **Importar respaldo:** el coordinador abre el archivo y se **fusiona** con los datos (sin duplicar).
- **Recordatorio automático:** si pasan más de 24 h con datos sin subir, un cartel amable: *"Tienes 18 registros sin subir. Cuando tengas internet, toca Sincronizar."*
- **Protección contra pérdida:** pedir al navegador almacenamiento persistente para que iOS/Android no borre los datos.

## 6. Base de datos común

- **Supabase** (gratis, Postgres, ya lo usaste en filadelfia-app): tablas `actividades`, `personas`, `visitas`, `equipo`.
- Reglas de seguridad por fila: el voluntario solo ve lo suyo, el coordinador todo.
- Datos cifrados en tránsito; sin analítica ni terceros.
- **Plan de privacidad (importante):** Chile exige consentimiento para guardar datos personales. El consentimiento se asume (sin casilla desde v1.8); la app permite **borrar a alguien si lo pide**, y no se publica nada abierto. Convendría que el pastor designe a un responsable de los datos.

## 7. Tecnología (coherente con Cancionero y la app de la iglesia)

- **PWA** en HTML/CSS/JS sin build, instalable desde Safari/Chrome ("Añadir a inicio"), sin App Store ni cuenta de pago.
- **IndexedDB** + service worker para offline; **Supabase** para la nube.
- Publicada en GitHub Pages (repo propio) como las otras.
- Carpeta de trabajo: `Filadelfia/Apps/Pesca`.

## 8. Marca y diseño

- **Nombre:** Pesca (guiño a "pescadores de hombres").
- **Logo:** ichthys (pescadito cristiano) hecho en vector, simple, de un solo trazo, en círculo para el ícono. Probaré 3 variantes y eliges.
- **Color:** propuesta de identidad propia, distinta al azul de Filadelfia (como el Cancionero tiene la suya): **azul petróleo profundo + arena/crema**, con un acento coral para el botón principal. *(Alternativa: usar el azul institucional. Decídelo tú.)*
- **Accesibilidad:** letra base 18 px con opción de agrandar; botones de mínimo 56 px; contraste AA+; textos en lenguaje cotidiano ("Guardar", no "Submit"); íconos siempre con palabra; todo operable con una mano.
- Sin difuminados ni sombras suaves; modo claro por defecto.

## 9. Fases

| Fase | Contenido | Para qué |
|---|---|---|
| **1 · Núcleo offline** | Registro en 4 pasos + modo rápido, lista, ficha, estados, visitas, buscador, respaldo/importación en archivo | **Lo mínimo para llevar a Chiloé** |
| **2 · Nube** | Supabase, código de equipo, sincronización automática, roles | Datos comunes entre celulares |
| **3 · Coordinación** | Asignar visitas, mapa, tablero, exportar Excel/PDF, duplicados | Gestionar después de la actividad |
| **4 · Extras** | Recordatorios de seguimiento, plantillas de WhatsApp, foto, QR para unir al equipo | Pulido |

La Fase 1 se puede probar en tu celular rápido; la 2 y 3 son las que hacen que valga como "base común".

## 10. Lo que necesito que decidas

1. **¿Fechas?** ¿Cuándo es la avanzada en Chiloé y la actividad en La Pintana? Define cuánto alcanzamos.
2. **¿Cuántos usuarios** aproximadamente y qué celulares (iPhone/Android)?
3. **¿Quién es coordinador?** (tú, el pastor, ¿otros?)
4. **Color:** ¿identidad propia (petróleo + arena + coral) o azul de Filadelfia?
5. **Datos a pedir:** ¿agregamos edad, grupo familiar, "¿conoce a algún miembro?", "¿cómo nos conoció?" o lo dejamos más corto?
6. **¿Quién ve los datos de salud/necesidad?** Por sensibilidad, ¿solo coordinadores?
7. **Plan B:** ¿te sirve el respaldo por archivo (WhatsApp/AirDrop) además de la nube?
8. **¿Idioma/tono:** formal ("usted") o cercano ("tú")? Con adultos mayores sugiero "usted" en textos de ayuda.
9. **Después de la actividad:** ¿quién hace el seguimiento y por cuánto tiempo siguen vivos los datos?

## 11. Riesgos

- iOS puede borrar datos de una PWA que no se abre en 7 días → mitigado con almacenamiento persistente + respaldo recordado + instalar en inicio.
- Celular perdido → PIN + código de equipo revocable por el coordinador.
- Adultos mayores con poca práctica → modo rápido, ayuda con dibujos y una sesión de 10 minutos de práctica antes de la salida.
