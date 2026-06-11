/* =========================================================
   Taller Dual — js/galeria.js  (módulo ES)
   Galería dinámica conectada a Supabase: carga las piezas,
   genera filtros por tipo y abre el detalle de cada una.
   Si Supabase no está configurado, usa los datos locales.
   ========================================================= */

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const grid = document.getElementById('gal-grid');
const filtros = document.getElementById('gal-filtros');
const modal = document.getElementById('pieza-modal');
if (!grid) throw new Error('galeria: falta #gal-grid');

/* ---------- datos de respaldo (sin Supabase) ---------- */
const PIEZAS_LOCALES = [
  { id: 'l1', nombre: 'Mesa de comedor', tipo: 'mesa', madera: 'madera maciza', plazas: null, tapiz: null, descripcion: 'Sobre amplio para seis comensales, cantos suavizados.', imagen_url: 'assets/img/mesa.jpg', orden: 1 },
  { id: 'l2', nombre: 'Sillón Dual', tipo: 'sillón', madera: 'madera maciza', plazas: 1, tapiz: 'azul marino', descripcion: 'Perfil midcentury, estructura expuesta y cojines sueltos.', imagen_url: 'assets/img/sillon.jpg', orden: 2 },
  { id: 'l3', nombre: 'Sofá tres plazas', tipo: 'sofá', madera: 'madera maciza', plazas: 3, tapiz: 'tela azul', descripcion: 'Brazos esculpidos y respaldo en tres cuerpos.', imagen_url: 'assets/img/sofa.jpg', orden: 3 },
];

/* ---------- cliente Supabase (si hay credenciales reales) ---------- */
const cfg = window.TD_CONFIG || {};
const configurado = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes('TU-PROYECTO');
const supabase = configurado ? createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

/* ---------- estado ---------- */
let piezas = [];
let filtroActivo = 'todas';

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* devuelve null si el campo está vacío o solo tiene espacios */
const val = (v) => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === '' ? null : s;
};

/* línea de specs de la tarjeta: imprime todo campo con valor, omite vacíos */
const specLinea = (p) => [
  val(p.tipo),
  val(p.madera),
  p.plazas ? `${p.plazas} plaza${p.plazas > 1 ? 's' : ''}` : null,
  val(p.tapiz) ? `tapiz ${val(p.tapiz)}` : null,
  val(p.dimensiones),
].filter(Boolean).join(' · ');

const capital = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

/* ---------- skeleton mientras carga ---------- */
function renderSkeleton(n = 3) {
  grid.innerHTML = Array.from({ length: n }, () => `
    <article class="pieza pieza-skeleton" aria-hidden="true">
      <figure></figure>
      <div class="sk-line sk-w60"></div>
      <div class="sk-line sk-w40"></div>
    </article>`).join('');
}

/* ---------- render de piezas ---------- */
function renderPiezas() {
  const visibles = filtroActivo === 'todas' ? piezas : piezas.filter((p) => p.tipo === filtroActivo);

  if (!visibles.length) {
    grid.innerHTML = `<p class="gal-vacio">Aún no hay piezas en esta categoría. Pregúntanos: las hacemos por encargo.</p>`;
    return;
  }

  grid.innerHTML = visibles.map((p, i) => `
    <article class="pieza reveal" data-id="${esc(p.id)}" tabindex="0" role="button"
             aria-label="Ver detalle de ${esc(p.nombre)}">
      <figure><img src="${esc(p.imagen_url)}" alt="${esc(p.nombre)}${p.madera ? ' en ' + esc(p.madera) : ''}" loading="lazy"></figure>
      <div class="pieza-meta">
        <h3>${esc(p.nombre)}</h3>
        <span class="num">Pieza · ${String(i + 1).padStart(2, '0')}</span>
      </div>
      <p class="pieza-desc">${esc(specLinea(p))}</p>
    </article>`).join('');

  grid.querySelectorAll('.pieza').forEach((el) => {
    window.TD?.observe(el);
    el.addEventListener('click', () => abrirModal(el.dataset.id));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirModal(el.dataset.id); }
    });
  });
  grid.querySelectorAll('img').forEach((img) => window.TD?.watchImg(img));
}

/* ---------- filtros por tipo ---------- */
function renderFiltros() {
  const tipos = [...new Set(piezas.map((p) => p.tipo).filter(Boolean))];
  if (tipos.length < 2) { filtros.hidden = true; return; }

  filtros.hidden = false;
  filtros.innerHTML = ['todas', ...tipos].map((t) => `
    <button class="chip${t === filtroActivo ? ' activo' : ''}" data-tipo="${esc(t)}">
      ${t === 'todas' ? 'Todas' : esc(capital(t))}
    </button>`).join('');

  filtros.querySelectorAll('.chip').forEach((b) =>
    b.addEventListener('click', () => {
      filtroActivo = b.dataset.tipo;
      renderFiltros();
      renderPiezas();
    })
  );
}

/* ---------- modal de detalle ---------- */
function abrirModal(id) {
  const p = piezas.find((x) => String(x.id) === String(id));
  if (!p || !modal) return;

  const filas = [
    ['Tipo', capital(val(p.tipo))],
    ['Madera', val(p.madera)],
    ['Plazas', p.plazas || null],
    ['Tapiz', val(p.tapiz)],
    ['Dimensiones', val(p.dimensiones)],
  ].filter(([, v]) => v != null);

  modal.querySelector('.modal-body').innerHTML = `
    <figure class="modal-img"><img src="${esc(p.imagen_url)}" alt="${esc(p.nombre)}"></figure>
    <div class="modal-info">
      <span class="eyebrow">Pieza</span>
      <h3>${esc(p.nombre)}</h3>
      ${val(p.descripcion) ? `<p class="modal-desc">${esc(p.descripcion)}</p>` : ''}
      <dl class="modal-specs">
        ${filas.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
      </dl>
      <a class="btn btn-solid" href="#contacto" data-cerrar>Pedir una similar</a>
    </div>`;

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  modal.querySelector('.modal-cerrar').focus();
}

function cerrarModal() {
  if (!modal) return;
  modal.classList.remove('open');
  document.body.style.overflow = '';
}

modal?.addEventListener('click', (e) => {
  if (e.target === modal || e.target.closest('.modal-cerrar') || e.target.closest('[data-cerrar]')) cerrarModal();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarModal(); });

/* ---------- carga inicial ---------- */
async function cargar() {
  renderSkeleton();
  if (supabase) {
    const { data, error } = await supabase
      .from('piezas')
      .select('*')
      .eq('publicado', true)
      .order('orden', { ascending: true });
    if (!error && data?.length) piezas = data;
    else piezas = PIEZAS_LOCALES; // respaldo si la tabla está vacía o hay error
  } else {
    piezas = PIEZAS_LOCALES;
  }
  renderFiltros();
  renderPiezas();
}

cargar();
