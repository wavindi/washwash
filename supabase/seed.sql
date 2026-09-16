insert into public.organizations (id, name, legal_name, tax_id, active) values
  ('10000000-0000-4000-8000-000000000001', 'AutoShine Tunisia', 'AutoShine Tunisia SARL', '1458920/A/P/000', true);

insert into public.stations (id, organization_id, name, address, latitude, longitude, active) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'AutoClean Pro Marsa', 'La Marsa, Tunis', 36.878180, 10.324660, true),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'AutoShine Detailing Lac', 'Les Berges du Lac 1', 36.835010, 10.236920, true);

insert into public.bays (station_id, name) values
  ('20000000-0000-4000-8000-000000000001', 'Baie 1'),
  ('20000000-0000-4000-8000-000000000001', 'Baie 2'),
  ('20000000-0000-4000-8000-000000000001', 'Baie 3'),
  ('20000000-0000-4000-8000-000000000002', 'Baie 1'),
  ('20000000-0000-4000-8000-000000000002', 'Baie 2'),
  ('20000000-0000-4000-8000-000000000002', 'Baie 3'),
  ('20000000-0000-4000-8000-000000000002', 'Baie 4');

insert into public.services (id, station_id, name, description, duration_minutes, price_millimes) values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Lavage Intégral Premium', 'Extérieur, habitacle, jantes et séchage microfibre.', 45, 35000),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'Lavage Express Extérieur', 'Prélavage, shampoing et rinçage sans traces.', 20, 15000),
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000002', 'Detailing Céramique', 'Décontamination et protection SiO₂.', 90, 70000);
