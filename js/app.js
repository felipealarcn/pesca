import * as DB from './db.js';
import { nubeActiva, subirLote, bajarTodo } from './nube.js';
const VERSION = '1.6';

/* ---------- utilidades ---------- */
const $app = document.getElementById('app');
const $top = document.getElementById('top');
const $tabs = document.getElementById('tabs');
const $toast = document.getElementById('toast');

const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, v);
  }
  for (const c of kids.flat(3)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(c)); }
  return e;
};

const ICONOS = {
  inicio: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  personas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.2c2.7.2 4.5 2.1 4.5 5.8"/>',
  mas: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  mas2: '<path d="M12 5v14M5 12h14"/>',
  refrescar: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  tic: '<path d="M4 12.5l5 5L20 6.5"/>',
  tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  chat: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  bajar: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  subir: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
  lista: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  letra: '<path d="M3 19l5-14 5 14M5 14h6M15 19l3-8 3 8M16 17h4"/>',
  ayuda: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  rayo: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  lapiz: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  basura: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  bandera: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  gps: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>',
  tabla: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
};
const ico = n => {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[n]}</svg>`;
  return t.content.firstChild;
};

const ESTADOS = {
  nuevo: ['Nuevo', 'e-nuevo'], por_visitar: ['Por visitar', 'e-visitar'], visitado: ['Visitado', 'e-visitado'],
  seguimiento: ['En seguimiento', 'e-seg'], integrado: ['Se integró a la iglesia', 'e-int'], no_contactable: ['No contactable', 'e-no'],
};
const NECES = [
  ['visita', 'Quiere ser visitado'], ['oracion', 'Pide oración'], ['estudio', 'Quiere conocer más de Dios'],
  ['iglesia', 'Quiere venir a la iglesia'], ['ayuda', 'Necesita ayuda'], ['datos', 'Solo dejó sus datos'],
];
const nombreNecesidad = k => (NECES.find(n => n[0] === k) || [k, k])[1];
const estadoChip = e => h('span', { class: 'estado ' + (ESTADOS[e] || ESTADOS.nuevo)[1] }, (ESTADOS[e] || ESTADOS.nuevo)[0]);

let toastT;
function aviso(msg) {
  $toast.textContent = msg; $toast.classList.add('ver');
  clearTimeout(toastT); toastT = setTimeout(() => $toast.classList.remove('ver'), 2600);
}
const fmt = ts => new Date(ts).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const esHoy = ts => new Date(ts).toDateString() === new Date().toDateString();
const digitos = s => (s || '').replace(/\D/g, '');
const nombreCompleto = p => [p.nombre, p.apellido].filter(Boolean).join(' ');

/* ---------- estado en memoria ---------- */
let M = {};            // ajustes
let personas = [], visitas = [], actividades = [];
const vivas = () => personas.filter(p => !p.eliminado);

async function cargar() {
  [personas, visitas, actividades] = await Promise.all([DB.todos('personas'), DB.todos('visitas'), DB.todos('actividades')]);
  actividades.sort((a, b) => a.creado - b.creado);
  programarSubida();
}
async function ajuste(k, v) { M[k] = v; await DB.guardarMeta(k, v); }
async function guardarPersona(p) { p.actualizado = Date.now(); await DB.poner('personas', p); await cargar(); }
const actividadActual = () => actividades.find(a => a.id === M.actividad) || actividades[0];

function aplicarLetra() {
  document.documentElement.classList.remove('l2', 'l3');
  if (M.letra === 2) document.documentElement.classList.add('l2');
  if (M.letra === 3) document.documentElement.classList.add('l3');
}

/* ---------- ventanas ---------- */
function hoja(...contenido) {
  const fondo = h('div', { class: 'fondo-hoja', onclick: e => { if (e.target === fondo) cerrar(); } },
    h('div', { class: 'hoja', role: 'dialog', 'aria-modal': 'true' }, contenido));
  const cerrar = () => fondo.remove();
  document.body.append(fondo);
  return cerrar;
}
function confirmar(titulo, texto, si, peligro = false) {
  return new Promise(res => {
    const cerrar = hoja(h('h2', {}, titulo), texto && h('p', {}, texto),
      h('div', { class: 'pila' },
        h('button', { class: 'btn ' + (peligro ? 'peligro' : 'prim'), onclick: () => { cerrar(); res(true); } }, si),
        h('button', { class: 'btn', onclick: () => { cerrar(); res(false); } }, 'Cancelar')));
  });
}

/* ---------- navegación ---------- */
let cur = null, sentinel = false, hayNueva = false;
function go(nombre, arg) {
  // Si hay versión nueva, se recarga solo al pasar por una pantalla segura (nunca en medio de un registro).
  if (hayNueva && ['inicio', 'personas', 'mas'].includes(nombre)) { location.reload(); return; }
  window.scrollTo(0, 0); $toast.classList.remove('ver');
  cur = { nombre, arg };
  const v = VISTAS[nombre](arg);
  cur.back = v.back || null;
  $app.replaceChildren(v.body);
  $app.className = v.tabs ? '' : 'sin-tabs';
  // encabezado
  $top.replaceChildren(h('div', { class: 'barra' },
    v.back ? h('button', { class: 'atras', onclick: () => v.back(), 'aria-label': 'Volver' }, ico('atras'), 'Atrás')
           : h('img', { src: 'icons/icon-v3-192.png', alt: '' }),
    h('h1', {}, v.titulo || 'Pesca')));
  const fl = $top.querySelector('.atras svg'); if (fl) fl.style.cssText = 'width:1.4rem;height:1.4rem';
  // pestañas
  $tabs.classList.toggle('oculto', !v.tabs);
  if (v.tabs) {
    $tabs.replaceChildren(...[['inicio', 'Inicio'], ['personas', 'Personas'], ['mas', 'Más']].map(([k, t]) =>
      h('button', { 'aria-current': v.tab === k ? 'page' : null, onclick: () => go(k) }, ico(k), t)));
  }
  if (v.back && !sentinel) { history.pushState({ pesca: 1 }, ''); sentinel = true; }
}
window.addEventListener('popstate', () => {
  sentinel = false;
  if (cur && cur.back) { cur.back(); }
});

/* ---------- formularios ---------- */
const campo = (etiqueta, input, ayuda) => h('label', { class: 'campo' }, h('span', {}, etiqueta), input, ayuda && h('small', {}, ayuda));
const opcion = (texto, activo, alt) => {
  const b = h('button', { type: 'button', class: 'opcion', 'aria-pressed': String(!!activo) },
    h('span', { class: 'caja' }, ico('tic')), h('span', {}, texto));
  b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); alt(on); });
  return b;
};
function dictado(area) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return h('p', { class: 'suave' }, 'Consejo: toca el micrófono de tu teclado para hablar en vez de escribir.');
  let rec = null;
  const b = h('button', { type: 'button', class: 'btn', onclick: () => {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = 'es-CL'; rec.interimResults = false;
    rec.onresult = e => { area.value = (area.value + ' ' + e.results[0][0].transcript).trim(); };
    rec.onend = () => { rec = null; b.lastChild.textContent = 'Hablar para escribir'; };
    rec.onerror = () => aviso('No se pudo escuchar. Usa el micrófono del teclado.');
    rec.start(); b.lastChild.textContent = 'Escuchando… toca para parar';
  } }, ico('mic'), h('span', {}, 'Hablar para escribir'));
  return b;
}
const necesidadesUI = d => h('div', {}, NECES.map(([k, t]) => opcion(t, d.necesidades.includes(k), on => {
  d.necesidades = on ? [...d.necesidades, k] : d.necesidades.filter(x => x !== k);
})));
const nuevoBorrador = () => ({ nombre: '', apellido: '', telefono: '', sinTel: false, direccion: '', referencia: '', lat: null, lng: null, necesidades: [], nota: '', consent: false });

async function crearPersona(d) {
  const ahora = Date.now();
  const p = {
    id: DB.uid(), actividadId: M.actividad, nombre: d.nombre.trim(), apellido: d.apellido.trim(),
    telefono: d.sinTel ? '' : d.telefono.trim(), direccion: d.direccion.trim(), referencia: d.referencia.trim(),
    lat: d.lat, lng: d.lng, necesidades: d.necesidades, nota: d.nota.trim(),
    consentimiento: true, consentimientoFecha: ahora,
    estado: d.necesidades.every(n => n === 'datos') ? 'nuevo' : 'por_visitar',
    registradoPor: M.nombre, creado: ahora, actualizado: ahora,
  };
  await DB.poner('personas', p); await cargar();
  return p;
}
async function guardarConDuplicados(d) {
  const t = digitos(d.telefono);
  const dup = !d.sinTel && t.length >= 8 && vivas().find(p => digitos(p.telefono) === t);
  if (dup) {
    await new Promise(res => {
      const cerrar = hoja(h('h2', {}, 'Ya existe este teléfono'),
        h('p', {}, `${nombreCompleto(dup)} ya está registrada con este número. ¿Es la misma persona?`),
        h('div', { class: 'pila' },
          h('button', { class: 'btn prim', onclick: () => { cerrar(); go('ficha', dup.id); res(false); } }, 'Sí, ver su ficha'),
          h('button', { class: 'btn', onclick: () => { cerrar(); res(true); } }, 'No, es otra persona'),
          h('button', { class: 'btn', onclick: () => { cerrar(); res(false); } }, 'Volver')));
    }).then(async seguir => { if (seguir) { const p = await crearPersona(d); go('exito', p.id); } });
    return;
  }
  const p = await crearPersona(d);
  go('exito', p.id);
}

/* ---------- vistas ---------- */
const VISTAS = {};

VISTAS.acceso = () => {
  const inp = h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'off', placeholder: 'Código', enterkeyhint: 'go', 'aria-label': 'Código de la iglesia', style: 'text-align:center;letter-spacing:.4em;font-size:1.4rem' });
  const btn = h('button', { class: 'btn prim' }, 'Entrar');
  const entrar = async () => {
    const c = inp.value.trim(); if (!c) { aviso('Escribe el código'); inp.focus(); return; }
    if (!navigator.onLine) { aviso('Necesitas internet solo esta primera vez.'); return; }
    btn.disabled = true; btn.textContent = 'Revisando…';
    try {
      const d = await bajarTodo(c, 0);
      await ajuste('codigo', c); await mezclarNube(d);
      if (nubeActiva() && !M.codigo) go('acceso'); else { go(M.nombre ? 'inicio' : 'bienvenida'); bajar(); }
    } catch (e) {
      btn.disabled = false; btn.textContent = 'Entrar';
      aviso(e.message === 'codigo' ? 'Ese código no es correcto.' : e.message === 'bloqueado' ? 'Demasiados intentos. Espera unos minutos.' : 'No hay conexión. Intenta de nuevo.');
      inp.select();
    }
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') entrar(); });
  btn.addEventListener('click', entrar);
  return { titulo: 'Pesca', tabs: false, body: h('div', { class: 'bienvenida' },
    h('img', { src: 'icons/icon-v3-512.png', alt: 'Logo de Pesca' }),
    h('h2', {}, 'Solo para la iglesia'),
    h('p', {}, 'Escribe el código que te dieron para entrar.'),
    h('div', { style: 'text-align:left;margin-top:1.2rem' }, inp), btn,
    h('p', { class: 'suave' }, 'Se pide una sola vez. Después funciona sin internet.')) };
};

VISTAS.bienvenida = () => {
  const inp = h('input', { type: 'text', autocomplete: 'given-name', placeholder: 'Tu nombre', enterkeyhint: 'go' });
  const entrar = async () => {
    const n = inp.value.trim(); if (!n) { aviso('Escribe tu nombre para seguir'); inp.focus(); return; }
    await ajuste('nombre', n); go('inicio');
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') entrar(); });
  return { titulo: 'Pesca', tabs: false, body: h('div', { class: 'bienvenida' },
    h('img', { src: 'icons/icon-v3-512.png', alt: 'Logo de Pesca' }),
    h('h2', {}, 'Bienvenido a Pesca'),
    h('p', {}, 'Aquí anotamos a las personas que quieren ser visitadas o acercarse a la iglesia.'),
    h('p', { class: 'suave' }, 'Todo se guarda en este teléfono, aunque no tengas internet.'),
    h('div', { style: 'text-align:left;margin-top:1.4rem' }, campo('¿Cómo te llamas?', inp, 'Así sabremos quién registró a cada persona.')),
    h('button', { class: 'btn prim', onclick: entrar }, 'Entrar')) };
};

VISTAS.inicio = () => {
  const act = actividadActual(), vv = vivas().filter(p => p.actividadId === act.id);
  const porVisitar = vv.filter(p => p.estado === 'por_visitar').length;
  const hoy = vv.filter(p => esHoy(p.creado)).length;
  const ios = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !M.ocultarInstalar;
  return { titulo: 'Pesca', tabs: true, tab: 'inicio', body: h('div', { class: 'pila' },
    h('div', { class: 'card fila', style: 'align-items:center' },
      h('div', { style: 'flex:1' }, h('div', { class: 'suave' }, 'Actividad actual'), h('div', { class: 't' }, act.nombre)),
      actividades.length > 1 && h('button', { class: 'btn', style: 'width:auto;min-height:2.8rem', onclick: () => elegirActividad() }, 'Cambiar'),
      botonSync()),
    h('button', { class: 'btn prim gigante', onclick: () => go(M.rapido ? 'rapido' : 'registrar') }, ico('mas2'), 'Registrar persona'),
    h('button', { class: 'btn', onclick: () => { F.filtro = 'por_visitar'; F.todas = false; go('personas'); } }, ico('lista'), `Por visitar (${porVisitar})`),
    h('div', { class: 'card suave' }, `Hoy: ${hoy} · En total: ${vv.length} persona${vv.length === 1 ? '' : 's'}`),
    vivas().length === 0 && h('div', { class: 'card' }, h('div', { class: 't' }, '¿Primera vez? Es muy fácil'),
      h('ol', { class: 'pasos' }, h('li', {}, 'Toca el botón azul grande «Registrar persona».'), h('li', {}, 'Responde una pregunta por pantalla.'), h('li', {}, 'Listo: se guarda solo, aunque no haya internet.'))),
    ios && h('div', { class: 'card' }, h('div', { class: 't' }, 'Para tenerla como app'), h('p', { class: 'suave' }, 'En Safari toca el botón Compartir (cuadrito con flecha) y luego «Añadir a pantalla de inicio».'),
      h('button', { class: 'btn', onclick: async () => { await ajuste('ocultarInstalar', true); go('inicio'); } }, 'Entendido'))) };
};

/* --- registrar: asistente de 5 pasos --- */
VISTAS.registrar = () => {
  const d = nuevoBorrador(), cont = h('div'); let paso = 0; const TOTAL = 5;
  const salir = async () => {
    if (d.nombre || d.telefono || d.direccion) { if (!await confirmar('¿Salir sin guardar?', 'Se perderá lo que escribiste.', 'Salir', true)) return; }
    go('inicio');
  };
  const volver = () => { if (paso === 0) salir(); else { paso--; pintar(); } };
  const nom = () => d.nombre.trim().split(/\s+/)[0] || 'la persona';
  const marco = (titulo, ayuda, contenido, sig, textoSig = 'Siguiente') => {
    cont.replaceChildren(
      h('div', { class: 'progreso', 'aria-label': `Paso ${paso + 1} de ${TOTAL}` }, [...Array(TOTAL)].map((_, i) => h('i', { class: i <= paso ? 'on' : '' }))),
      h('div', { class: 'suave' }, `Paso ${paso + 1} de ${TOTAL}`),
      h('h2', {}, titulo), ayuda && h('p', { class: 'suave' }, ayuda), contenido,
      h('div', { class: 'pie pila' }, h('button', { class: 'btn prim', onclick: sig }, textoSig),
        paso > 0 && h('button', { class: 'btn', onclick: volver }, 'Atrás')));
    const ult = [...cont.querySelectorAll('input[type=text],input[type=tel]')].pop();
    if (ult) { ult.setAttribute('enterkeyhint', 'next'); ult.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sig(e); } }); }
  };
  const pintar = () => {
    window.scrollTo(0, 0);
    if (paso === 0) {
      const n = h('input', { type: 'text', value: d.nombre, autocomplete: 'off', autocapitalize: 'words', placeholder: 'Nombre' });
      const a = h('input', { type: 'text', value: d.apellido, autocomplete: 'off', autocapitalize: 'words', placeholder: 'Apellido (si lo sabe)' });
      marco('¿Cómo se llama?', null, h('div', {}, campo('Nombre', n), campo('Apellido', a)), () => {
        d.nombre = n.value; d.apellido = a.value;
        if (!d.nombre.trim()) { aviso('Falta el nombre'); n.focus(); return; } paso++; pintar();
      });
      setTimeout(() => n.focus(), 50);
    } else if (paso === 1) {
      const t = h('input', { type: 'tel', inputmode: 'tel', value: d.telefono, placeholder: 'Ej: 9 1234 5678', disabled: d.sinTel });
      marco(`¿Cómo contactamos a ${nom()}?`, null, h('div', {},
        campo('Teléfono', t), opcion('No tiene teléfono', d.sinTel, on => { d.sinTel = on; t.disabled = on; if (on) t.value = ''; })),
      () => {
        d.telefono = t.value;
        if (!d.sinTel && digitos(d.telefono).length < 8) { aviso('Escribe el teléfono, o marca «No tiene teléfono»'); t.focus(); return; }
        paso++; pintar();
      });
    } else if (paso === 2) {
      const dir = h('textarea', { placeholder: 'Ej: Pasaje Los Aromos 123, casa verde' }); dir.value = d.direccion;
      marco(`¿Dónde vive ${nom()}?`, 'Anótala como te la diga la persona. Si no la sabe, puedes seguir.', h('div', {}, campo('Dirección', dir)),
        () => { d.direccion = dir.value; paso++; pintar(); },
        'Siguiente');
    } else if (paso === 3) {
      marco(`¿Qué necesita ${nom()}?`, 'Marca todo lo que corresponda.', necesidadesUI(d), () => {
        if (!d.necesidades.length) { aviso('Marca al menos una opción'); return; } paso++; pintar();
      });
    } else {
      const nota = h('textarea', { placeholder: 'Ej: pidió oración por su hija; prefiere visita en la tarde' }); nota.value = d.nota;
      marco('Último paso', null, h('div', {},
        campo('Nota (opcional)', nota), dictado(nota), h('div', { style: 'height:1rem' }),
        opcion('La persona aceptó que guardemos sus datos y la contactemos.', d.consent, on => { d.consent = on; })),
      async ev => {
        d.nota = nota.value;
        if (!d.consent) { aviso('Pídele permiso a la persona y marca la casilla'); return; }
        ev.currentTarget.disabled = true; await guardarConDuplicados(d);
      }, 'Guardar');
    }
  };
  pintar();
  return { titulo: 'Registrar persona', tabs: false, back: volver, body: cont };
};

/* --- registro rápido: una sola pantalla --- */
VISTAS.rapido = () => {
  const d = nuevoBorrador();
  const n = h('input', { type: 'text', autocapitalize: 'words', placeholder: 'Nombre' });
  const t = h('input', { type: 'tel', inputmode: 'tel', placeholder: 'Teléfono' });
  return { titulo: 'Registro rápido', tabs: false, back: () => go('inicio'), body: h('div', {},
    campo('Nombre', n), campo('Teléfono', t),
    h('h3', {}, '¿Qué necesita?'), necesidadesUI(d),
    opcion('La persona aceptó que guardemos sus datos.', false, on => { d.consent = on; }),
    h('div', { class: 'pie pila' }, h('button', { class: 'btn prim', onclick: async ev => {
      d.nombre = n.value; d.telefono = t.value;
      if (!d.nombre.trim()) { aviso('Falta el nombre'); n.focus(); return; }
      if (digitos(d.telefono).length < 8) { d.sinTel = true; if (d.telefono.trim()) { aviso('Revisa el teléfono'); t.focus(); return; } }
      if (!d.necesidades.length) { aviso('Marca al menos una opción'); return; }
      if (!d.consent) { aviso('Pídele permiso a la persona y marca la casilla'); return; }
      ev.currentTarget.disabled = true; await guardarConDuplicados(d);
    } }, 'Guardar'))) };
};

VISTAS.exito = id => {
  const p = personas.find(x => x.id === id);
  const deshacer = h('button', { class: 'btn peligro' }, 'Deshacer (10)');
  let s = 10; const iv = setInterval(() => {
    s--; if (s <= 0 || !deshacer.isConnected) { clearInterval(iv); deshacer.remove(); } else deshacer.textContent = `Deshacer (${s})`;
  }, 1000);
  deshacer.addEventListener('click', async () => {
    clearInterval(iv); await DB.borrar('personas', id); await cargar(); aviso('Registro deshecho'); go('inicio');
  });
  return { titulo: 'Guardado', tabs: false, body: h('div', { class: 'pila' },
    h('div', { class: 'exito' }, h('div', { class: 'tic' }, ico('tic')), h('h2', {}, 'Guardado ✓'),
      h('p', {}, p ? `Se registró a ${nombreCompleto(p)} en ${actividadActual().nombre}.` : '')),
    h('button', { class: 'btn prim', onclick: () => go(M.rapido ? 'rapido' : 'registrar') }, ico('mas2'), 'Registrar otra persona'),
    h('button', { class: 'btn', onclick: () => go('inicio') }, 'Volver al inicio'), deshacer) };
};

/* --- personas --- */
const F = { filtro: 'todos', q: '', todas: false };
VISTAS.personas = () => {
  const lista = h('div'), info = h('p', { class: 'suave' });
  const FILTROS = [['todos', 'Todas'], ['por_visitar', 'Por visitar'], ['visitado', 'Visitadas'], ['seguimiento', 'En seguimiento'], ['hoy', 'Registradas hoy'], ['mios', 'Las que yo anoté']];
  const chips = h('div', { class: 'chips envuelve' }, FILTROS.map(([k, t]) => h('button', { class: 'chip', 'data-k': k, 'aria-pressed': String(F.filtro === k),
    onclick: () => { F.filtro = k; pintar(); } }, t)));
  const pintar = () => {
    const act = actividadActual(), q = F.q.trim().toLowerCase();
    let L = vivas().filter(p => F.todas || p.actividadId === act.id);
    if (F.filtro === 'por_visitar' || F.filtro === 'visitado' || F.filtro === 'seguimiento') L = L.filter(p => p.estado === F.filtro);
    if (F.filtro === 'hoy') L = L.filter(p => esHoy(p.creado));
    if (F.filtro === 'mios') L = L.filter(p => p.registradoPor === M.nombre);
    if (q) L = L.filter(p => [nombreCompleto(p), p.telefono, p.direccion, p.referencia].join(' ').toLowerCase().includes(q));
    L.sort((a, b) => b.creado - a.creado);
    lista.replaceChildren(...(L.length ? L.map(tarjeta) : [h('div', { class: 'vacio' }, ico('personas'),
      h('p', {}, q ? 'No encontramos a nadie con eso.' : F.filtro === 'todos' ? 'Aún no hay personas registradas.' : 'No hay nadie en esta lista.'),
      !q && F.filtro === 'todos' && h('button', { class: 'btn prim', onclick: () => go(M.rapido ? 'rapido' : 'registrar') }, ico('mas2'), 'Registrar persona'))]));
    chips.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === F.filtro)));
    info.replaceChildren(...[`${L.length} persona${L.length === 1 ? '' : 's'}` + (actividades.length > 1 ? ` · ${F.todas ? 'todas las actividades' : act.nombre} ` : ''),
      actividades.length > 1 && h('a', { href: '#', style: 'color:var(--pet);font-weight:700', onclick: e => { e.preventDefault(); F.todas = !F.todas; pintar(); } }, F.todas ? '(solo esta)' : '(ver todas)')].filter(Boolean));
  };
  const tarjeta = p => h('button', { class: 'persona', onclick: () => go('ficha', p.id) },
    h('div', { class: 'n' }, nombreCompleto(p)),
    h('div', { class: 's' }, p.direccion || p.referencia || (p.lat != null ? 'Ubicación guardada' : 'Sin dirección')),
    h('div', { class: 'pie2' }, estadoChip(p.estado), h('span', { class: 'tag' }, p.necesidades.filter(n => n !== 'datos').slice(0, 2).map(nombreNecesidad).join(' · '))));
  const buscar = h('input', { type: 'search', placeholder: 'Buscar por nombre o teléfono', value: F.q, 'aria-label': 'Buscar' });
  buscar.addEventListener('input', () => { F.q = buscar.value; pintar(); });
  pintar();
  return { titulo: 'Personas', tabs: true, tab: 'personas', body: h('div', {}, buscar, h('div', { style: 'height:.6rem' }), chips, info, lista) };
};

/* --- ficha --- */
const waNum = t => { const d = digitos(t); if (d.length === 9 && d[0] === '9') return '56' + d; if (d.length === 8) return '569' + d; return d; };
VISTAS.ficha = id => {
  const p = personas.find(x => x.id === id && !x.eliminado);
  if (!p) return VISTAS.personas();
  const vs = visitas.filter(v => v.personaId === id).sort((a, b) => b.fecha - a.fecha);
  const mapa = p.lat != null ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` : p.direccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.direccion + ', Chile')}` : null;
  const dato = (t, v) => v ? h('div', {}, h('dt', {}, t), h('dd', {}, v)) : null;
  return { titulo: nombreCompleto(p), tabs: false, back: () => go('personas'), body: h('div', { class: 'pila' },
    h('div', { class: 'card fila', style: 'align-items:center' }, h('div', {}, estadoChip(p.estado)),
      h('button', { class: 'btn', style: 'width:auto;min-height:2.8rem', onclick: () => cambiarEstado(p) }, 'Cambiar estado')),
    p.telefono && h('div', { class: 'fila' },
      h('a', { class: 'btn pet', href: 'tel:' + digitos(p.telefono) }, ico('tel'), 'Llamar'),
      h('a', { class: 'btn', href: 'https://wa.me/' + waNum(p.telefono), target: '_blank', rel: 'noopener' }, ico('chat'), 'WhatsApp')),
    mapa && h('a', { class: 'btn', href: mapa, target: '_blank', rel: 'noopener' }, ico('pin'), 'Cómo llegar'),
    h('button', { class: 'btn prim', onclick: () => go('visita', id) }, ico('mas2'), 'Anotar una visita'),
    h('dl', { class: 'datos' },
      dato('Teléfono', p.telefono || 'No tiene'), dato('Dirección', p.direccion), dato('Referencia', p.referencia),
      p.lat != null && dato('Ubicación', `${p.lat}, ${p.lng}`),
      dato('Necesita', p.necesidades.map(nombreNecesidad).join('\n')), dato('Nota', p.nota),
      dato('Actividad', (actividades.find(a => a.id === p.actividadId) || {}).nombre),
      dato('Registrada', `${fmt(p.creado)} · por ${p.registradoPor || '—'}`)),
    h('h3', {}, `Visitas (${vs.length})`),
    vs.length ? vs.map(v => h('div', { class: 'visita' }, h('b', {}, `${fmt(v.fecha)} · ${v.resultado}`), v.nota && h('div', {}, v.nota), h('div', { class: 'suave' }, 'Anotó ' + (v.por || '—'))))
              : h('p', { class: 'suave' }, 'Todavía no hay visitas anotadas.'),
    h('div', { style: 'height:.5rem' }),
    h('button', { class: 'btn', onclick: () => go('editar', id) }, ico('lapiz'), 'Corregir datos'),
    h('button', { class: 'btn peligro', onclick: () => borrarPersona(p) }, ico('basura'), 'Borrar a esta persona')) };
};
function cambiarEstado(p) {
  const cerrar = hoja(h('h2', {}, 'Estado de ' + p.nombre), h('div', {}, Object.entries(ESTADOS).map(([k, [t]]) =>
    h('button', { class: 'opcion', 'aria-pressed': String(p.estado === k), onclick: async () => { cerrar(); p.estado = k; await guardarPersona(p); go('ficha', p.id); aviso('Estado cambiado'); } },
      h('span', { class: 'caja' }, ico('tic')), h('span', {}, t)))));
}
async function borrarPersona(p) {
  if (!await confirmar('¿Borrar a ' + nombreCompleto(p) + '?', 'Se borran sus datos y sus visitas de este teléfono. No se puede deshacer.', 'Sí, borrar', true)) return;
  for (const v of visitas.filter(v => v.personaId === p.id)) await DB.borrar('visitas', v.id);
  await DB.poner('personas', { id: p.id, eliminado: true, actividadId: p.actividadId, necesidades: [], actualizado: Date.now() });
  await cargar(); aviso('Borrada'); go('personas');
}

VISTAS.editar = id => {
  const p = personas.find(x => x.id === id);
  const d = { ...p, necesidades: [...p.necesidades] };
  const f = (k, tipo = 'text') => h('input', { type: tipo, value: d[k] || '', oninput: e => { d[k] = e.target.value; } });
  const nota = h('textarea', { oninput: e => { d.nota = e.target.value; } }); nota.value = d.nota || '';
  return { titulo: 'Corregir datos', tabs: false, back: () => go('ficha', id), body: h('div', {},
    campo('Nombre', f('nombre')), campo('Apellido', f('apellido')), campo('Teléfono', f('telefono', 'tel')),
    campo('Dirección', f('direccion')),
    h('h3', {}, '¿Qué necesita?'), necesidadesUI(d), campo('Nota', nota),
    h('div', { class: 'pie pila' }, h('button', { class: 'btn prim', onclick: async () => {
      if (!d.nombre.trim()) { aviso('Falta el nombre'); return; }
      Object.assign(p, { nombre: d.nombre.trim(), apellido: (d.apellido || '').trim(), telefono: (d.telefono || '').trim(), direccion: (d.direccion || '').trim(), referencia: (d.referencia || '').trim(), necesidades: d.necesidades, nota: (d.nota || '').trim() });
      await guardarPersona(p); aviso('Cambios guardados ✓'); go('ficha', id);
    } }, 'Guardar cambios'))) };
};

VISTAS.visita = id => {
  const p = personas.find(x => x.id === id); let res = null;
  const R = [['visitado', 'Se pudo visitar'], ['No estaba', 'No estaba en casa'], ['Reprogramar', 'Quedamos de ir otro día']];
  const nota = h('textarea', { placeholder: 'Ej: conversamos, oramos, quiere ir el domingo' });
  const grupo = h('div', {}, R.map(([k, t]) => h('button', { class: 'opcion', 'aria-pressed': 'false', onclick: e => {
    res = k; grupo.querySelectorAll('.opcion').forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true');
  } }, h('span', { class: 'caja' }, ico('tic')), h('span', {}, t))));
  return { titulo: 'Anotar visita', tabs: false, back: () => go('ficha', id), body: h('div', {},
    h('h2', {}, nombreCompleto(p)), h('h3', {}, '¿Cómo resultó?'), grupo, campo('Nota (opcional)', nota), dictado(nota),
    h('div', { class: 'pie pila' }, h('button', { class: 'btn prim', onclick: async () => {
      if (!res) { aviso('Marca cómo resultó la visita'); return; }
      const ahora = Date.now();
      await DB.poner('visitas', { id: DB.uid(), personaId: id, fecha: ahora, resultado: res === 'visitado' ? 'Se pudo visitar' : res, nota: nota.value.trim(), por: M.nombre, creado: ahora, actualizado: ahora });
      if (res === 'visitado' && ['nuevo', 'por_visitar'].includes(p.estado)) p.estado = 'visitado';
      await guardarPersona(p); aviso('Visita anotada ✓'); go('ficha', id);
    } }, 'Guardar visita'))) };
};

/* --- más --- */
const fila = (icono, titulo, sub, fn) => h('button', { class: 'fila-menu', onclick: fn }, ico(icono), h('span', { class: 'x' }, titulo, sub && h('small', {}, sub)));
VISTAS.mas = () => {
  const arch = h('input', { type: 'file', style: 'display:none', onchange: e => importar(e.target.files[0]) });
  return { titulo: 'Más', tabs: true, tab: 'mas', body: h('div', {},
    h('div', { class: 'card', style: 'margin-bottom:.8rem' }, h('span', { class: 'suave' }, 'Estás como '), h('b', {}, M.nombre),
      h('div', {}, h('a', { href: '#', style: 'color:var(--pet);font-weight:700', onclick: e => { e.preventDefault(); cambiarNombre(); } }, 'Cambiar mi nombre'))),
    h('h3', {}, 'Actividad'),
    fila('bandera', actividadActual().nombre, actividades.length > 1 ? 'Toca para cambiar' : 'Toca para ver o crear otra', elegirActividad),
    h('h3', {}, nubeActiva() ? 'Datos en internet' : 'Datos'),
    nubeActiva() && fila('subir', 'Actualizar ahora', nPend() ? `${nPend()} por subir` : 'Nada por subir', manual),
    fila('bajar', 'Copia en archivo', 'Por si acaso: un archivo para guardar o enviar por WhatsApp', exportarRespaldo),
    fila('subir', 'Abrir un respaldo', 'Une los datos de otro teléfono con los de este', () => arch.click()),
    fila('tabla', 'Planilla para Excel', 'Lista de personas en formato CSV', exportarCSV), arch,
    h('h3', {}, 'Cómo se ve'),
    h('div', { class: 'tam' }, [[1, 'Letra normal'], [2, 'Grande'], [3, 'Muy grande']].map(([n, t]) =>
      h('button', { 'aria-pressed': String((M.letra || 1) === n), style: `font-size:${[1, 1.15, 1.3][n - 1]}rem`, onclick: async () => { await ajuste('letra', n); aplicarLetra(); go('mas'); } }, t))),
    h('div', { style: 'height:.8rem' }),
    h('button', { class: 'opcion', 'aria-pressed': String(!!M.rapido), onclick: async e => { const on = !M.rapido; await ajuste('rapido', on); e.currentTarget.setAttribute('aria-pressed', String(on)); } },
      h('span', { class: 'caja' }, ico('tic')), h('span', {}, 'Registro rápido (una sola pantalla)')),
    h('h3', {}, 'Ayuda'),
    fila('ayuda', '¿Cómo uso Pesca?', null, ayuda),
    h('p', { class: 'suave centro', style: 'margin-top:1.5rem' }, `Pesca · versión ${VERSION} · funciona sin internet`)) };
};

function ayuda() {
  const pasos = [
    ['Registrar', 'En Inicio, toca el botón grande «Registrar persona». Responde una pregunta por pantalla.'],
    ['Permiso', 'Antes de guardar, pregúntale a la persona si nos permite anotar sus datos y contactarla.'],
    ['Sin internet', 'No pasa nada: todo se guarda en tu teléfono.'],
    ['Visitar', 'En Personas, toca un nombre para llamar, escribir por WhatsApp o ver cómo llegar. Luego anota la visita.'],
    ['Respaldo', 'Los datos se guardan solos en tu teléfono. Cuando haya internet, se suben solos; no tienes que hacer nada.'],
  ];
  const cerrar = hoja(h('h2', {}, '¿Cómo uso Pesca?'), pasos.map(([t, x], i) => h('div', { class: 'visita' }, h('b', {}, `${i + 1}. ${t}`), x)),
    h('button', { class: 'btn prim', onclick: () => cerrar() }, 'Entendido'));
}
function cambiarNombre() {
  const i = h('input', { type: 'text', value: M.nombre });
  const cerrar = hoja(h('h2', {}, 'Tu nombre'), campo('Nombre', i), h('div', { class: 'pila' },
    h('button', { class: 'btn prim', onclick: async () => { if (!i.value.trim()) return; await ajuste('nombre', i.value.trim()); cerrar(); go('mas'); } }, 'Guardar'),
    h('button', { class: 'btn', onclick: () => cerrar() }, 'Cancelar')));
}
function elegirActividad() {
  const cerrar = hoja(h('h2', {}, 'Actividad'), actividades.map(a => h('button', { class: 'opcion', 'aria-pressed': String(a.id === actividadActual().id),
    onclick: async () => { await ajuste('actividad', a.id); cerrar(); go(cur.nombre === 'mas' ? 'mas' : 'inicio'); } }, h('span', { class: 'caja' }, ico('tic')), h('span', {}, a.nombre))),
    h('button', { class: 'btn', onclick: () => { cerrar(); nuevaActividad(); } }, ico('mas2'), 'Crear otra actividad'));
}
function nuevaActividad() {
  const i = h('input', { type: 'text', placeholder: 'Ej: Visita a Castro' });
  const cerrar = hoja(h('h2', {}, 'Nueva actividad'), campo('Nombre', i), h('div', { class: 'pila' },
    h('button', { class: 'btn prim', onclick: async () => {
      if (!i.value.trim()) return; const a = { id: DB.uid(), nombre: i.value.trim(), creado: Date.now(), actualizado: Date.now() };
      await DB.poner('actividades', a); await cargar(); await ajuste('actividad', a.id); cerrar(); go('inicio'); } }, 'Crear'),
    h('button', { class: 'btn', onclick: () => cerrar() }, 'Cancelar')));
  setTimeout(() => i.focus(), 50);
}

/* ---------- subida automática ---------- */
let subiendo = false, fallo = false, tSubida = null, tOk = 0;
const pendientes = () => {
  const t = M.ultimaSubida || 0;
  return { personas: personas.filter(p => p.actualizado > t), visitas: visitas.filter(v => v.actualizado > t), actividades: actividades.filter(a => a.actualizado > t) };
};
const nPend = () => { const x = pendientes(); return x.personas.length + x.visitas.length; };
const repintar = () => { if (cur && cur.nombre === 'inicio') go('inicio'); };
function programarSubida() { clearTimeout(tSubida); tSubida = setTimeout(() => sincronizar(), 2500); }
async function sincronizar(avisar) {
  if (!nubeActiva() || subiendo || !navigator.onLine) return;
  const t0 = Date.now(), x = pendientes();
  if (!(x.personas.length + x.visitas.length + x.actividades.length)) return;
  subiendo = true; fallo = false; repintar();
  try { await subirLote(x, M.dispositivo); await ajuste('ultimaSubida', t0); tOk = Date.now(); setTimeout(repintar, 3100); }
  catch (e) { fallo = true; if (avisar === true) aviso('No se pudo subir. Revisa tu señal e intenta de nuevo.'); }
  subiendo = false; repintar();
}
async function mezclarNube(d) {
  const mezclar = async (store, entrantes, actuales) => {
    for (const x of entrantes || []) {
      const ya = actuales.find(y => y.id === x.id);
      if (!ya || (x.actualizado || 0) > (ya.actualizado || 0)) await DB.poner(store, x);
    }
  };
  await mezclar('actividades', d.actividades, actividades);
  await mezclar('personas', d.personas, personas);
  const muertas = new Set([...(d.personas || []), ...personas].filter(p => p.eliminado).map(p => p.id));
  await mezclar('visitas', (d.visitas || []).filter(v => !muertas.has(v.personaId)), visitas);
  const mx = Math.max(M.cursorNube || 0, ...[...(d.personas || []), ...(d.visitas || []), ...(d.actividades || [])].map(x => x.actualizado || 0));
  await ajuste('cursorNube', mx);
  await cargar();
}
let bajando = false;
async function bajar(avisar) {
  if (!nubeActiva() || bajando || !navigator.onLine || !M.codigo) return false;
  bajando = true;
  try {
    const d = await bajarTodo(M.codigo, M.cursorNube || 0);
    const antes = personas.length; await mezclarNube(d);
    if (cur && ['inicio', 'personas'].includes(cur.nombre) && personas.length !== antes) go(cur.nombre);
    return true;
  } catch (e) {
    if (e.message === 'codigo') { await ajuste('codigo', ''); go('acceso'); }
    else if (avisar === true) aviso('No se pudo actualizar. Revisa tu señal.');
    return false;
  } finally { bajando = false; }
}
function botonSync() {
  if (!nubeActiva()) return null;
  const n = nPend();
  const mini = (cls, txt, fn, dis) => h('button', { class: 'mini ' + cls, onclick: fn, disabled: dis }, ico('refrescar'), txt);
  if (subiendo) return mini('', 'Subiendo…', null, true);
  if (tOk && Date.now() - tOk < 3000) return mini('ok', 'Subido ✓', () => {});
  if (n > 0) return mini('pend', `${n} por subir`, () => manual());
  return mini('', 'Actualizar', () => manual());
}
function manual() {
  const n = nPend();
  if (!navigator.onLine) { aviso(n ? 'Sin internet por ahora. Se subirá solo cuando vuelva.' : 'Sin internet, pero no hay nada pendiente.'); return; }
  if (!n) { bajar(true).then(ok => { if (ok) aviso('Todo al día ✓'); }); return; }
  sincronizar(true).then(() => bajar());
}
window.addEventListener('online', () => { repintar(); sincronizar().then(() => bajar()); });
window.addEventListener('offline', repintar);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sincronizar().then(() => bajar()); });
setInterval(() => sincronizar().then(() => bajar()), 120000);

/* ---------- respaldo en archivo (extra), importación y planilla ---------- */
const pendientesArchivo = () => {
  const t = M.ultimoRespaldo || 0;
  return personas.filter(p => p.actualizado > t).length + visitas.filter(v => v.actualizado > t).length;
};
const hoyStr = () => new Date().toLocaleDateString('sv-SE');
async function entregarArchivo(nombre, texto, tipo) {
  const file = new File([texto], nombre, { type: tipo });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nombre }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = h('a', { href: URL.createObjectURL(file), download: nombre }); document.body.append(a); a.click(); a.remove();
  return true;
}
async function exportarRespaldo() {
  const data = { app: 'pesca', version: 1, exportado: Date.now(), por: M.nombre, actividades, personas, visitas };
  if (await entregarArchivo(`pesca-respaldo-${hoyStr()}.json`, JSON.stringify(data), 'application/json')) {
    await ajuste('ultimoRespaldo', Date.now()); aviso('Respaldo guardado ✓'); go(cur.nombre === 'mas' ? 'mas' : 'inicio');
  }
}
async function importar(file) {
  if (!file) return;
  try {
    const d = JSON.parse(await file.text());
    if (d.app !== 'pesca') throw new Error('no es de Pesca');
    let nuevos = 0, actualizados = 0;
    const mezclar = async (store, entrantes, actuales) => {
      for (const x of entrantes || []) {
        const ya = actuales.find(y => y.id === x.id);
        if (!ya) { await DB.poner(store, x); nuevos++; }
        else if ((x.actualizado || 0) > (ya.actualizado || 0)) { await DB.poner(store, x); actualizados++; }
      }
    };
    await mezclar('actividades', d.actividades, actividades);
    await mezclar('personas', d.personas, personas);
    const muertas = new Set([...(d.personas || []), ...personas].filter(p => p.eliminado).map(p => p.id));
    await mezclar('visitas', (d.visitas || []).filter(v => !muertas.has(v.personaId)), visitas);
    await cargar();
    aviso(`Listo: ${nuevos} nuevos y ${actualizados} actualizados`); go('mas');
  } catch (e) { aviso('Ese archivo no es un respaldo de Pesca'); }
}
async function exportarCSV() {
  const q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"';
  const cab = ['Actividad', 'Nombre', 'Apellido', 'Teléfono', 'Dirección', 'Referencia', 'Latitud', 'Longitud', 'Necesidades', 'Estado', 'Nota', 'Registrado por', 'Fecha registro', 'N° visitas', 'Última visita'];
  const filas = vivas().sort((a, b) => a.creado - b.creado).map(p => {
    const vs = visitas.filter(v => v.personaId === p.id).sort((a, b) => b.fecha - a.fecha);
    return [(actividades.find(a => a.id === p.actividadId) || {}).nombre, p.nombre, p.apellido, p.telefono, p.direccion, p.referencia, p.lat, p.lng,
      p.necesidades.map(nombreNecesidad).join(' / '), ESTADOS[p.estado][0], p.nota, p.registradoPor, new Date(p.creado).toLocaleString('es-CL'), vs.length, vs[0] ? new Date(vs[0].fecha).toLocaleString('es-CL') : ''];
  });
  await entregarArchivo(`pesca-personas-${hoyStr()}.csv`, '﻿' + [cab, ...filas].map(f => f.map(q).join(';')).join('\r\n'), 'text/csv');
}

/* ---------- inicio de la app ---------- */
(async function iniciar() {
  M = await DB.leerMeta(); await cargar();
  // Chiloé ya no va: se saca si no tiene personas, para que nadie se confunda.
  const chiloe = actividades.find(a => a.id === 'act-chiloe');
  if (chiloe && !personas.some(p => p.actividadId === 'act-chiloe') && actividades.length > 1) {
    await DB.borrar('actividades', 'act-chiloe'); await cargar();
    if (M.actividad === 'act-chiloe') await ajuste('actividad', 'act-pintana');
  }
  if (!actividades.length) {
    const t = Date.now();
    await DB.poner('actividades', { id: 'act-pintana', nombre: 'La Pintana', creado: t, actualizado: t });
    await cargar();
  }
  if (!M.actividad) await ajuste('actividad', actividades[0].id);
  if (!M.primerUso) await ajuste('primerUso', Date.now());
  if (!M.dispositivo) await ajuste('dispositivo', DB.uid());
  aplicarLetra();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ('serviceWorker' in navigator) {
    const habia = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) hayNueva = true; });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
      r.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); });
    }).catch(() => {});
  }
  if (nubeActiva() && !M.codigo) go('acceso'); else { go(M.nombre ? 'inicio' : 'bienvenida'); bajar(); }
})();
