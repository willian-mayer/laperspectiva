-- =====================================================================
-- La Perspectiva: esquema inicial
--   profiles     equipo de redacción (admin, periodista, columnista)
--   invitations  invitaciones que crea el admin, por email
--   sections     secciones del diario
--   articles     notas y columnas
-- La seguridad se aplica en la base con row level security (RLS).
-- =====================================================================

-- ---------- Equipo ----------------------------------------------------
create table public.profiles (
  id            text primary key references auth."user"(id) on delete cascade,
  display_name  text not null check (char_length(trim(display_name)) between 1 and 120),
  role          text not null check (role in ('admin', 'periodista', 'columnista')),
  bio           text check (bio is null or char_length(bio) <= 600),
  avatar_url    text,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

create table public.invitations (
  email         text primary key check (email = lower(trim(email)) and email like '%@%'),
  display_name  text not null check (char_length(trim(display_name)) between 1 and 120),
  role          text not null check (role in ('admin', 'periodista', 'columnista')),
  invited_at    timestamptz not null default now(),
  claimed_by    text references auth."user"(id) on delete set null,
  claimed_at    timestamptz
);

-- Rol del usuario actual (null si no es parte del equipo o fue dado de baja).
-- security definer: se usa dentro de las políticas sin recursión de RLS.
create function public.current_app_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = (select auth.uid()) and active;
$$;

-- Al iniciar sesión, el usuario "reclama" su invitación y pasa a ser parte del equipo.
-- Si todavía no existe ningún miembro, el primero que ingresa queda como admin.
create function public.claim_invitation() returns text
language plpgsql security definer set search_path = public as $$
declare
  uid        text := (select auth.uid());
  user_email text;
  user_name  text;
  inv        public.invitations%rowtype;
  existing   text;
begin
  if uid is null then
    return null;
  end if;

  if exists (select 1 from public.profiles where id = uid) then
    select role into existing from public.profiles where id = uid and active;
    return existing;  -- null si fue dado de baja
  end if;

  select lower(u.email), u.name into user_email, user_name from auth."user" u where u.id = uid;

  -- Arranque: el primer usuario del sitio es el administrador.
  if not exists (select 1 from public.profiles) then
    insert into public.profiles (id, display_name, role)
    values (uid, coalesce(nullif(trim(user_name), ''), split_part(user_email, '@', 1)), 'admin');
    insert into public.invitations (email, display_name, role, claimed_by, claimed_at)
    values (user_email, coalesce(nullif(trim(user_name), ''), split_part(user_email, '@', 1)), 'admin', uid, now())
    on conflict (email) do update set claimed_by = excluded.claimed_by, claimed_at = excluded.claimed_at;
    return 'admin';
  end if;

  select * into inv from public.invitations
   where email = user_email and claimed_by is null
   for update;
  if not found then
    return null;
  end if;

  insert into public.profiles (id, display_name, role) values (uid, inv.display_name, inv.role);
  update public.invitations set claimed_by = uid, claimed_at = now() where email = inv.email;
  return inv.role;
end;
$$;

revoke all on function public.claim_invitation() from public, anon;
grant execute on function public.claim_invitation() to authenticated;
revoke all on function public.current_app_role() from public;
grant execute on function public.current_app_role() to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.invitations enable row level security;

-- Los perfiles (nombre, rol, biografía) son públicos: se muestran como firma de las notas.
create policy profiles_select_all on public.profiles for select to anon, authenticated using (true);
-- Cada uno edita su propia biografía y foto; el admin edita a cualquiera.
create policy profiles_update_self_or_admin on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.current_app_role()) = 'admin')
  with check (id = (select auth.uid()) or (select public.current_app_role()) = 'admin');

grant select on public.profiles to anon, authenticated;
grant update (display_name, bio, avatar_url) on public.profiles to authenticated;

