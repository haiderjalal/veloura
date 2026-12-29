-- Run once in the Supabase SQL editor, AFTER schema.sql.
-- Adds service categories, booking lifecycle actions, and closes several access-control gaps.
create extension if not exists pgcrypto;

-- Service categories -------------------------------------------------------
alter table public.wellness_services
  add column if not exists category text not null default 'wellness'
  check (category in ('massage','medical_spa','skin','thermal','wellness'));
create index if not exists wellness_services_studio_idx on public.wellness_services(studio_id);
create index if not exists bookings_customer_idx on public.bookings(customer_id);
create index if not exists bookings_studio_idx on public.bookings(studio_id);

-- A cancelled or declined booking must not block its time slot forever ------
alter table public.bookings drop constraint if exists bookings_slot_id_key;
create unique index if not exists bookings_one_active_per_slot
  on public.bookings(slot_id) where status not in ('cancelled','rejected');

-- Only an administrator may verify a studio ---------------------------------
-- (auth.uid() is null when the project owner runs SQL directly.)
create or replace function public.protect_studio_verification() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then new.verified := false;
    else new.verified := old.verified; new.owner_id := old.owner_id;
    end if;
  end if;
  if tg_op = 'UPDATE' and new.verified is distinct from old.verified then
    insert into audit_logs(actor_id,action,entity,entity_id)
    values(auth.uid(), case when new.verified then 'studio_verified' else 'studio_unverified' end, 'studio', new.id::text);
  end if;
  return new;
end $$;
drop trigger if exists studio_verification_guard on public.studios;
create trigger studio_verification_guard before insert or update on public.studios
  for each row execute procedure public.protect_studio_verification();

-- Staff may only be linked to services of their own studio ------------------
create or replace function public.check_staff_service_studio() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from staff_profiles sp join wellness_services ws on ws.studio_id = sp.studio_id
                where sp.id = new.staff_id and ws.id = new.service_id) then
    raise exception 'Staff member and service must belong to the same studio';
  end if;
  return new;
end $$;
drop trigger if exists staff_service_studio_guard on public.staff_services;
create trigger staff_service_studio_guard before insert or update on public.staff_services
  for each row execute procedure public.check_staff_service_studio();

-- No overlapping slots for the same staff member ----------------------------
create or replace function public.check_slot_overlap() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if exists(select 1 from availability_slots s where s.staff_id = new.staff_id and s.id <> new.id
            and s.starts_at < new.ends_at and s.ends_at > new.starts_at) then
    raise exception 'This time overlaps another slot for the same staff member';
  end if;
  return new;
end $$;
drop trigger if exists slot_overlap_guard on public.availability_slots;
create trigger slot_overlap_guard before insert or update of staff_id, starts_at, ends_at on public.availability_slots
  for each row execute procedure public.check_slot_overlap();

-- Customers can see the time of a slot they booked --------------------------
drop policy if exists slots_booked_by_me on public.availability_slots;
create policy slots_booked_by_me on public.availability_slots for select
  using (exists(select 1 from public.bookings b where b.slot_id = availability_slots.id and b.customer_id = auth.uid()));

-- Bookings and payments are written only through the functions below --------
drop policy if exists bookings_customer_insert on public.bookings;
drop policy if exists payment_customer_insert on public.payment_submissions;

