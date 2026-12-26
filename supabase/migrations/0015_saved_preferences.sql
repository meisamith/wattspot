-- WattSpot: saved search/booking preferences
-- Remembers a driver's last-used vehicle and connector type so Explore and
-- the booking widget can default to them instead of starting blank.

alter table public.profiles
  add column if not exists default_vehicle_type text
    check (default_vehicle_type is null or default_vehicle_type in ('2W', '4W')),
  add column if not exists default_connector_type text
    check (
      default_connector_type is null
      or default_connector_type in ('CCS2', 'Type 2', 'Bharat AC-001', '15A socket', 'CHAdeMO')
    );
