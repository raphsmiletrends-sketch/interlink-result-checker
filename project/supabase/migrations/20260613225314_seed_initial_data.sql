
-- Seed Programmes
INSERT INTO programmes (name, code) VALUES
  ('National Diploma', 'ND'),
  ('Higher National Diploma', 'HND')
ON CONFLICT (code) DO NOTHING;

-- Seed Schools
INSERT INTO schools (name, code) VALUES
  ('School of Sciences, Engineering and Applied Sciences', 'SEAS'),
  ('School of Management Studies', 'SMS'),
  ('School of Communication', 'SOC'),
  ('School of Environmental Studies', 'SES')
ON CONFLICT (code) DO NOTHING;

-- Seed Default Session
INSERT INTO sessions (name, is_current) VALUES
  ('2024/2025', true),
  ('2023/2024', false)
ON CONFLICT (name) DO NOTHING;