create or replace function public.request_wellness_booking(p_service_id uuid, p_slot_id uuid, p_customer_note text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_service public.wellness_services; v_slot public.availability_slots; v_booking uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select ws.* into v_service from wellness_services ws join studios s on s.id = ws.studio_id
    where ws.id = p_service_id and ws.active and s.verified;
  if not found then raise exception 'Service unavailable'; end if;
  select * into v_slot from availability_slots where id = p_slot_id and is_available and starts_at > now() for update;
  if not found then raise exception 'Appointment slot is no longer available'; end if;
  if not exists(select 1 from staff_services ss join staff_profiles sp on sp.id = ss.staff_id
                where ss.staff_id = v_slot.staff_id and ss.service_id = p_service_id
                  and sp.active and sp.studio_id = v_service.studio_id) then
    raise exception 'This professional does not provide the selected service';
  end if;
  if v_slot.ends_at - v_slot.starts_at < make_interval(mins => v_service.duration_minutes) then
    raise exception 'This time is too short for the selected service';
  end if;
  update availability_slots set is_available = false where id = p_slot_id;
  insert into bookings(customer_id,studio_id,staff_id,service_id,slot_id,total_pkr,customer_note)
    values(auth.uid(), v_service.studio_id, v_slot.staff_id, p_service_id, p_slot_id, v_service.price_pkr, left(p_customer_note,500))
    returning id into v_booking;
  return v_booking;
end $$;

-- Cancel (customer), accept / decline / complete (studio owner) -------------
create or replace function public.set_booking_status(p_booking_id uuid, p_status public.booking_status)
returns void language plpgsql security definer set search_path=public as $$
declare v public.bookings; v_is_owner boolean; v_allowed boolean := false;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select * into v from bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found'; end if;
  v_is_owner := public.is_studio_owner(v.studio_id);

  if v.customer_id = auth.uid() and p_status = 'cancelled' then
    v_allowed := v.status in ('requested','awaiting_payment');
  end if;
  if v_is_owner then
    v_allowed := v_allowed
      or (p_status = 'awaiting_payment' and v.status = 'requested')
      or (p_status = 'rejected' and v.status in ('requested','awaiting_payment'))
      or (p_status = 'completed' and v.status = 'confirmed'
          and exists(select 1 from availability_slots s where s.id = v.slot_id and s.starts_at <= now()));
  end if;
  if not v_allowed then raise exception 'This change is not allowed for this booking'; end if;

  update bookings set status = p_status where id = p_booking_id;
  if p_status in ('cancelled','rejected') then
    update availability_slots set is_available = true where id = v.slot_id and starts_at > now();
  end if;
  insert into audit_logs(actor_id,action,entity,entity_id) values(auth.uid(), 'booking_' || p_status::text, 'booking', p_booking_id::text);
end $$;

-- Submit, or resubmit after a rejection, a payment proof --------------------
create or replace function public.submit_payment_proof(p_booking_id uuid, p_method text, p_reference text, p_path text)
returns void language plpgsql security definer set search_path=public as $$
declare v public.bookings;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select * into v from bookings where id = p_booking_id and customer_id = auth.uid() for update;
  if not found then raise exception 'Booking not found'; end if;
  if v.status not in ('requested','awaiting_payment') then raise exception 'This booking is not awaiting payment'; end if;
  if p_path is null or p_path not like auth.uid()::text || '/' || p_booking_id::text || '/%' then
    raise exception 'Invalid proof file';
  end if;
  insert into payment_submissions(booking_id,method,reference,proof_storage_path)
    values(p_booking_id, p_method, nullif(left(p_reference,100),''), p_path)
  on conflict (booking_id) do update
    set method = excluded.method, reference = excluded.reference, proof_storage_path = excluded.proof_storage_path,
        status = 'pending', reviewed_by = null, reviewed_at = null, created_at = now();
  update bookings set status = 'payment_review' where id = p_booking_id;
end $$;

create or replace function public.review_booking_payment(p_booking_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  perform 1 from bookings where id = p_booking_id and status = 'payment_review' for update;
  if not found then raise exception 'Booking is not awaiting payment review'; end if;
  update payment_submissions set status = case when p_approve then 'approved' else 'rejected' end,
    reviewed_by = auth.uid(), reviewed_at = now() where booking_id = p_booking_id;
  if not found then raise exception 'Payment submission not found'; end if;
  update bookings set status = case when p_approve then 'confirmed'::booking_status else 'awaiting_payment'::booking_status end
    where id = p_booking_id;
  insert into audit_logs(actor_id,action,entity,entity_id)
    values(auth.uid(), case when p_approve then 'payment_approved' else 'payment_rejected' end, 'booking', p_booking_id::text);
end $$;

-- A studio owner sees customer display names for their own bookings only ----
create or replace function public.studio_bookings(p_studio uuid)
returns table(id uuid, status public.booking_status, total_pkr int, customer_name text, customer_note text,
              service_name text, staff_name text, starts_at timestamptz)
language sql stable security definer set search_path=public as $$
  select b.id, b.status, b.total_pkr, p.display_name, b.customer_note, ws.name, sp.display_name, s.starts_at
  from bookings b
  join profiles p on p.id = b.customer_id
  join wellness_services ws on ws.id = b.service_id
  join staff_profiles sp on sp.id = b.staff_id
  join availability_slots s on s.id = b.slot_id
  where b.studio_id = p_studio and public.is_studio_owner(p_studio)
  order by s.starts_at desc
  limit 100;
$$;

revoke all on function public.request_wellness_booking(uuid,uuid,text) from public, anon;
revoke all on function public.set_booking_status(uuid,public.booking_status) from public, anon;
revoke all on function public.submit_payment_proof(uuid,text,text,text) from public, anon;
revoke all on function public.review_booking_payment(uuid,boolean) from public, anon;
revoke all on function public.studio_bookings(uuid) from public, anon;
grant execute on function public.request_wellness_booking(uuid,uuid,text) to authenticated;
grant execute on function public.set_booking_status(uuid,public.booking_status) to authenticated;
grant execute on function public.submit_payment_proof(uuid,text,text,text) to authenticated;
grant execute on function public.review_booking_payment(uuid,boolean) to authenticated;
grant execute on function public.studio_bookings(uuid) to authenticated;
