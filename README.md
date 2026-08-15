# Aluminium Maestro

# Build Prompt — Menuiserie Alu/PVC SaaS

Paste this whole document into your AI coding tool (Claude Code, Cursor, etc.) as the build brief.

---

## 0. Role

You are building a **production-grade B2B SaaS** for an aluminum/uPVC window-door manufacturer in Algeria (owner: Fethi). This is not a prototype — it replaces a workflow currently split between Klaes (CAD/CAM, wrong market fit) and paper. Treat it like software that will be sold/demoed to other menuiserie shops later, not a one-off internal tool.

Scope: **devis → bon de commande → facturation**, with a companion **PWA** for field workers. No CAD/cutting-list optimization in this phase.

---

## 1. Tech Stack (locked — match existing project conventions, don't improvise a new one)

- **Monorepo**: pnpm workspaces (`apps/api`, `apps/web`, `apps/pwa` or `apps/web` serving both office + PWA via role-based routing — your call, but keep one deploy pipeline)
- **Backend**: Express + TypeScript
- **Frontend**: React + Vite + TypeScript
- **DB**: PostgreSQL + Drizzle ORM
- **Auth**: JWT (short-lived access + refresh), password hashing with argon2 or bcrypt
- **Validation**: zod on every API input, shared types between client/server where possible
- **PDF generation**: server-side (e.g. `@react-pdf/renderer` or Puppeteer) — devis/bon de commande/facture must be print-ready legal documents, not screenshots of a webpage
- **Deploy target**: Neon (Postgres) + Railway/Vercel pattern

---

## 2. Design System — Orange Primary, and Actively Avoid the "AI-Generated" Look

### 2.1 Palette
Do **not** use Tailwind's default `orange-500` (#F97316) as-is — it's the first thing every AI tool reaches for and reads as generic. Use a slightly desaturated, burnt-industrial orange instead:

- `--color-primary: #D9611B` (burnt orange — industrial, not candy)
- `--color-primary-dark: #A8480F`
- `--color-primary-light: #F2A45E`
- `--color-primary-tint: #FDF1E6` (backgrounds, badges)
- Neutrals: a warm charcoal scale, not pure gray — `#1C1917` → `#78716C` → `#E7E5E4` (Tailwind `stone` scale is a fine base, don't use `slate`/`zinc`, they're the AI-default choice)
- Semantic: success `#2F7D4F`, warning `#B8860B`, error `#B3261E` — muted, not saturated

### 2.2 Typography
Don't default to Inter + Geist (the two fonts every AI-generated app ships with). Use one distinct pairing, e.g. **Plus Jakarta Sans** (headings, 600/700) + **IBM Plex Sans** (body). Both self-hostable, both free.

### 2.3 Anti-patterns to explicitly avoid
This app has to read as built by people who make windows for a living, not as an AI demo. Concretely:
- No purple/violet gradient hero sections, no glassmorphism cards, no "✨" or emoji in UI copy
- No generic dashboard filler ("Welcome back!", "Let's get started 🚀") — use direct, task-oriented French/Algerian business language matching the domain (devis, bon de commande, stock, facture)
- No decorative icon soup — icons only where they aid scanning (status, alerts), never as pure decoration next to every label
- No placeholder Lorem ipsum anywhere, even in dev — seed with realistic Algerian sample data (real wilaya names, plausible profil codes, DZD amounts)
- **No silent mock-data fallbacks.** If an API call fails or data is missing, show a real error/empty state — never quietly render fake numbers to make a screen "look done." This bit you already on the pharmacy app; don't repeat it here.
- Data-dense tables (stock, devis lines) over card grids — this is an operations tool, not a marketing site

---

## 3. Database Schema (Drizzle ORM + PostgreSQL, with constraints)

