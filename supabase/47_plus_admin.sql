-- ============================================================================
--  47_plus_admin.sql — « Offrir Plus » : le propriétaire de HearMe offre Plus
--  à sa famille ou à ses amis depuis le panneau web.
-- ----------------------------------------------------------------------------
--  • plus_admins : la liste des comptes qui peuvent offrir (aucune politique RLS :
--    on ne s'y ajoute qu'en SQL, depuis le tableau de bord Supabase).
--  • Le cadeau est un droit « admin » rangé dans base_until (comme le fondateur) :
--    un abonnement Google Play éventuel reste à part (play_until) et until est le
--    plus tardif des deux (voir 39_plus_play.sql).
--  • Tant que Plus n'est pas lancé (enforced = false), tout le monde a déjà Plus :
--    les cadeaux sont enregistrés et comptent dès le lancement.
--  • plus_launch() est corrigé : il ne raccourcit plus un cadeau plus long que
--    les 12 mois fondateur (un « à vie » restait à vie).
-- ============================================================================

create table if not exists plus_admins (
    user_id    uuid primary key references auth.users(id) on delete cascade,
    added_at   timestamptz not null default now()
);
alter table plus_admins enable row level security; -- aucune politique : fonctions seulement

-- Le compte du propriétaire de HearMe.
insert into plus_admins(user_id)
select id from auth.users where id = '716fff71-0b4f-4af7-916d-d9b791821b8e'
on conflict do nothing;

/** « À vie » = cette date. */
create or replace function plus_forever()
returns timestamptz language sql immutable as $$ select timestamptz '2100-01-01 00:00:00+00' $$;

create or replace function plus_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
    select auth.uid() is not null and exists (select 1 from plus_admins where user_id = auth.uid())
$$;

/** Le panneau demande s'il doit montrer « Offrir Plus ». */
create or replace function my_plus_admin()
returns boolean language sql stable security definer set search_path = public as $$
    select plus_is_admin()
$$;

/** Personnes à qui Plus a été offert (cadeaux en cours ou passés), les plus récents d'abord. */
create or replace function admin_plus_list()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
    if not plus_is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
    return jsonb_build_object(
        'enforced', plus_enforced(),
        'items', coalesce((
            select jsonb_agg(jsonb_build_object(
                       'email', u.email,
                       'until_ms', floor(extract(epoch from e.base_until) * 1000)::bigint,
                       'forever', e.base_until >= plus_forever(),
                       'updated_ms', floor(extract(epoch from e.updated_at) * 1000)::bigint)
                   order by e.updated_at desc)
              from plus_entitlements e join auth.users u on u.id = e.user_id
             where e.base_source = 'admin'), '[]'::jsonb));
end $$;

/**
 * Offre Plus à un compte HearMe existant (par son e-mail).
 * p_months : 1, 3, 6, 12, ou 0 pour « à vie ». Un nouveau cadeau remplace l'ancien
 * (on peut donc aussi raccourcir), mais ne réduit jamais des mois fondateur.
 */
create or replace function admin_plus_grant(p_email text, p_months int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid; v_until timestamptz; e plus_entitlements;
begin
    if not plus_is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
    if p_months is null or p_months not in (0, 1, 3, 6, 12) then
        return jsonb_build_object('ok', false, 'error', 'bad_months');
    end if;
    select id into v_user from auth.users
     where lower(email) = lower(trim(coalesce(p_email, ''))) and deleted_at is null
     limit 1;
    if v_user is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;

    v_until := case when p_months = 0 then plus_forever()
                    else now() + make_interval(months => p_months) end;

    select * into e from plus_entitlements where user_id = v_user for update;
    if found and e.base_source = 'founder' and e.base_until >= v_until then
        return jsonb_build_object('ok', false, 'error', 'founder_longer',
            'until_ms', floor(extract(epoch from e.base_until) * 1000)::bigint);
    end if;

    insert into plus_entitlements(user_id, until, source, base_until, base_source, updated_at)
    values (v_user, v_until, 'admin', v_until, 'admin', now())
    on conflict (user_id) do update set
        base_until  = v_until,
        base_source = 'admin',
        until       = greatest(v_until, coalesce(plus_entitlements.play_until, '-infinity')),
        source      = case when coalesce(plus_entitlements.play_until, '-infinity') > v_until
                           then 'play' else 'admin' end,
        updated_at  = now();
    return jsonb_build_object('ok', true,
        'until_ms', floor(extract(epoch from v_until) * 1000)::bigint,
        'forever', p_months = 0);
end $$;

/**
 * Retire un cadeau. Un abonnement Google Play reste ; un compte fondateur retrouve
 * ses 12 mois de lancement s'ils ne sont pas finis.
 */
create or replace function admin_plus_revoke(p_email text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid; e plus_entitlements; v_launch timestamptz; v_founder timestamptz;
begin
    if not plus_is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
    select id into v_user from auth.users where lower(email) = lower(trim(coalesce(p_email, ''))) limit 1;
    select * into e from plus_entitlements where user_id = v_user for update;
    if not found or e.base_source is distinct from 'admin' then
        return jsonb_build_object('ok', false, 'error', 'not_found');
    end if;

    select launched_at into v_launch from plus_config;
    if v_launch is not null
       and (select created_at from auth.users where id = v_user) < v_launch
       and v_launch + interval '12 months' > now() then
        v_founder := v_launch + interval '12 months';
    end if;

    if v_founder is null and e.play_until is null then
        delete from plus_entitlements where user_id = v_user;
    else
        update plus_entitlements set
            base_until  = v_founder,
            base_source = case when v_founder is null then null else 'founder' end,
            until       = greatest(coalesce(v_founder, '-infinity'), coalesce(play_until, '-infinity')),
            source      = case when coalesce(play_until, '-infinity') > coalesce(v_founder, '-infinity')
                               then 'play' else 'founder' end,
            updated_at  = now()
         where user_id = v_user;
    end if;
    return jsonb_build_object('ok', true);
end $$;

revoke execute on function plus_is_admin(), my_plus_admin(), admin_plus_list(),
    admin_plus_grant(text, int), admin_plus_revoke(text), plus_forever() from public, anon;
grant execute on function my_plus_admin(), admin_plus_list(), admin_plus_grant(text, int),
    admin_plus_revoke(text) to authenticated;

-- Lancement : 12 mois fondateur, sans jamais raccourcir un cadeau plus long.
create or replace function plus_launch()
returns int language plpgsql security definer set search_path = public as $$
declare n int; v_f timestamptz := now() + interval '12 months';
begin
    if plus_enforced() then raise exception 'Plus est déjà lancé'; end if;
    insert into plus_entitlements(user_id, until, source, base_until, base_source)
    select u.id, v_f, 'founder', v_f, 'founder' from auth.users u
    on conflict (user_id) do update set
        base_until  = greatest(coalesce(plus_entitlements.base_until, '-infinity'), v_f),
        base_source = case when coalesce(plus_entitlements.base_until, '-infinity') > v_f
                           then plus_entitlements.base_source else 'founder' end,
        until       = greatest(plus_entitlements.until, v_f),
        source      = case when plus_entitlements.until > v_f
                           then plus_entitlements.source else 'founder' end,
        updated_at  = now();
    get diagnostics n = row_count;
    update plus_config set enforced = true, launched_at = now();
    return n;
end $$;
revoke execute on function plus_launch() from public, anon, authenticated;
