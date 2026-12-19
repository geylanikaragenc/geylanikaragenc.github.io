-- New, isolated staging Supabase project only. No connection to the owner blog.
begin;
create schema community_private;
revoke all on schema community_private from public, anon, authenticated;
grant usage on schema community_private to authenticated;

create table community_private.members (
  user_id uuid unique not null references auth.users(id) on delete cascade,
  profile_id uuid primary key default gen_random_uuid()
);
alter table community_private.members enable row level security;
revoke all on community_private.members from public, anon, authenticated;

-- Trusted, staging-only catalogue populated from PUBLIC posts by a reviewed import.
create table community_private.public_post_refs (
  ref text primary key check (ref ~ '^[A-Za-z0-9_-]{1,100}$')
);
alter table community_private.public_post_refs enable row level security;
revoke all on community_private.public_post_refs from public, anon, authenticated;

create table public.community_profiles (
  id uuid primary key references community_private.members(profile_id) on delete cascade,
  display_name text not null check (
    display_name = btrim(display_name) and char_length(display_name) between 2 and 40
    and display_name !~ '[[:cntrl:]@<>]'
  )
);
create table public.community_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 8192)
);
create table public.community_scores (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  game_key text not null check (game_key ~ '^[a-z0-9_-]{1,60}$'),
  score bigint not null check (score between 0 and 999999999),
  primary key(user_id, game_key)
);
create table public.community_achievements (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  achievement_key text not null check (achievement_key ~ '^[a-z0-9_-]{1,60}$'),
  unlocked_at timestamptz not null default now(),
  primary key(user_id, achievement_key)
);
create table public.community_relationships (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references public.community_profiles(id) on delete cascade,
  recipient uuid not null references public.community_profiles(id) on delete cascade,
  state text not null default 'pending' check (state in ('pending','accepted','ended')),
  created_at timestamptz not null default now(),
  check (requester <> recipient)
);
create unique index community_one_active_pair on public.community_relationships
  (least(requester, recipient), greatest(requester, recipient)) where state in ('pending','accepted');
create index community_relationships_requester on public.community_relationships (requester);
create index community_relationships_recipient on public.community_relationships (recipient);
create table public.community_blocks (
  blocker uuid not null references public.community_profiles(id) on delete cascade,
  blocked uuid not null references public.community_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (blocker <> blocked),
  primary key (blocker, blocked)
);
create index community_blocks_blocked on public.community_blocks (blocked);
create table public.community_messages (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.community_relationships(id) on delete cascade,
  sender uuid not null references public.community_profiles(id) on delete cascade,
  body text check (body is null or char_length(btrim(body)) between 1 and 2000),
  post_ref text check (post_ref is null or post_ref ~ '^[A-Za-z0-9_-]{1,100}$'),
  created_at timestamptz not null default now(),
  check (body is not null or post_ref is not null)
);
create index community_messages_timeline on public.community_messages(relationship_id, created_at, id);
create index community_messages_sender on public.community_messages(sender, created_at);

-- Live confirmation check on the Auth record; no user-editable metadata is consulted.
create function community_private.member_verified(p_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users u where u.id = p_user
      and not coalesce(u.is_anonymous, true)
      and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null)
      and (u.banned_until is null or u.banned_until <= now())
      and u.deleted_at is null
  )
$$;
create function community_private.is_verified()
returns boolean language sql stable security definer set search_path = ''
as $$ select community_private.member_verified(auth.uid()) $$;
create function community_private.my_profile()
returns uuid language sql stable security definer set search_path = ''
as $$
  select m.profile_id from community_private.members m
  where m.user_id = auth.uid() and community_private.is_verified()
$$;
create function community_private.is_blocked_pair(p_a uuid, p_b uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.community_blocks b
    where (b.blocker = p_a and b.blocked = p_b) or (b.blocker = p_b and b.blocked = p_a)
  )
$$;
create function community_private.can_see_profile(p_peer uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from community_private.members p
    where p.profile_id = p_peer
      and community_private.member_verified(p.user_id)
      and (select community_private.my_profile()) is not null
      and not community_private.is_blocked_pair((select community_private.my_profile()), p_peer)
  )
$$;
create function community_private.can_read_thread(p_rel uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.community_relationships r
    where r.id = p_rel and r.state = 'accepted'
      and ((r.requester = (select community_private.my_profile()) and community_private.can_see_profile(r.recipient))
        or (r.recipient = (select community_private.my_profile()) and community_private.can_see_profile(r.requester)))
  )
