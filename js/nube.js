// Subida a la base común. Es un "buzón": la app solo puede ENVIAR registros, no leer los de otros.
// Mientras url/key estén vacías la subida automática está apagada y la app funciona solo con el teléfono.
export const NUBE = { url: '', key: '' };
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
