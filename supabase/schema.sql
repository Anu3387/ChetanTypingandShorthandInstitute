-- Chetan and Typing Institute: Supabase > SQL Editor मध्ये एकदा चालवा.
create table profiles(id uuid primary key references auth.users on delete cascade, name text not null, mobile text not null unique, email text,
  role text not null default 'student' check(role in('student','admin')), active boolean not null default true, created_at timestamptz not null default now());
create table courses(id text primary key default gen_random_uuid()::text, title text not null, description text default '', sort int default 1, published boolean default true);
create table enrollments(student_id uuid references profiles on delete cascade, course_id text references courses on delete cascade, created_at timestamptz default now(), primary key(student_id,course_id));
create table chapters(id text primary key default gen_random_uuid()::text, course_id text not null references courses on delete cascade, title text not null, sort int default 1, book_ref text default '');
create table lessons(id text primary key default gen_random_uuid()::text, chapter_id text not null references chapters on delete cascade, sort int default 1, title text not null,
  description text default '', rules text default '', examples text default '', exercises text default '', video_url text default '', book_ref text default '', page_ref text default '',
  is_sample boolean default false, published boolean default true);
create table lesson_progress(student_id uuid references profiles on delete cascade, lesson_id text references lessons on delete cascade, created_at timestamptz default now(), primary key(student_id,lesson_id));
create table speeds(wpm int primary key check(wpm between 10 and 250));
create table passages(id text primary key default gen_random_uuid()::text, title text not null, body text not null, level text not null default 'easy' check(level in('easy','medium','hard')),
  kind text not null default 'both' check(kind in('practice','test','both')), sort int default 1, is_sample boolean default false, published boolean default true);
create table passage_audio(id text primary key default gen_random_uuid()::text, passage_id text not null references passages on delete cascade, wpm int not null, url text not null, duration numeric not null, source text not null default 'upload', unique(passage_id,wpm));
create table attempts(id text primary key default gen_random_uuid()::text, student_id uuid not null references profiles on delete cascade, passage_id text references passages on delete set null, passage_title text not null,
  kind text not null check(kind in('practice','test')), wpm int not null, accuracy numeric not null check(accuracy between 0 and 100), total int not null, correct int not null, wrong int not null, missing int not null, extra int not null, typed text, created_at timestamptz not null default now());
create index on attempts(student_id,created_at desc);
create table announcements(id text primary key default gen_random_uuid()::text, body text not null, active boolean default true, created_at timestamptz not null default now());
create table reference_files(id text primary key default gen_random_uuid()::text, title text not null, path text not null, note text default '', created_at timestamptz not null default now());
create table settings(id int primary key default 1 check(id=1), address text default '', phone text default '', whatsapp text default '', email text default '', map_url text default '', facebook text default '', instagram text default '', youtube text default '', logo_url text default '', intro text default '', require_login boolean default false);

create function is_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and active) $$;
create function is_active() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=auth.uid() and active) $$;
create function can_read() returns boolean language sql stable security definer set search_path='' as $$ select public.is_active() or not coalesce((select require_login from public.settings where id=1),false) $$;

do $$ declare t text; begin
  foreach t in array array['profiles','courses','enrollments','chapters','lessons','lesson_progress','speeds','passages','passage_audio','attempts','announcements','reference_files','settings'] loop
    execute format('alter table %I enable row level security',t);
    execute format('revoke all on %I from anon, authenticated',t);
    execute format('grant select, insert, update, delete on %I to authenticated',t);
    execute format('grant all on %I to service_role',t);
    if t<>'profiles' then execute format('create policy admin_all on %I for all to authenticated using (is_admin()) with check (is_admin())',t); end if;
  end loop;
  foreach t in array array['courses','chapters','lessons','speeds','passages','passage_audio','announcements','settings'] loop execute format('grant select on %I to anon',t); end loop;
end $$;
create policy own_profile on profiles for select to authenticated using (id=auth.uid() or is_admin());
create policy admin_edit on profiles for update to authenticated using (is_admin()) with check (is_admin());
create policy read_all on courses for select using (published);
create policy read_all on chapters for select using (true);
create policy read_all on speeds for select using (true);
create policy read_all on settings for select using (true);
create policy read_all on announcements for select using (active);
create policy read_all on lessons for select using (published and can_read());
create policy read_all on passages for select using (published and can_read());
create policy read_all on passage_audio for select using (can_read());
create policy own_read on enrollments for select to authenticated using (student_id=auth.uid());
create policy own_read on lesson_progress for select to authenticated using (student_id=auth.uid());
create policy own_add on lesson_progress for insert to authenticated with check (student_id=auth.uid() and is_active());
create policy own_del on lesson_progress for delete to authenticated using (student_id=auth.uid());
create policy own_read on attempts for select to authenticated using (student_id=auth.uid());
create policy own_add on attempts for insert to authenticated with check (student_id=auth.uid() and is_active());

-- फाइल साठवण: media सर्वांना ऐकता/पाहता येते, reference फक्त प्रशासकांना.
insert into storage.buckets(id,name,public) values('media','media',true),('reference','reference',false) on conflict do nothing;
create policy cti_admin_files on storage.objects for all to authenticated using (bucket_id in('media','reference') and public.is_admin()) with check (bucket_id in('media','reference') and public.is_admin());