```ts
import {
  pgTable, pgEnum, uuid, varchar, text, integer, numeric,
  boolean, timestamp, jsonb, check, uniqueIndex, index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ===================== ENUMS =====================
export const userRoleEnum        = pgEnum("user_role", ["owner", "office", "worker"]);
export const paymentModeEnum     = pgEnum("payment_mode", ["espece", "cheque"]);
export const devisStatusEnum     = pgEnum("devis_status", ["brouillon", "envoye", "signe", "expire", "converti"]);
export const commandeStatusEnum  = pgEnum("commande_status", ["en_attente", "en_production", "termine", "livre"]);
export const vitrageEnum         = pgEnum("vitrage_type", ["simple", "double"]);
export const traverseEnum        = pgEnum("traverse_type", ["avec_couvre_joint", "sans_couvre_joint"]);
export const positionFixeEnum    = pgEnum("position_fixe", ["haut", "bas", "gauche", "droit"]);
export const uniteMesureEnum     = pgEnum("unite_mesure", ["m_lineaire", "m_carre"]);
export const typeOuvrageEnum     = pgEnum("type_ouvrage", ["fenetre", "porte", "baie_coulissante"]);

// ===================== USERS =====================
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  nom: varchar("nom", { length: 120 }).notNull(),
  email: varchar("email", { length: 160 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").notNull().default("worker"),
  actif: boolean("actif").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  emailUnique: uniqueIndex("users_email_uidx").on(t.email),
}));

// ===================== CLIENTS =====================
export const clients = pgTable("clients", {
  id: uuid("id").defaultRandom().primaryKey(),
  codeClient: varchar("code_client", { length: 20 }).notNull(),   // auto: CL-000123, via DB sequence
  nom: varchar("nom", { length: 160 }).notNull(),
  adresse: text("adresse"),
  gpsLat: numeric("gps_lat", { precision: 9, scale: 6 }),
  gpsLng: numeric("gps_lng", { precision: 9, scale: 6 }),
  telephone: varchar("telephone", { length: 20 }),
  modePaiementDefaut: paymentModeEnum("mode_paiement_defaut"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
}, (t) => ({
  codeUnique: uniqueIndex("clients_code_uidx").on(t.codeClient),
}));

// ===================== CATALOGUE (owner/office editable, no redeploy) =====================
export const catalogueProduits = pgTable("catalogue_produits", {
  id: uuid("id").defaultRandom().primaryKey(),
  reference: varchar("reference", { length: 40 }).notNull(),      // e.g. "PROF-20-DBLV-AVJ"
  profilCode: varchar("profil_code", { length: 10 }).notNull(),   // "15" | "18" | "20" | "30" | "43"
  typeOuvrage: typeOuvrageEnum("type_ouvrage").notNull(),
  vitrage: vitrageEnum("vitrage"),
  traverse: traverseEnum("traverse"),
  prixBaseUnitaire: numeric("prix_base_unitaire", { precision: 12, scale: 2 }).notNull(),
  uniteMesure: uniteMesureEnum("unite_mesure").notNull(),
  actif: boolean("actif").notNull().default(true),
}, (t) => ({
  refUnique: uniqueIndex("catalogue_ref_uidx").on(t.reference),
  prixPositive: check("catalogue_prix_positive", sql`${t.prixBaseUnitaire} >= 0`),
}));

// ===================== MATIERE PREMIERE / STOCK =====================
export const matierePremiere = pgTable("matiere_premiere", {
  id: uuid("id").defaultRandom().primaryKey(),
  nom: varchar("nom", { length: 160 }).notNull(),
  unite: varchar("unite", { length: 20 }).notNull(),               // ml, kg, unite...
  quantiteStock: numeric("quantite_stock", { precision: 12, scale: 3 }).notNull().default("0"),
  prixUnitaire: numeric("prix_unitaire", { precision: 12, scale: 2 }).notNull(),
  seuilAlerte: numeric("seuil_alerte", { precision: 12, scale: 3 }).notNull().default("0"),
}, (t) => ({
  stockNonNegative: check("stock_non_negative", sql`${t.quantiteStock} >= 0`),
  prixNonNegative: check("mp_prix_non_negative", sql`${t.prixUnitaire} >= 0`),
}));

export const mouvementsStock = pgTable("mouvements_stock", {
  id: uuid("id").defaultRandom().primaryKey(),
  matierePremiereId: uuid("matiere_premiere_id").notNull()
    .references(() => matierePremiere.id, { onDelete: "restrict" }),
  quantite: numeric("quantite", { precision: 12, scale: 3 }).notNull(),  // negative = consommation
  motif: varchar("motif", { length: 40 }).notNull(),                    // 'production' | 'reappro' | 'correction'
  bonCommandeId: uuid("bon_commande_id"),                                // set below via FK after table exists
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
});

// ===================== DEVIS =====================
export const devis = pgTable("devis", {
  id: uuid("id").defaultRandom().primaryKey(),
  numero: varchar("numero", { length: 20 }).notNull(),               // DEV-2026-000123
  clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "restrict" }),
  statut: devisStatusEnum("statut").notNull().default("brouillon"),
  dateValidite: timestamp("date_validite"),
  signatureUrl: text("signature_url"),
  signeAt: timestamp("signe_at"),
  totalHt: numeric("total_ht", { precision: 12, scale: 2 }).notNull().default("0"),
  fauxFraisPct: numeric("faux_frais_pct", { precision: 5, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
}, (t) => ({
  numeroUnique: uniqueIndex("devis_numero_uidx").on(t.numero),
  clientIdx: index("devis_client_idx").on(t.clientId),
  totalNonNegative: check("devis_total_non_negative", sql`${t.totalHt} >= 0`),
  fauxFraisRange: check("faux_frais_range", sql`${t.fauxFraisPct} >= 0 AND ${t.fauxFraisPct} <= 100`),
}));

export const devisLignes = pgTable("devis_lignes", {
  id: uuid("id").defaultRandom().primaryKey(),
  devisId: uuid("devis_id").notNull().references(() => devis.id, { onDelete: "cascade" }),
  catalogueProduitId: uuid("catalogue_produit_id").notNull()
    .references(() => catalogueProduits.id, { onDelete: "restrict" }),
  largeurMm: integer("largeur_mm").notNull(),
  hauteurMm: integer("hauteur_mm").notNull(),
  quantite: integer("quantite").notNull().default(1),
  // porte-specific — nullable for fenetres
  interieurExterieur: varchar("interieur_exterieur", { length: 10 }),
  positionFixe: positionFixeEnum("position_fixe"),
  photos: jsonb("photos").$type<string[]>().notNull().default([]),
  remarque: text("remarque"),
  prixCalcule: numeric("prix_calcule", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  devisIdx: index("devis_lignes_devis_idx").on(t.devisId),
  dimsPositive: check("dims_positive", sql`${t.largeurMm} > 0 AND ${t.hauteurMm} > 0`),
  qtyPositive: check("qty_positive", sql`${t.quantite} > 0`),
  prixNonNegative: check("ligne_prix_non_negative", sql`${t.prixCalcule} >= 0`),
}));

// ===================== BON DE COMMANDE =====================
// One-to-one with devis, and only from a 'signe' devis — enforce the status
// check in the service layer (transition guard), not just the DB.
export const bonsCommande = pgTable("bons_commande", {
  id: uuid("id").defaultRandom().primaryKey(),
  numero: varchar("numero", { length: 20 }).notNull(),
  devisId: uuid("devis_id").notNull().references(() => devis.id, { onDelete: "restrict" }),
  statut: commandeStatusEnum("statut").notNull().default("en_attente"),
  // Locked snapshot of pricing at conversion time — never recompute from live catalogue after this.
  totalHtLocked: numeric("total_ht_locked", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  numeroUnique: uniqueIndex("bc_numero_uidx").on(t.numero),
  devisUnique: uniqueIndex("bc_devis_uidx").on(t.devisId),   // enforces one-to-one
}));

// ===================== FACTURATION =====================
export const factures = pgTable("factures", {
  id: uuid("id").defaultRandom().primaryKey(),
  numero: varchar("numero", { length: 20 }).notNull(),
  bonCommandeId: uuid("bon_commande_id").notNull()
    .references(() => bonsCommande.id, { onDelete: "restrict" }),
  montantTotal: numeric("montant_total", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  numeroUnique: uniqueIndex("facture_numero_uidx").on(t.numero),
  montantNonNegative: check("facture_montant_non_negative", sql`${t.montantTotal} >= 0`),
}));

export const paiements = pgTable("paiements", {
  id: uuid("id").defaultRandom().primaryKey(),
  factureId: uuid("facture_id").notNull().references(() => factures.id, { onDelete: "cascade" }),
  montant: numeric("montant", { precision: 12, scale: 2 }).notNull(),
  mode: paymentModeEnum("mode").notNull(),
  datePaiement: timestamp("date_paiement").notNull().defaultNow(),
}, (t) => ({
  montantPositive: check("paiement_montant_positive", sql`${t.montant} > 0`),
}));

// ===================== RELEVES DE MESURE (from PWA) =====================
export const relevesMesure = pgTable("releves_mesure", {
  id: uuid("id").defaultRandom().primaryKey(),
  bonCommandeId: uuid("bon_commande_id").references(() => bonsCommande.id, { onDelete: "cascade" }),
  workerId: uuid("worker_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  payload: jsonb("payload").notNull(),        // structured config + dims, matches devisLignes shape
  photos: jsonb("photos").$type<string[]>().notNull().default([]),
  capturedOffline: boolean("captured_offline").notNull().default(false),
  syncedAt: timestamp("synced_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
```

