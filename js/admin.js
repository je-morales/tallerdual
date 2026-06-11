/* =========================================================
   Taller Dual — js/admin.js  (módulo ES)
   Panel de administración: autenticación con Supabase Auth,
   CRUD de piezas y subida de fotos al bucket "piezas".
   ========================================================= */

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const cfg = window.TD_CONFIG || {};
const configurado = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes('TU-PROYECTO');

const $ = (sel) => document.querySelector(sel);
const vistaLogin = $('#vista-login');
const vistaPanel = $('#vista-panel');

if (!configurado) {
  vistaLogin.hidden = true;
  $('#sin-config').hidden = false;
  throw new Error('Supabase sin configurar');
}

const supabase = createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

/* ---------- estado ---------- */
let piezas = [];
let editandoId = null;

/* ---------- sesión ---------- */
async function refrescarSesion() {
  const { data: { session } } = await supabase.auth.getSession();
  const dentro = !!session;
  vistaLogin.hidden = dentro;
  vistaPanel.hidden = !dentro;
  $('#btn-salir').hidden = !dentro;
  if (dentro) cargarPiezas();
}

$('#form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const err = $('#login-error');
  err.hidden = true;
  const { error } = await supabase.auth.signInWithPassword({
    email: f.get('email'),
    password: f.get('password'),
  });
  if (error) {
    err.textContent = 'No se pudo iniciar sesión. Revisa el correo y la contraseña.';
    err.hidden = false;
    return;
  }
  refrescarSesion();
});

$('#btn-salir').addEventListener('click', async () => {
  await supabase.auth.signOut();
  refrescarSesion();
});

/* ---------- listado ---------- */
async function cargarPiezas() {
  const { data, error } = await supabase
    .from('piezas')
    .select('*')
    .order('orden', { ascending: true })
    .order('creado_en', { ascending: true });
  if (error) {
    $('#lista-piezas').innerHTML = `<li class="vacio">Error al cargar: ${error.message}</li>`;
    return;
  }
  piezas = data || [];
  renderLista();
}

function renderLista() {
  const ul = $('#lista-piezas');
  $('#contador').textContent = `(${piezas.length})`;
  if (!piezas.length) {
    ul.innerHTML = '<li class="vacio">Sin piezas todavía. Crea la primera.</li>';
    return;
  }
  ul.innerHTML = piezas.map((p) => `
    <li class="item${p.id === editandoId ? ' activo' : ''}" data-id="${p.id}">
      <img src="${p.imagen_url || 'assets/logo/monograma.svg'}" alt="">
      <div class="item-info">
        <strong>${escapar(p.nombre)}</strong>
        <span>${escapar([p.tipo, p.madera].filter(Boolean).join(' · '))}</span>
      </div>
      <span class="badge ${p.publicado ? 'pub' : 'borrador'}">${p.publicado ? 'Publicada' : 'Borrador'}</span>
    </li>`).join('');
  ul.querySelectorAll('.item').forEach((li) =>
    li.addEventListener('click', () => editar(li.dataset.id))
  );
}

const escapar = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- formulario ---------- */
const form = $('#form-pieza');
const formWrap = $('#form-wrap');

function abrirForm(p = null) {
  editandoId = p?.id || null;
  formWrap.hidden = false;
  $('#form-titulo').textContent = p ? 'Editar pieza' : 'Nueva pieza';
  $('#btn-eliminar').hidden = !p;
  $('#form-msg').textContent = '';
  form.reset();
  if (p) {
    form.id.value = p.id;
    form.nombre.value = p.nombre || '';
    form.tipo.value = p.tipo || '';
    form.madera.value = p.madera || '';
    form.plazas.value = p.plazas ?? '';
    form.tapiz.value = p.tapiz || '';
    form.dimensiones.value = p.dimensiones || '';
    form.descripcion.value = p.descripcion || '';
    form.orden.value = p.orden ?? 0;
    form.publicado.checked = !!p.publicado;
    $('#img-actual').textContent = p.imagen_url ? `Foto actual: ${p.imagen_url.split('/').pop()}` : 'Sin foto';
  } else {
    $('#img-actual').textContent = '';
  }
  renderLista();
  formWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function editar(id) {
  const p = piezas.find((x) => String(x.id) === String(id));
  if (p) abrirForm(p);
}

$('#btn-nueva').addEventListener('click', () => abrirForm());
$('#btn-cancelar').addEventListener('click', () => {
  formWrap.hidden = true;
  editandoId = null;
  renderLista();
});

/* ---------- guardar ---------- */
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = $('#form-msg');
  const btn = $('#btn-guardar');
  btn.disabled = true;
  msg.textContent = 'Guardando…';

  try {
    let imagen_url;
    const archivo = form.imagen.files[0];
    if (archivo) {
      msg.textContent = 'Subiendo foto…';
      const ext = archivo.name.split('.').pop().toLowerCase();
      const ruta = `${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('piezas').upload(ruta, archivo, { upsert: false });
      if (upErr) throw upErr;
      imagen_url = supabase.storage.from('piezas').getPublicUrl(ruta).data.publicUrl;
    }

    const registro = {
      nombre: form.nombre.value.trim(),
      tipo: form.tipo.value.trim().toLowerCase(),
      madera: form.madera.value.trim() || null,
      plazas: form.plazas.value ? Number(form.plazas.value) : null,
      tapiz: form.tapiz.value.trim() || null,
      dimensiones: form.dimensiones.value.trim() || null,
      descripcion: form.descripcion.value.trim() || null,
      orden: Number(form.orden.value) || 0,
      publicado: form.publicado.checked,
    };
    if (imagen_url) registro.imagen_url = imagen_url;

    const id = form.id.value;
    const { error } = id
      ? await supabase.from('piezas').update(registro).eq('id', id)
      : await supabase.from('piezas').insert(registro);
    if (error) throw error;

    msg.textContent = 'Pieza guardada.';
    await cargarPiezas();
    if (!id) abrirForm(piezas[piezas.length - 1] || null);
  } catch (err) {
    msg.textContent = `Error: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
});

/* ---------- eliminar ---------- */
$('#btn-eliminar').addEventListener('click', async () => {
  const id = form.id.value;
  if (!id) return;
  if (!confirm('¿Eliminar esta pieza? Esta acción no se puede deshacer.')) return;
  const { error } = await supabase.from('piezas').delete().eq('id', id);
  $('#form-msg').textContent = error ? `Error: ${error.message}` : 'Pieza eliminada.';
  if (!error) {
    formWrap.hidden = true;
    editandoId = null;
    cargarPiezas();
  }
});

/* ---------- arranque ---------- */
supabase.auth.onAuthStateChange(() => refrescarSesion());
refrescarSesion();
