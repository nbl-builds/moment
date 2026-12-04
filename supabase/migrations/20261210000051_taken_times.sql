-- Phase 12 polish: Pick a time (1994:3675) greys out taken times.
-- get_taken_times returns the start times on a day that fall inside the
-- business's opening hours and the staff's shifts (the same grid as
-- get_available_times) but where nobody is free. Only times: no staff or
-- booking details.

create function public.get_taken_times(
  p_listing_id uuid,
  p_date date,
  p_option_id uuid default null
)
returns table (starts_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with l as (
    select l.id, l.business_id, b.timezone, l.slot_interval_minutes, l.booking_cutoff_minutes,
           coalesce(o.duration_minutes, l.duration_minutes) as duration,
           exists (select 1 from public.business_hours h where h.business_id = l.business_id) as has_hours
    from public.listings l
    join public.businesses b on b.id = l.business_id
    left join public.listing_options o on o.id = p_option_id and o.listing_id = l.id and o.is_active
    where l.id = p_listing_id
      and l.booking_mode = 'appointment'
      and (private.is_listing_public(l.id) or private.is_business_member(l.business_id))
  ),
  grid as (
    select distinct t as starts_at, t + make_interval(mins => l.duration) as ends_at, l.business_id, l.has_hours, l.timezone, l.booking_cutoff_minutes
    from l
    join public.listing_staff ls on ls.listing_id = l.id
    join public.staff_members s on s.id = ls.staff_id and s.is_active and s.is_bookable
    join public.staff_schedules sch on sch.staff_id = s.id
      and sch.weekday = extract(isodow from p_date)::smallint
      and (sch.valid_from is null or sch.valid_from <= p_date)
      and (sch.valid_until is null or sch.valid_until >= p_date)
    cross join lateral generate_series(
      (p_date + sch.start_time) at time zone l.timezone,
      ((p_date + sch.end_time) at time zone l.timezone) - make_interval(mins => l.duration),
      make_interval(mins => l.slot_interval_minutes)
    ) as t
  )
  select g.starts_at
  from grid g
  where g.starts_at > now() + make_interval(mins => g.booking_cutoff_minutes)
    and (
      not g.has_hours
      or exists (
        select 1 from public.business_hours h
        where h.business_id = g.business_id
          and h.weekday = extract(dow from p_date)::smallint
          and (g.starts_at at time zone g.timezone)::time >= h.opens_at
          and (case when h.closes_at <= h.opens_at then true
                    else (g.ends_at at time zone g.timezone)::time <= h.closes_at
                         and (g.ends_at at time zone g.timezone)::date = p_date end)
      )
    )
    and not exists (
      select 1 from public.get_available_times(p_listing_id, p_date, null, p_option_id) a
      where a.starts_at = g.starts_at
    )
  order by g.starts_at;
$$;

comment on function public.get_taken_times(uuid, date, uuid) is
  'Pick a time: start times inside opening hours and shifts where no staff member is free (shown dashed). Times only.';

revoke execute on function public.get_taken_times(uuid, date, uuid) from public;
grant execute on function public.get_taken_times(uuid, date, uuid) to anon, authenticated, service_role;
