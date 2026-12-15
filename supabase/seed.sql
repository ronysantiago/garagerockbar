-- Seed inicial de la cartelera. La tasa inicial es 939,558 Bs/USD; el dueño puede actualizarla cada día.
-- Los precios de las entradas quedan en 0 porque deben ser definidos por Garage Rock Bar.
insert into public.events (slug, title, description, date, time, price_usd, capacity, bcv_rate, payment_methods, status)
values
('tributo-la-oreja-de-van-gogh', 'Tributo La Oreja de Van Gogh', 'Una noche para cantar los grandes éxitos de La Oreja de Van Gogh. Música en vivo en Garage Rock Bar.', '2026-12-17', '21:00', 0, 300, 0, '{}'::jsonb, 'published'),
('entre-gaigas-y-guaco', 'Entre Gaigas y Guaco', 'Una noche de ritmos, canciones y fiesta en vivo.', '2026-12-18', '21:00', 0, 300, 0, '{}'::jsonb, 'published'),
('tributo-linkin-park', 'Tributo Linkin Park', 'Una descarga de nu metal y rock alternativo en directo.', '2026-12-19', '21:00', 0, 300, 0, '{}'::jsonb, 'published'),
('tributo-metallica', 'Tributo Metallica', 'Una noche dedicada a los clásicos del metal.', '2026-12-22', '21:00', 0, 300, 0, '{}'::jsonb, 'published'),
('tributo-pastor-lopez', 'Tributo a Pastor López', 'Cierre de semana con los clásicos bailables de Pastor López.', '2026-12-26', '21:00', 0, 300, 0, '{}'::jsonb, 'published')
on conflict (slug) do nothing;

-- Ajustes iniciales: on conflict do nothing para no sobrescribir los cambios diarios que haga el dueño.
insert into public.settings (key, value) values
('global_bcv_rate', '939.558'::jsonb),
('default_payment_methods', '{"usdt":{"address":"allexxiss@gmail.com","network":"Binance Pay"},"bs":{"bank":"Banco de Venezuela o Mercantil","account_type":"Pago móvil","account_number":"","rif":"15175576","holder":"","phone":"04147443538"}}'::jsonb)
on conflict (key) do nothing;
