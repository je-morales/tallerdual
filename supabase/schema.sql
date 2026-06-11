-- =========================================================
-- Taller Dual — esquema de Supabase
-- Ejecutar en: Supabase Dashboard > SQL Editor > New query
-- =========================================================

-- 1. Tabla de piezas
create table if not exists public.piezas (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  tipo        text not null,              -- mesa, sillón, sofá, silla, banco…
  madera      text,                       -- rosa morada, encino, parota…
  plazas      int,                        -- null si no aplica (p. ej. mesas usan "comensales" en descripción)
  tapiz       text,                       -- azul marino, lino crudo… (null si no aplica)
  dimensiones text,                       -- "180 × 90 × 75 cm"
  descripcion text,
  imagen_url  text,                       -- URL pública (bucket "piezas" o externa)
  orden       int default 0,              -- orden de aparición en la galería
  publicado   boolean not null default true,
  creado_en   timestamptz not null default now()
);

comment on table public.piezas is 'Catálogo de muebles de Taller Dual';

-- 2. Row Level Security
alter table public.piezas enable row level security;

-- Cualquiera puede leer las piezas publicadas (la galería pública)
create policy "lectura_publica"
  on public.piezas for select
  using (publicado = true);

-- Usuarios autenticados (tú y Sujey) pueden todo, incluidas las no publicadas
create policy "admin_select"
  on public.piezas for select
  to authenticated
  using (true);

create policy "admin_insert"
  on public.piezas for insert
  to authenticated
  with check (true);

create policy "admin_update"
  on public.piezas for update
  to authenticated
  using (true);

create policy "admin_delete"
  on public.piezas for delete
  to authenticated
  using (true);

-- 3. Bucket de Storage para las fotos
insert into storage.buckets (id, name, public)
values ('piezas', 'piezas', true)
on conflict (id) do nothing;

-- Lectura pública de las imágenes
create policy "imagenes_lectura_publica"
  on storage.objects for select
  using (bucket_id = 'piezas');

-- Subida/edición/borrado solo autenticados
create policy "imagenes_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'piezas');

create policy "imagenes_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'piezas');

create policy "imagenes_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'piezas');

-- 4. Datos iniciales (las tres piezas actuales)
--    Nota: las imagen_url apuntan a los assets locales del sitio;
--    al subir fotos desde el panel de admin se reemplazan por URLs del bucket.
insert into public.piezas (nombre, tipo, madera, plazas, tapiz, descripcion, imagen_url, orden) values
  ('Mesa de comedor', 'mesa',   'madera maciza', null, null,           'Sobre amplio para seis comensales, cantos suavizados.', 'assets/img/mesa.jpg',   1),
  ('Sillón Dual',     'sillón', 'madera maciza', 1,    'azul marino',  'Perfil midcentury, estructura expuesta y cojines sueltos.', 'assets/img/sillon.jpg', 2),
  ('Sofá tres plazas','sofá',   'madera maciza', 3,    'tela azul',    'Brazos esculpidos y respaldo en tres cuerpos.', 'assets/img/sofa.jpg',   3);
