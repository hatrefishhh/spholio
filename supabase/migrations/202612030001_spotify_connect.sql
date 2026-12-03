-- Only the Edge Function service role may access these tables/RPCs.
create table public.spotify_link_requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state_hash text not null unique,
  verifier_encrypted text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '10 minutes',
  consumed_at timestamptz
);
create table public.spotify_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  spotify_user_id text not null unique,
  display_name text,
  access_encrypted text not null,
  refresh_encrypted text not null,
  expires_at timestamptz not null,
  scope text not null,
  connected_at timestamptz not null default now(),
  refresh_lease uuid,
  lease_until timestamptz,
  reconnect boolean not null default false
);
alter table public.spotify_link_requests enable row level security;
alter table public.spotify_connections enable row level security;
revoke all on public.spotify_link_requests, public.spotify_connections from public, anon, authenticated;
grant all on public.spotify_link_requests, public.spotify_connections to service_role;

create function public.spotify_start_request(p_user uuid, p_hash text, p_verifier text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  -- Serialize starts per user, including when no request exists yet.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  if exists (select 1 from public.spotify_link_requests where user_id=p_user and created_at > now()-interval '30 seconds') then
    raise exception 'Please wait before retrying';
  end if;
  insert into public.spotify_link_requests(user_id,state_hash,verifier_encrypted)
  values(p_user,p_hash,p_verifier)
  on conflict(user_id) do update set state_hash=p_hash, verifier_encrypted=p_verifier,
    created_at=now(), expires_at=now()+interval '10 minutes', consumed_at=null;
end $$;

create function public.spotify_consume_request(p_hash text)
returns setof public.spotify_link_requests language sql security invoker set search_path = '' as $$
  update public.spotify_link_requests set consumed_at=now()
  where state_hash=p_hash and consumed_at is null and expires_at>now() returning *;
$$;

create function public.spotify_finish_request(p_hash text, p_spotify_id text, p_name text,
  p_access text, p_refresh text, p_expires timestamptz, p_scope text)
returns void language plpgsql security invoker set search_path = '' as $$
declare uid uuid;
begin
  select user_id into uid from public.spotify_link_requests
    where state_hash=p_hash and consumed_at is not null and expires_at>now() for update;
  if uid is null then raise exception 'Expired or superseded request'; end if;
  insert into public.spotify_connections(user_id,spotify_user_id,display_name,access_encrypted,refresh_encrypted,expires_at,scope)
    values(uid,p_spotify_id,p_name,p_access,p_refresh,p_expires,p_scope)
  on conflict(user_id) do update set spotify_user_id=p_spotify_id, display_name=p_name,
    access_encrypted=p_access,refresh_encrypted=p_refresh,expires_at=p_expires,scope=p_scope,
    connected_at=now(),reconnect=false,refresh_lease=null,lease_until=null;
  delete from public.spotify_link_requests where state_hash=p_hash;
end $$;
revoke all on function public.spotify_start_request(uuid,text,text), public.spotify_consume_request(text),
  public.spotify_finish_request(text,text,text,text,text,timestamptz,text) from public, anon, authenticated;
grant execute on function public.spotify_start_request(uuid,text,text), public.spotify_consume_request(text),
  public.spotify_finish_request(text,text,text,text,text,timestamptz,text) to service_role;
