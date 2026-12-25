# Aluminium Maestro

Management app for an aluminium and PVC business: clients, product catalogue and company data.

**Status:** work in progress. The database schema is in place; the interface is under construction.

## Pages

- `/`

## Tech stack

- React
- TypeScript
- Vite
- Tailwind CSS
- TanStack Start
- TanStack Router
- TanStack Query
- Supabase
- Recharts
- Zod
- React Hook Form
- shadcn/ui (Radix UI)

## Data model

Supabase (Postgres) tables:

- `user_roles`
- `profiles`
- `societe`
- `clients`
- `catalogue_produits`
- `matiere_premiere`
- `mouvements_stock`
- `devis`
- `devis_lignes`
- `bons_commande`
- `factures`
- `paiements`
- `releves_mesure`

## Getting started

```bash
git clone https://github.com/ouadriaZakaria/aluminium-maestro.git
cd aluminium-maestro
npm install
cp .env.example .env   # then fill in the values
npm run dev
```

Environment variables:

- `SUPABASE_PROJECT_ID`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`
- `VITE_SUPABASE_PROJECT_ID`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_URL`

## Scripts

- `npm run dev`
- `npm run build`
- `npm run build:dev`
- `npm run preview`
- `npm run lint`
- `npm run format`

## License

Released under the [MIT License](LICENSE).
