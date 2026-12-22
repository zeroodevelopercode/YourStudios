# YourStudios Worker

## Alur data
HP (ID device + API key) -> Worker -> Durable Object -> Supabase

| Data | Lokasi |
|---|---|
| ID device, API key, sesi kelola, project lokal | localStorage HP |
| Hash key, hash sesi, status aktif | Durable Object `_connector_registry` |
| Daftar project, project aktif | Durable Object per connector |
| Scene per project | Supabase, fungsi RPC `ys_access` |

## Konfigurasi
- Binding Durable Object `SCENES` (lihat wrangler.toml).
- `ALLOWED_ORIGINS` (opsional): origin tambahan, dipisah koma.

## Deploy
`npx wrangler deploy`