$$;

alter table public.community_profiles enable row level security;
alter table public.community_settings enable row level security;
alter table public.community_scores enable row level security;
alter table public.community_achievements enable row level security;
alter table public.community_relationships enable row level security;
alter table public.community_blocks enable row level security;
alter table public.community_messages enable row level security;

revoke all on public.community_profiles, public.community_settings, public.community_scores, public.community_achievements,
  public.community_relationships, public.community_blocks, public.community_messages from public, anon, authenticated;
grant select on public.community_profiles, public.community_relationships, public.community_blocks, public.community_messages to authenticated;
grant select, insert, update, delete on public.community_settings, public.community_scores, public.community_achievements to authenticated;

create policy community_directory on public.community_profiles for select to authenticated
  using (community_private.can_see_profile(id));
create policy community_own_settings on public.community_settings for all to authenticated
  using (user_id = (select auth.uid()) and (select community_private.is_verified()))
  with check (user_id = (select auth.uid()) and (select community_private.is_verified()));
create policy community_own_scores on public.community_scores for all to authenticated
  using (user_id = (select auth.uid()) and (select community_private.is_verified()))
  with check (user_id = (select auth.uid()) and (select community_private.is_verified()));
create policy community_own_achievements on public.community_achievements for all to authenticated
  using (user_id = (select auth.uid()) and (select community_private.is_verified()))
  with check (user_id = (select auth.uid()) and (select community_private.is_verified()));
create policy community_own_relationships on public.community_relationships for select to authenticated
  using (state in ('pending','accepted')
    and ((requester = (select community_private.my_profile()) and community_private.can_see_profile(recipient))
      or (recipient = (select community_private.my_profile()) and community_private.can_see_profile(requester))));
create policy community_own_blocks on public.community_blocks for select to authenticated
  using (blocker = (select community_private.my_profile()));
create policy community_approved_messages on public.community_messages for select to authenticated
  using (community_private.can_read_thread(relationship_id));