-- El cambio de rol solo lo hace el admin (función aparte, para no dar permiso de columna a todos).
create function public.set_member_role(member_id text, new_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if (select public.current_app_role()) <> 'admin' then
    raise exception 'Solo el administrador puede cambiar roles';
  end if;
  if member_id = (select auth.uid()) then
    raise exception 'No puedes cambiar tu propio rol';
  end if;
  if new_role not in ('admin', 'periodista', 'columnista') then
    raise exception 'Rol inválido';
  end if;
  update public.profiles set role = new_role where id = member_id;
end;
$$;
revoke all on function public.set_member_role(text, text) from public, anon;
grant execute on function public.set_member_role(text, text) to authenticated;

-- Dar de baja / reactivar a un miembro. Sus notas publicadas se mantienen con su firma.
create function public.set_member_active(member_id text, is_active boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if (select public.current_app_role()) <> 'admin' then
    raise exception 'Solo el administrador puede dar de baja miembros';
  end if;
  if member_id = (select auth.uid()) then
    raise exception 'No puedes darte de baja a ti mismo';
  end if;
  update public.profiles set active = is_active where id = member_id;
end;
$$;
revoke all on function public.set_member_active(text, boolean) from public, anon;
grant execute on function public.set_member_active(text, boolean) to authenticated;

-- Invitaciones: solo el admin las ve y gestiona.
create policy invitations_admin_all on public.invitations for all to authenticated
  using ((select public.current_app_role()) = 'admin')
  with check ((select public.current_app_role()) = 'admin');
grant select, delete on public.invitations to authenticated;
grant insert (email, display_name, role) on public.invitations to authenticated;
grant update (display_name, role) on public.invitations to authenticated;

-- ---------- Secciones ---------------------------------------------------
create table public.sections (
  id        bigint generated always as identity primary key,
  name      text not null unique,
  slug      text not null unique check (slug ~ '^[a-z0-9-]+$'),
  position  int not null default 0
);

alter table public.sections enable row level security;
create policy sections_select_all on public.sections for select to anon, authenticated using (true);
create policy sections_admin_write on public.sections for all to authenticated
  using ((select public.current_app_role()) = 'admin')
  with check ((select public.current_app_role()) = 'admin');
grant select on public.sections to anon, authenticated;
grant insert (name, slug, position), update (name, slug, position), delete on public.sections to authenticated;

insert into public.sections (name, slug, position) values
  ('Política', 'politica', 1),
  ('Economía', 'economia', 2),
  ('Sociedad', 'sociedad', 3),
  ('Mundo', 'mundo', 4),
  ('Deportes', 'deportes', 5),
  ('Cultura', 'cultura', 6),
  ('Tecnología', 'tecnologia', 7),
  ('Opinión', 'opinion', 8);

-- ---------- Notas -------------------------------------------------------
create table public.articles (
  id             bigint generated always as identity primary key,
  slug           text not null unique check (slug ~ '^[a-z0-9-]+$'),
  kind           text not null default 'noticia' check (kind in ('noticia', 'columna')),
  title          text not null check (char_length(trim(title)) between 1 and 200),
  subtitle       text check (subtitle is null or char_length(subtitle) <= 400),
  body_html      text not null default '',
  cover_url      text,
  cover_caption  text check (cover_caption is null or char_length(cover_caption) <= 300),
  section_id     bigint references public.sections(id) on delete set null,
  author_id      text not null default auth.uid() references public.profiles(id) on delete cascade,
  status         text not null default 'borrador' check (status in ('borrador', 'revision', 'publicado')),
  featured       boolean not null default false,
  published_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index articles_published_idx on public.articles (published_at desc) where status = 'publicado';
create index articles_section_idx on public.articles (section_id, published_at desc);
create index articles_author_idx on public.articles (author_id);

-- Fechas automáticas: updated_at siempre; published_at la primera vez que se publica.
create function public.articles_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  if new.status = 'publicado' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;
create trigger articles_touch before insert or update on public.articles
  for each row execute function public.articles_touch();

alter table public.articles enable row level security;

-- Lectores (y todos): solo lo publicado.
create policy articles_select_published on public.articles for select to anon, authenticated
  using (status = 'publicado');
-- Equipo: además ve sus propios borradores; el admin ve todo.
create policy articles_select_staff on public.articles for select to authenticated
  using (author_id = (select auth.uid()) or (select public.current_app_role()) = 'admin');

-- Periodistas y columnistas crean notas propias, como borrador o enviadas a revisión.
create policy articles_insert_staff on public.articles for insert to authenticated
  with check (
    (select public.current_app_role()) = 'admin'
    or (
      (select public.current_app_role()) in ('periodista', 'columnista')
      and author_id = (select auth.uid())
      and status in ('borrador', 'revision')
      and featured = false
    )
  );
-- Editan sus notas mientras no estén publicadas; el admin edita y publica todo.
create policy articles_update_staff on public.articles for update to authenticated
  using (
    (select public.current_app_role()) = 'admin'
    or (author_id = (select auth.uid()) and status in ('borrador', 'revision')
        and (select public.current_app_role()) in ('periodista', 'columnista'))
  )
  with check (
    (select public.current_app_role()) = 'admin'
    or (author_id = (select auth.uid()) and status in ('borrador', 'revision') and featured = false)
  );
create policy articles_delete_staff on public.articles for delete to authenticated
  using (
    (select public.current_app_role()) = 'admin'
    or (author_id = (select auth.uid()) and status = 'borrador')
  );

grant select on public.articles to anon, authenticated;
grant insert (slug, kind, title, subtitle, body_html, cover_url, cover_caption, section_id, status, featured)
  on public.articles to authenticated;
grant update (slug, kind, title, subtitle, body_html, cover_url, cover_caption, section_id, status, featured)
  on public.articles to authenticated;
grant delete on public.articles to authenticated;
