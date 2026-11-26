ALTER TABLE level_settings
  ADD COLUMN curve_type   TEXT  NOT NULL DEFAULT 'quadratic',
  ADD COLUMN curve_params JSONB NOT NULL DEFAULT '{"a": 5, "b": 50}';

UPDATE level_settings SET
  curve_type   = CASE WHEN curve_a = 0 THEN 'linear' ELSE 'quadratic' END,
  curve_params = CASE WHEN curve_a = 0
                   THEN jsonb_build_object('xp_per_level', curve_b)
                   ELSE jsonb_build_object('a', curve_a, 'b', curve_b) END;

ALTER TABLE level_settings DROP COLUMN curve_a, DROP COLUMN curve_b;
