-- WattSpot: extensions
-- btree_gist lets the bookings exclusion constraint mix an equality check
-- (spot_id) with a range overlap check (tstzrange) in one GiST index.
create extension if not exists btree_gist;
