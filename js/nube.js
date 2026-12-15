// Base común. La llave es la pública (anon): solo permite llamar a subir_registros (enviar) y leer_registros (leer, SOLO con el código
// de la iglesia, que se revisa en el servidor y no está en este archivo). Las tablas no se pueden leer ni escribir directamente.
// Si url/key quedan vacías la subida automática se apaga y la app funciona solo con el teléfono.
export const NUBE = { url: 'https://tojhscgysikoscikyykz.supabase.co', key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvamhzY2d5c2lrb3NjaWt5eWt6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNTY2OTksImV4cCI6MjExMjgzMjY5OX0.3SvayHaIU5MRugUfF5oJat6CSebePQEyNssQraqbJbw' };
export const nubeActiva = () => !!(NUBE.url && NUBE.key);

export async function subirLote(x, dispositivo) {
  const P = x.personas, V = x.visitas, A = x.actividades, TAM = 100;
  const pasos = Math.max(Math.ceil(P.length / TAM), Math.ceil(V.length / TAM), Math.ceil(A.length / TAM), 1);
  for (let i = 0; i < pasos; i++) {
    const r = await fetch(NUBE.url + '/rest/v1/rpc/subir_registros', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: NUBE.key, Authorization: 'Bearer ' + NUBE.key },
      body: JSON.stringify({
        p_personas: P.slice(i * TAM, (i + 1) * TAM), p_visitas: V.slice(i * TAM, (i + 1) * TAM),
        p_actividades: A.slice(i * TAM, (i + 1) * TAM), p_dispositivo: dispositivo || '',
      }),
    });
    if (!r.ok) throw new Error('subida ' + r.status);
  }
}

// Descarga lo de todo el equipo. Lanza Error('codigo') si el código no es el correcto y Error('bloqueado') si hubo demasiados intentos.
export async function bajarTodo(codigo, desde) {
  const r = await fetch(NUBE.url + '/rest/v1/rpc/leer_registros', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: NUBE.key, Authorization: 'Bearer ' + NUBE.key },
    body: JSON.stringify({ p_codigo: String(codigo), p_desde: desde || 0 }),
  });
  if (!r.ok) {
    let m = ''; try { m = (await r.json()).message || ''; } catch (e) {}
    if (m.includes('bloqueado')) throw new Error('bloqueado');
    if (m.includes('codigo')) throw new Error('codigo');
    throw new Error('bajada ' + r.status);
  }
  return r.json();
}
