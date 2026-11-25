(() => {
  window.APP_CONFIG = { ...window.PM_SHARED_CONFIG };
  const serie = document.body.dataset.serie;
  const slug = `ape-serie-${serie}`;
  const api = window.PM_SHARED_CONFIG.apiBaseUrl;
  const key = `pm_ape_session_${slug}`;
  let token = sessionStorage.getItem(key), items = [], entregas = new Map(), nivel = 'inicial';
  const borradores = new Map();
  const el = id => document.getElementById(id);
  const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  async function post(path, body) {
    const response = await fetch(`${api}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, sessionToken: token, activitySlug: slug }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.message || 'No se pudo completar la operación.');
    return data;
  }
  function card(item) {
    const prompts = item.pistas.length ? `<details><summary>Ver pistas</summary><ol>${item.pistas.map(p => `<li>${escape(p)}</li>`).join('')}</ol></details>` : '';
    const form = item.formato === 'codigo'
      ? `<p class="ape-delivery-state">${entregas.has(item.numeroEntrega) ? 'Entrega guardada.' : 'Entrega pendiente.'} La revisión es docente; el sistema no ejecuta Java.</p><form data-id="${escape(item.id)}"><label>Tu programa Java<textarea name="codigo" required spellcheck="false"></textarea></label><label>Explicá cómo lo comprobaste<textarea name="explicacion" class="explicacion" required></textarea></label><button type="submit">Guardar entrega</button><p class="ape-result" role="status"></p></form>`
      : `<form data-id="${escape(item.id)}">${item.opciones.map((op, i) => `<label><input type="radio" name="respuesta" value="${i}" required> ${item.opcionesCodigo ? `<code>${escape(op)}</code>` : escape(op)}</label>`).join('')}<button type="submit">Comprobar respuesta</button><p class="ape-result" role="status"></p></form>`;
    const ejemplo = item.codigoEjemplo ? `<pre class="ape-code"><code>${escape(item.codigoEjemplo)}</code></pre>` : '';
    const despues = item.consignaDespues ? `<p class="consigna">${escape(item.consignaDespues)}</p>` : '';
    return `<article class="ape-card"><h2>${escape(item.id)}${item.titulo ? ` · ${escape(item.titulo)}` : ''}</h2><p class="consigna">${escape(item.consigna)}</p>${ejemplo}${despues}${prompts}${form}</article>`;
  }
  function render() {
    const names = { inicial: 'Inicial', intermedio: 'Intermedio', integrador: 'Integrador' };
    el('niveles').className = 'ape-tabs';
    el('niveles').innerHTML = Object.entries(names).map(([v, label]) => `<button type="button" data-nivel="${v}" aria-pressed="${v === nivel}">${label}</button>`).join('');
    el('niveles').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      el('ejercicios').querySelectorAll('form').forEach(form => {
        if (form.elements.codigo) borradores.set(form.dataset.id, { codigo: form.elements.codigo.value, explicacion: form.elements.explicacion.value });
      });
      nivel = b.dataset.nivel; render();
    }));
    el('ejercicios').innerHTML = items.filter(x => x.nivel === nivel).map(card).join('');
    el('ejercicios').querySelectorAll('form').forEach(form => {
      const borrador = borradores.get(form.dataset.id);
      if (borrador && form.elements.codigo) { form.elements.codigo.value = borrador.codigo; form.elements.explicacion.value = borrador.explicacion; }
      form.addEventListener('submit', async event => {
      event.preventDefault();
      const item = items.find(x => x.id === form.dataset.id), result = form.querySelector('.ape-result'), button = form.querySelector('button');
      button.disabled = true; result.textContent = 'Procesando…';
      try {
        if (item.formato === 'codigo') {
          const data = await post('/entregas', { accion: 'guardar-texto', numeroEjercicio: item.numeroEntrega, codigoTexto: form.elements.codigo.value, respuestaExplicacion: form.elements.explicacion.value });
          entregas.set(item.numeroEntrega, data.entrega); borradores.delete(item.id); result.textContent = 'Entrega guardada para revisión docente.';
          form.closest('.ape-card').querySelector('.ape-delivery-state').textContent = 'Entrega guardada. La revisión es docente; el sistema no ejecuta Java.';
        } else {
          const data = await post('/ape', { accion: 'responder', ejercicio: item.id, respuesta: Number(form.elements.respuesta.value) });
          result.textContent = `${data.correcta ? 'Correcto.' : 'Revisá tu respuesta.'} ${data.justificacion}`;
        }
      } catch (error) { result.textContent = error.message; }
      finally { button.disabled = false; }
      });
    });
  }
  async function cargar() {
    const [contenido, estado] = await Promise.all([post('/ape', { accion: 'contenido' }), post('/entregas', { accion: 'estado' })]);
    items = contenido.ejercicios; entregas = new Map(estado.entregas.map(x => [Number(x.numero_ejercicio), x]));
    el('login').hidden = true; el('actividad').hidden = false; el('estado').textContent = 'Elegí un nivel. Las respuestas de opción se pueden volver a intentar.'; render();
  }
  window.addEventListener('load', () => {
    AuthService.initGoogleLogin({ onSuccess: async ({ idToken }) => { try { const data = await AuthService.validateAccess({ idToken, slug }); if (!data.ok || !data.sessionToken) throw new Error(data.message || 'No se pudo iniciar sesión.'); token = data.sessionToken; sessionStorage.setItem(key, token); await cargar(); } catch (error) { el('loginStatus').textContent = error.message; } }, onError: ({ message }) => { el('loginStatus').textContent = message; } });
    if (token) cargar().catch(() => { sessionStorage.removeItem(key); token = null; el('loginStatus').textContent = 'Iniciá sesión para continuar.'; });
  });
})();