create function community_private.save_profile(p_display_name text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_user uuid := auth.uid(); v_profile uuid;
begin
  if not community_private.is_verified() then
    raise exception using errcode = '42501', message = 'Verified account required';
  end if;
  if p_display_name is null or char_length(btrim(p_display_name)) not between 2 and 40 or p_display_name ~ '[[:cntrl:]@<>]' then
    raise exception using errcode = '22023', message = 'Invalid display name';
  end if;
  insert into community_private.members (user_id) values (v_user)
  on conflict (user_id) do nothing;
  select profile_id into v_profile from community_private.members where user_id = v_user;
  insert into public.community_profiles(id, display_name) values (v_profile, btrim(p_display_name))
  on conflict (id) do update set display_name = excluded.display_name;
  return v_profile;
end
$$;

-- Lock both profiles in deterministic order to serialize messages, blocking and friendship changes.
create function community_private.lock_pair(p_me uuid, p_peer uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_size integer;
begin
  if p_me is null or p_peer is null or p_me = p_peer or p_me is distinct from community_private.my_profile() then
    raise exception using errcode = '42501', message = 'Action unavailable';
  end if;
  perform id from public.community_profiles where id in (p_me, p_peer) order by id for update;
  get diagnostics v_size = row_count;
  if v_size <> 2 then
    raise exception using errcode = '42501', message = 'Action unavailable';
  end if;
end
$$;

create function community_private.relationship(p_action text, p_peer uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := community_private.my_profile(); v_r public.community_relationships%rowtype; v_id uuid;
begin
  if p_action is null or p_action not in ('request','accept','decline','cancel','remove','block','unblock') then
    raise exception using errcode = '22023', message = 'Invalid action';
  end if;
  perform community_private.lock_pair(v_me, p_peer);
  if p_action = 'block' then
    insert into public.community_blocks(blocker, blocked) values (v_me, p_peer) on conflict do nothing;
    update public.community_relationships r set state = 'ended'
    where least(r.requester, r.recipient) = least(v_me, p_peer)
      and greatest(r.requester, r.recipient) = greatest(v_me, p_peer) and r.state in ('pending','accepted');
    return null;
  elsif p_action = 'unblock' then
    delete from public.community_blocks b where b.blocker = v_me and b.blocked = p_peer;
    return null;
  end if;
  if not community_private.can_see_profile(p_peer) then
    raise exception using errcode = '42501', message = 'Action unavailable';
  end if;
  select r.* into v_r from public.community_relationships r
  where least(r.requester, r.recipient) = least(v_me, p_peer)
    and greatest(r.requester, r.recipient) = greatest(v_me, p_peer) and r.state in ('pending','accepted');
  if p_action = 'request' and v_r.id is null then
    if (select count(*) from public.community_relationships r
        where r.requester = v_me and r.created_at >= now() - interval '1 hour') >= 12 then
      raise exception using errcode = 'P0001', message = 'Request limit reached';
    end if;
    insert into public.community_relationships(requester, recipient) values (v_me, p_peer) returning id into v_id;
    return v_id;
  elsif p_action = 'accept' and v_r.state = 'pending' and v_r.recipient = v_me then
    update public.community_relationships set state = 'accepted' where id = v_r.id;
    return v_r.id;
  elsif (p_action = 'decline' and v_r.state = 'pending' and v_r.recipient = v_me)
    or (p_action = 'cancel' and v_r.state = 'pending' and v_r.requester = v_me)
    or (p_action = 'remove' and v_r.state = 'accepted') then
    update public.community_relationships set state = 'ended' where id = v_r.id;
    return v_r.id;
  end if;
  raise exception using errcode = '42501', message = 'Action unavailable';
end
$$;

create function community_private.send_message(p_peer uuid, p_body text, p_post_ref text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := community_private.my_profile(); v_thread uuid; v_id uuid; v_body text := nullif(btrim(p_body), '');
begin
  if (v_body is null and p_post_ref is null) or char_length(v_body) > 2000
    or (p_post_ref is not null and p_post_ref !~ '^[A-Za-z0-9_-]{1,100}$') then
    raise exception using errcode = '22023', message = 'Invalid message';
  end if;
  perform community_private.lock_pair(v_me, p_peer);
  if not community_private.can_see_profile(p_peer) then
    raise exception using errcode = '42501', message = 'Action unavailable';
  end if;
  select r.id into v_thread from public.community_relationships r
  where least(r.requester, r.recipient) = least(v_me, p_peer)
    and greatest(r.requester, r.recipient) = greatest(v_me, p_peer) and r.state = 'accepted';
  if v_thread is null then
    raise exception using errcode = '42501', message = 'Action unavailable';
  end if;
  if p_post_ref is not null and not exists (select 1 from community_private.public_post_refs p where p.ref = p_post_ref) then
    raise exception using errcode = '22023', message = 'Public post unavailable';
  end if;
  if (select count(*) from public.community_messages m
      where m.sender = v_me and m.created_at >= now() - interval '1 minute') >= 20 then
    raise exception using errcode = 'P0001', message = 'Message limit reached';
  end if;
  insert into public.community_messages(relationship_id, sender, body, post_ref)
  values (v_thread, v_me, v_body, p_post_ref) returning id into v_id;
  return v_id;
end
$$;

-- PostgREST exposes only public. Wrappers are invoker functions; privileged implementations
-- stay in the unexposed schema and independently verify the current account.
create function public.community_my_profile() returns uuid
language sql stable security invoker set search_path = ''
as $$ select community_private.my_profile() $$;
create function public.community_save_profile(p_display_name text) returns uuid
language sql security invoker set search_path = ''
as $$ select community_private.save_profile(p_display_name) $$;
create function public.community_relationship(p_action text, p_peer uuid) returns uuid
language sql security invoker set search_path = ''
as $$ select community_private.relationship(p_action, p_peer) $$;
create function public.community_send_message(p_peer uuid, p_body text default null, p_post_ref text default null) returns uuid
language sql security invoker set search_path = ''
as $$ select community_private.send_message(p_peer, p_body, p_post_ref) $$;

revoke execute on all functions in schema community_private from public, anon, authenticated;
grant execute on function community_private.is_verified(), community_private.my_profile(), community_private.can_see_profile(uuid),
  community_private.can_read_thread(uuid), community_private.save_profile(text), community_private.relationship(text, uuid),
  community_private.send_message(uuid, text, text) to authenticated;
revoke execute on function public.community_my_profile(), public.community_save_profile(text),
  public.community_relationship(text, uuid), public.community_send_message(uuid, text, text) from public, anon, authenticated;
grant execute on function public.community_my_profile(), public.community_save_profile(text),
  public.community_relationship(text, uuid), public.community_send_message(uuid, text, text) to authenticated;
commit;
