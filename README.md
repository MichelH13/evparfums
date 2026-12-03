# EV PARFUMS BUSINESS (PWA mobile-first)
1. Supabase: rode `supabase/schema.sql` no SQL Editor; crie bucket público `perfumes` (Storage) com política de upload para usuários autenticados em `perfumes/<user_id>/*`.
2. `cp .env.example .env` e preencha URL e anon key.
3. `npm i && npm run dev` (testes) · `npm run build && npm run preview` (PWA instalável; exige HTTPS em produção).
