-- Recommend a place v2 (App Design 2 2010:2451): Type, Details, Category sheet, Thanks.
-- The form now asks what it is (a business or a solo pro), one "Where" field
-- (area, often with the city: "F-6 Markaz, Islamabad") and "Phone or Instagram".
--   provider_type   'shop' for "A business", 'solo_pro' for "A solo pro" (reuses public.provider_type).
--   area            the "Where" text as typed.
--   contact_handle  an Instagram handle when the contact isn't a phone number.
--   city            now optional: filled when the app recognises a city in "Where".

alter table public.place_recommendations
  add column provider_type public.provider_type,
  add column area text check (char_length(area) <= 200),
  add column contact_handle text check (char_length(contact_handle) between 2 and 60),
  alter column city drop not null;

-- v2 recommendations always say what they are; tour companies are recommended as businesses.
alter table public.place_recommendations
  add constraint place_recommendations_provider_type_check
  check (provider_type is null or provider_type in ('shop', 'solo_pro'));

-- Every row needs somewhere to look: a city (v1 rows) or an area (v2 rows).
alter table public.place_recommendations
  add constraint place_recommendations_where_check
  check (num_nonnulls(nullif(trim(city), ''), nullif(trim(area), '')) >= 1);

comment on column public.place_recommendations.provider_type is 'Recommend a place: "A business" (shop) or "A solo pro" (solo_pro).';
comment on column public.place_recommendations.area is 'Recommend a place: the "Where" field as typed, e.g. "F-6 Markaz, Islamabad".';
comment on column public.place_recommendations.contact_handle is 'Recommend a place: Instagram handle from "Phone or Instagram" (phone numbers go to contact_phone).';
