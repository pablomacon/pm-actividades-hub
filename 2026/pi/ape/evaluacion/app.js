(() => {
  window.APP_CONFIG = { ...window.PM_SHARED_CONFIG };
  const slug = 'ape-evaluacion-1mg-2026', key = `pm_ape_session_${slug}`;
  let token = sessionStorage.getItem(key), revision = 0, busy = false;
  const $ = id => document.getElementById(id);
  const esc = x => String(x ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  async function post(body) {
    const r = await fetch(`${window.PM_SHARED_CONFIG.apiBaseUrl}/ape`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, sessionToken: token, tipoEvaluacion: 'estudiante' }) });
    const data = await r.json().catch(() => ({})); if (!r.ok || !data.ok) throw new Error(data.message || 'No se pudo completar la operación.'); return data;
  }
  function render(items, respuestas) {
    $('ejercicios').innerHTML = items.map(item => `<article class="ape-card" data-id="${esc(item.id)}"><h2>${esc(item.id)} · ${esc(item.titulo)}</h2><p class="consigna">${esc(item.consigna)}</p>${item.codigoEjemplo ? `<pre class="ape-code"><code>${esc(item.codigoEjemplo)}</code></pre>` : ''}${item.formato === 'codigo' ? `<label>Tu programa Java<textarea name="codigo" spellcheck="false"></textarea></label><h3>Casos de prueba</h3><div style="overflow-x:auto"><table><thead><tr><th>Caso</th><th>Entrada</th><th>Salida esperada</th><th>Qué caso verifica</th></tr></thead><tbody>${[1,2,3].map(n => `<tr class="caso-prueba"><th scope="row">${n}</th><td><input name="entrada" type="text" aria-label="Entrada del caso ${n}"></td><td><input name="salida" type="text" aria-label="Salida esperada del caso ${n}"></td><td><input name="caso" type="text" aria-label="Qué verifica el caso ${n}"></td></tr>`).join('')}</tbody></table></div>` : item.opciones.map((op, i) => `<label><input type="radio" name="${esc(item.id)}" value="${i}"> ${item.opcionesCodigo ? `<code>${esc(op)}</code>` : esc(op)}</label>`).join('')}</article>`).join('');
    for (const card of $('ejercicios').children) {
      const value = respuestas[card.dataset.id];
      if (card.querySelector('textarea')) { card.querySelector('[name=codigo]').value = value?.codigo || ''; card.querySelectorAll('.caso-prueba').forEach((fila, i) => { for (const k of ['entrada', 'salida', 'caso']) fila.querySelector(`[name=${k}]`).value = value?.pruebas?.[i]?.[k] || ''; }); }
      else if (Number.isInteger(value)) { const radio = card.querySelector(`input[value="${value}"]`); if (radio) radio.checked = true; }
    }
  }
  function recoger() {
    const datos = {};
    for (const card of $('ejercicios').children) {
      const id = card.dataset.id, codigo = card.querySelector('[name=codigo]');
      if (codigo) datos[id] = { codigo: codigo.value, pruebas: [...card.querySelectorAll('.caso-prueba')].map(fila => Object.fromEntries(['entrada', 'salida', 'caso'].map(k => [k, fila.querySelector(`[name=${k}]`).value]))) };
      else { const selected = card.querySelector('input:checked'); if (selected) datos[id] = Number(selected.value); }
    }
    return datos;
  }
  async function guardar(finalizar) {
    if (busy || (finalizar && !window.confirm('¿Finalizar tu único intento? No podrás modificarlo después.'))) return;
    const respuestas = recoger(); let terminado = false;
    busy = true; $('guardar').disabled = $('finalizar').disabled = true; $('ejercicios').querySelectorAll('input,textarea').forEach(x => x.disabled = true); $('estado').textContent = 'Guardando…';
    try { const data = await post({ accion: finalizar ? 'finalizar' : 'guardar', respuestas, revision }); revision = data.revision; terminado = finalizar; $('estado').textContent = finalizar ? 'Evaluación finalizada y guardada para revisión docente.' : 'Avances guardados.'; }
    catch (e) { $('estado').textContent = `${e.message} Conservá una copia de tu trabajo antes de recargar.`; }
    finally { busy = false; if (!terminado) { $('guardar').disabled = $('finalizar').disabled = false; $('ejercicios').querySelectorAll('input,textarea').forEach(x => x.disabled = false); } }
  }
  async function iniciar() { const data = await post({ accion: 'iniciar' }); revision = data.revision; render(data.ejercicios, data.respuestas || {}); $('login').hidden = true; $('actividad').hidden = false; }
  $('guardar').addEventListener('click', () => guardar(false)); $('finalizar').addEventListener('click', () => guardar(true));
  $('resultado').addEventListener('click', async () => { try { const d = await post({ accion: 'resultado' }); $('devolucion').textContent = `Preguntas: ${d.puntajeObjetivo} / 3. E06: ${d.notaE06} / 3. E07: ${d.notaE07} / 4. Total: ${d.total} / 10 (${d.aprobado ? 'aprobado' : 'no aprobado'}). ${d.observaciones || ''}`; } catch (e) { $('devolucion').textContent = e.message; } });
  window.addEventListener('load', () => {
    AuthService.initGoogleLogin({ onSuccess: async ({ idToken }) => { try { const data = await AuthService.validateAccess({ idToken, slug }); if (!data.ok || !data.sessionToken) throw new Error(data.message || 'No se pudo iniciar sesión.'); token = data.sessionToken; sessionStorage.setItem(key, token); $('resultado').hidden = false; await iniciar(); } catch (e) { $('loginStatus').textContent = e.message; } }, onError: ({ message }) => { $('loginStatus').textContent = message; } });
    if (token) { $('resultado').hidden = false; iniciar().catch(e => { $('loginStatus').textContent = e.message; }); }
  });
})();
