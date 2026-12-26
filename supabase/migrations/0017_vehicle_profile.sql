-- WattSpot: specific vehicle model (not just type/connector)
-- Lets us say "Fits your Nexon EV" instead of asking about connectors.
-- `default_vehicle_type`/`default_connector_type` stay in sync (derived from
-- the chosen model) so existing Explore filters keep working unchanged.

alter table public.profiles
  add column if not exists default_vehicle_model text;