**Constraint principles to keep everywhere you extend this schema:**
- Money → always `numeric`, never `float`/`double`
- Every FK: decide `restrict` (financial/history data — clients, catalogue, bons de commande) vs `cascade` (true child rows — devis lines, payments) vs `set null` (soft references like `created_by`) — don't default to cascade everywhere
- Every quantity/dimension/price column gets a `CHECK >= 0` or `> 0` as appropriate
- Sequential numero fields (`DEV-2026-000123`, `BC-...`, `FAC-...`) generated server-side inside the same transaction that creates the row, not client-side

---

## 4. Core Business Logic

1. **Pricing** (per devis line): `prix = (consommation_matiere × prix_unitaire) + main_d'oeuvre + consommables + (sous_total × faux_frais_pct / 100)`. Compute server-side only — never trust a client-submitted price.
2. **Devis → Bon de commande**: allowed only when `devis.statut = 'signe'`. On conversion: copy the devis total into `bonsCommande.totalHtLocked`, set `devis.statut = 'converti'`. After this point the bon de commande's price is immutable even if the catalogue changes later.
3. **Stock decrement**: happens when a bon de commande moves to `en_production`, inside a DB transaction — insert the `mouvements_stock` rows and decrement `matierePremiere.quantiteStock` atomically. If it would go negative, block and surface a real error (don't silently allow negative stock).
4. **Role visibility (enforce server-side, in every relevant endpoint, not just hidden in the UI)**:
   - `worker`: no access to `catalogueProduits.prixBaseUnitaire`, `devis.totalHt`, `factures`, `paiements`, `matierePremiere.prixUnitaire`. Their job list and mesure endpoints must strip these fields even if the underlying row is joined.
   - `office`: full access except pricing-config (margins/faux-frais defaults) — owner only.
   - `owner`: full access.
5. **Facture / paiements**: `solde = montantTotal - SUM(paiements.montant)`; support partial payments; a facture is "soldée" when `solde <= 0`.

---

## 5. New Feature — First-Time Client Onboarding Prompt

When a client is created **and it's the first client ever created by this account/office** (or, simpler and more robust: the first time *this specific client record* is created — i.e. right after the create-client API call succeeds, not on every later visit to that client), show an inline confirmation:

> **Client ajouté.** Créer un devis maintenant ?
> `[ Créer un devis ]`  `[ Passer ]`

Implementation notes:
- Trigger this **only** immediately after a successful client-creation action (client-side, right after the POST succeeds) — never re-show it when the client is later opened, edited, or viewed.
- No new DB column needed: this is a one-shot UI prompt tied to the creation event, not a persistent state. Don't build a `first_time_prompted` flag — it adds a migration for something that's purely a post-create UI branch.
- "Créer un devis" routes straight into the devis builder pre-filled with that client. "Passer" just returns to the client list/detail — no dialog, no guilt copy, no "are you sure."

---

## 6. Mobile — PWA (not a native app)

Build the worker-facing surface as an installable Progressive Web App sharing the same React codebase (role-gated routes), not a separate native project.

Required for it to actually work in the field (intermittent connectivity on job sites):
- `manifest.json` with orange-branded icons (192/512px, maskable), "Ajouter à l'écran d'accueil" prompt
- Service worker: cache-first for the shell + assigned job list already fetched; network calls for anything live
- **Offline capture**: `mesure` form writes to IndexedDB immediately on submit, tagged `capturedOffline: true`; photos stored as blobs locally until upload succeeds
- **Background sync**: when connectivity returns, queued `releves_mesure` push to `/api/releves-mesure`, then `syncedAt` is stamped server-side on success — surface sync status per item (pending / synced / failed) in the UI, don't hide failures
- Camera access via `<input type="file" accept="image/*" capture="environment">` or `getUserMedia` — must work with the device locked-down/low-signal, so keep it dependency-light
- **Hard rule**: the PWA bundle itself must never receive pricing/margin/client-financial fields from the API for worker-role sessions — this is a server-side response-shaping rule (see §4.4), not just a UI omission, since anyone can inspect network traffic on their own device.

---

## 7. Definition of "market-ready" for this MVP

- Devis / bon de commande / facture render as real printable PDFs with company header fields (raison sociale, adresse, NIF, RC, ART, NIS if Fethi has them) — not a styled webpage screenshotted
- All money/date formatting is Algeria-local (DZD, DD/MM/YYYY)
- Auth endpoints rate-limited; passwords hashed, never logged
- Every list endpoint (clients, devis, stock) is paginated and indexed — this will run on real data volume, not 20 seed rows
- Empty states and error states are real UI, not blank screens
- Seed script uses plausible Algerian sample data for demos, clearly separated from production seeding

---

*End of build prompt.*

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5169b3fa-6336-4319-9574-7ed2f698d3dd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
