-- ============================================================
-- ESQUEMA DE BASE DE DATOS SUPABASE PARA VIBECHECK
-- Proyecto: qxofcwheqxootpanwiam
-- ============================================================

-- 1. Tabla de Registros Diarios de Ánimo (mood_entries)
create table if not exists public.mood_entries (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete set null,
  mood_id text not null,
  mood_label text not null,
  note text,
  is_distress boolean default false,
  created_at timestamptz default now()
);

-- 2. Tabla de Gestión de Tareas Estudiantiles (student_tasks)
create table if not exists public.student_tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete set null,
  title text not null,
  done boolean default false,
  created_at timestamptz default now()
);

-- 3. Tabla de Directorio de Servicios Verificados (verified_services)
create table if not exists public.verified_services (
  id uuid default gen_random_uuid() primary key,
  city text not null,
  category text not null,
  name text not null,
  description text not null,
  phone text not null,
  whatsapp text,
  entity text not null,
  schedule text not null,
  created_at timestamptz default now()
);

-- Habilitar Row Level Security (RLS) con políticas abiertas para el prototipo
alter table public.mood_entries enable row level security;
alter table public.student_tasks enable row level security;
alter table public.verified_services enable row level security;

create policy "Permitir lectura y escritura de mood_entries"
  on public.mood_entries for all
  using (true)
  with check (true);

create policy "Permitir lectura y escritura de student_tasks"
  on public.student_tasks for all
  using (true)
  with check (true);

create policy "Permitir lectura publica de verified_services"
  on public.verified_services for select
  using (true);
