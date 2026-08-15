-- ===================== ENUMS =====================
create type public.user_role as enum ('owner', 'office', 'worker');
create type public.payment_mode as enum ('espece', 'cheque');
create type public.devis_status as enum ('brouillon', 'envoye', 'signe', 'expire', 'converti');
create type public.commande_status as enum ('en_attente', 'en_production', 'termine', 'livre');
create type public.vitrage_type as enum ('simple', 'double');
create type public.traverse_type as enum ('avec_couvre_joint', 'sans_couvre_joint');
create type public.position_fixe as enum ('haut', 'bas', 'gauche', 'droit');
create type public.unite_mesure as enum ('m_lineaire', 'm_carre');
create type public.type_ouvrage as enum ('fenetre', 'porte', 'baie_coulissante');

-- ===================== ROLES =====================
create table public.user_roles (
  user_id uuid primary key,
  role public.user_role not null default 'worker',
  actif boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.user_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role and actif = true
  )
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role in ('owner','office') and actif = true
  )
$$;

create policy "voir son role" on public.user_roles
  for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'owner'));
create policy "proprietaire gere les roles" on public.user_roles
  for all to authenticated
  using (public.has_role(auth.uid(), 'owner'))
  with check (public.has_role(auth.uid(), 'owner'));

-- ===================== PROFILS =====================
create table public.profiles (
  id uuid primary key,
  nom varchar(120) not null,
  email varchar(160) not null,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "voir profils" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_staff(auth.uid()));
create policy "creer son profil" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "modifier son profil" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ===================== SOCIETE =====================
create table public.societe (
  id boolean primary key default true check (id),
  raison_sociale varchar(200) not null default '',
  adresse text not null default '',
  telephone varchar(40) not null default '',
  email varchar(160) not null default '',
  nif varchar(40) not null default '',
  rc varchar(40) not null default '',
  art varchar(40) not null default '',
  nis varchar(40) not null default '',
  rib varchar(60) not null default '',
  updated_at timestamptz not null default now()
);
grant select on public.societe to authenticated;
grant insert, update on public.societe to authenticated;
grant all on public.societe to service_role;
alter table public.societe enable row level security;
create policy "societe lecture staff" on public.societe
  for select to authenticated using (public.is_staff(auth.uid()));
create policy "societe ecriture proprietaire" on public.societe
  for all to authenticated
  using (public.has_role(auth.uid(),'owner'))
  with check (public.has_role(auth.uid(),'owner'));
insert into public.societe (id) values (true);

-- ===================== SEQUENCES / NUMEROTATION =====================
create sequence public.seq_client start 1;
create sequence public.seq_devis start 1;
create sequence public.seq_bon_commande start 1;
create sequence public.seq_facture start 1;

-- ===================== CLIENTS =====================
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  code_client varchar(20) not null unique default ('CL-' || lpad(nextval('public.seq_client')::text, 6, '0')),
  nom varchar(160) not null,
  adresse text,
  wilaya varchar(60),
  gps_lat numeric(9,6),
  gps_lng numeric(9,6),
  telephone varchar(20),
  mode_paiement_defaut public.payment_mode,
  created_at timestamptz not null default now(),
  created_by uuid
);
create index clients_nom_idx on public.clients (nom);
create index clients_created_idx on public.clients (created_at desc);
grant select, insert, update, delete on public.clients to authenticated;
grant all on public.clients to service_role;
alter table public.clients enable row level security;
create policy "clients staff" on public.clients
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

-- ===================== CATALOGUE =====================
create table public.catalogue_produits (
  id uuid primary key default gen_random_uuid(),
  reference varchar(40) not null unique,
  designation varchar(200) not null default '',
  profil_code varchar(10) not null,
  type_ouvrage public.type_ouvrage not null,
  vitrage public.vitrage_type,
  traverse public.traverse_type,
  prix_base_unitaire numeric(12,2) not null check (prix_base_unitaire >= 0),
  unite_mesure public.unite_mesure not null,
  actif boolean not null default true,
  created_at timestamptz not null default now()
);
create index catalogue_actif_idx on public.catalogue_produits (actif, reference);
grant select, insert, update, delete on public.catalogue_produits to authenticated;
grant all on public.catalogue_produits to service_role;
alter table public.catalogue_produits enable row level security;
create policy "catalogue staff" on public.catalogue_produits
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

-- ===================== MATIERE PREMIERE / STOCK =====================
create table public.matiere_premiere (
  id uuid primary key default gen_random_uuid(),
  nom varchar(160) not null,
  unite varchar(20) not null,
  quantite_stock numeric(12,3) not null default 0 check (quantite_stock >= 0),
  prix_unitaire numeric(12,2) not null check (prix_unitaire >= 0),
  seuil_alerte numeric(12,3) not null default 0 check (seuil_alerte >= 0),
  created_at timestamptz not null default now()
);
create index matiere_nom_idx on public.matiere_premiere (nom);
grant select, insert, update, delete on public.matiere_premiere to authenticated;
grant all on public.matiere_premiere to service_role;
alter table public.matiere_premiere enable row level security;
create policy "stock staff" on public.matiere_premiere
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

create table public.mouvements_stock (
  id uuid primary key default gen_random_uuid(),
  matiere_premiere_id uuid not null references public.matiere_premiere(id) on delete restrict,
  quantite numeric(12,3) not null,
  motif varchar(40) not null check (motif in ('production','reappro','correction')),
  bon_commande_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid
);
create index mouvements_mp_idx on public.mouvements_stock (matiere_premiere_id, created_at desc);
grant select, insert on public.mouvements_stock to authenticated;
grant all on public.mouvements_stock to service_role;
alter table public.mouvements_stock enable row level security;
create policy "mouvements staff" on public.mouvements_stock
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

-- ===================== DEVIS =====================
create table public.devis (
  id uuid primary key default gen_random_uuid(),
  numero varchar(20) not null unique,
  client_id uuid not null references public.clients(id) on delete restrict,
  statut public.devis_status not null default 'brouillon',
  date_validite timestamptz,
  signature_url text,
  signe_at timestamptz,
  total_ht numeric(12,2) not null default 0 check (total_ht >= 0),
  faux_frais_pct numeric(5,2) not null default 0 check (faux_frais_pct between 0 and 100),
  remarque text,
  created_at timestamptz not null default now(),
  created_by uuid
);
create index devis_client_idx on public.devis (client_id);
create index devis_created_idx on public.devis (created_at desc);
create index devis_statut_idx on public.devis (statut);
grant select, insert, update, delete on public.devis to authenticated;
grant all on public.devis to service_role;
alter table public.devis enable row level security;
create policy "devis staff" on public.devis
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

create table public.devis_lignes (
  id uuid primary key default gen_random_uuid(),
  devis_id uuid not null references public.devis(id) on delete cascade,
  catalogue_produit_id uuid not null references public.catalogue_produits(id) on delete restrict,
  largeur_mm integer not null check (largeur_mm > 0),
  hauteur_mm integer not null check (hauteur_mm > 0),
  quantite integer not null default 1 check (quantite > 0),
  interieur_exterieur varchar(10),
  position_fixe public.position_fixe,
  main_oeuvre numeric(12,2) not null default 0 check (main_oeuvre >= 0),
  consommables numeric(12,2) not null default 0 check (consommables >= 0),
  photos jsonb not null default '[]'::jsonb,
  remarque text,
  prix_calcule numeric(12,2) not null check (prix_calcule >= 0),
  created_at timestamptz not null default now()
);
create index devis_lignes_devis_idx on public.devis_lignes (devis_id);
grant select, insert, update, delete on public.devis_lignes to authenticated;
grant all on public.devis_lignes to service_role;
alter table public.devis_lignes enable row level security;
create policy "devis lignes staff" on public.devis_lignes
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

-- ===================== BONS DE COMMANDE =====================
create table public.bons_commande (
  id uuid primary key default gen_random_uuid(),
  numero varchar(20) not null unique,
  devis_id uuid not null unique references public.devis(id) on delete restrict,
  statut public.commande_status not null default 'en_attente',
  total_ht_locked numeric(12,2) not null check (total_ht_locked >= 0),
  poseur_id uuid,
  created_at timestamptz not null default now()
);
create index bc_statut_idx on public.bons_commande (statut, created_at desc);
create index bc_poseur_idx on public.bons_commande (poseur_id);
grant select, insert, update on public.bons_commande to authenticated;
grant all on public.bons_commande to service_role;
alter table public.bons_commande enable row level security;
create policy "bc staff" on public.bons_commande
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));
create policy "bc poseur lecture" on public.bons_commande
  for select to authenticated
  using (public.has_role(auth.uid(),'worker') and poseur_id = auth.uid());

alter table public.mouvements_stock
  add constraint mouvements_stock_bon_commande_fk
  foreign key (bon_commande_id) references public.bons_commande(id) on delete set null;

-- ===================== FACTURATION =====================
create table public.factures (
  id uuid primary key default gen_random_uuid(),
  numero varchar(20) not null unique,
  bon_commande_id uuid not null references public.bons_commande(id) on delete restrict,
  montant_total numeric(12,2) not null check (montant_total >= 0),
  created_at timestamptz not null default now()
);
create index factures_bc_idx on public.factures (bon_commande_id);
create index factures_created_idx on public.factures (created_at desc);
grant select, insert, update on public.factures to authenticated;
grant all on public.factures to service_role;
alter table public.factures enable row level security;
create policy "factures staff" on public.factures
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

create table public.paiements (
  id uuid primary key default gen_random_uuid(),
  facture_id uuid not null references public.factures(id) on delete cascade,
  montant numeric(12,2) not null check (montant > 0),
  mode public.payment_mode not null,
  date_paiement timestamptz not null default now(),
  created_by uuid
);
create index paiements_facture_idx on public.paiements (facture_id);
grant select, insert, delete on public.paiements to authenticated;
grant all on public.paiements to service_role;
alter table public.paiements enable row level security;
create policy "paiements staff" on public.paiements
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

-- ===================== RELEVES DE MESURE =====================
create table public.releves_mesure (
  id uuid primary key default gen_random_uuid(),
  bon_commande_id uuid references public.bons_commande(id) on delete cascade,
  worker_id uuid not null,
  payload jsonb not null,
  photos jsonb not null default '[]'::jsonb,
  captured_offline boolean not null default false,
  synced_at timestamptz,
  created_at timestamptz not null default now()
);
create index releves_bc_idx on public.releves_mesure (bon_commande_id);
create index releves_worker_idx on public.releves_mesure (worker_id, created_at desc);
grant select, insert, update on public.releves_mesure to authenticated;
grant all on public.releves_mesure to service_role;
alter table public.releves_mesure enable row level security;
create policy "releves staff" on public.releves_mesure
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));
create policy "releves poseur" on public.releves_mesure
  for select to authenticated using (worker_id = auth.uid());
create policy "releves poseur insert" on public.releves_mesure
  for insert to authenticated with check (worker_id = auth.uid());
create policy "releves poseur update" on public.releves_mesure
  for update to authenticated using (worker_id = auth.uid()) with check (worker_id = auth.uid());

-- ===================== RPC : CONVERSION DEVIS -> BON DE COMMANDE =====================
create or replace function public.convertir_devis(_devis_id uuid)
returns public.bons_commande
language plpgsql
security invoker
set search_path = public
as $$
declare
  d public.devis;
  bc public.bons_commande;
  num text;
begin
  select * into d from public.devis where id = _devis_id for update;
  if not found then
    raise exception 'Devis introuvable';
  end if;
  if d.statut <> 'signe' then
    raise exception 'Seul un devis signé peut être converti (statut actuel : %)', d.statut;
  end if;

  num := 'BC-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.seq_bon_commande')::text, 6, '0');

  insert into public.bons_commande (numero, devis_id, total_ht_locked)
  values (num, d.id, d.total_ht)
  returning * into bc;

  update public.devis set statut = 'converti' where id = d.id;
  return bc;
end;
$$;

-- ===================== RPC : PASSAGE EN PRODUCTION + DECREMENT STOCK =====================
create or replace function public.demarrer_production(_bc_id uuid, _consommations jsonb)
returns public.bons_commande
language plpgsql
security invoker
set search_path = public
as $$
declare
  bc public.bons_commande;
  item jsonb;
  mp public.matiere_premiere;
  qte numeric(12,3);
begin
  select * into bc from public.bons_commande where id = _bc_id for update;
  if not found then
    raise exception 'Bon de commande introuvable';
  end if;
  if bc.statut <> 'en_attente' then
    raise exception 'Le bon de commande n''est pas en attente (statut : %)', bc.statut;
  end if;

  for item in select * from jsonb_array_elements(coalesce(_consommations, '[]'::jsonb))
  loop
    qte := (item->>'quantite')::numeric;
    if qte is null or qte <= 0 then
      raise exception 'Quantité de consommation invalide';
    end if;

    select * into mp from public.matiere_premiere
      where id = (item->>'matiere_premiere_id')::uuid for update;
    if not found then
      raise exception 'Matière première introuvable';
    end if;
    if mp.quantite_stock < qte then
      raise exception 'Stock insuffisant pour % : disponible %, requis %', mp.nom, mp.quantite_stock, qte;
    end if;

    update public.matiere_premiere
      set quantite_stock = quantite_stock - qte
      where id = mp.id;

    insert into public.mouvements_stock (matiere_premiere_id, quantite, motif, bon_commande_id, created_by)
    values (mp.id, -qte, 'production', bc.id, auth.uid());
  end loop;

  update public.bons_commande set statut = 'en_production' where id = bc.id returning * into bc;
  return bc;
end;
$$;

grant execute on function public.convertir_devis(uuid) to authenticated;
grant execute on function public.demarrer_production(uuid, jsonb) to authenticated;
grant execute on function public.has_role(uuid, public.user_role) to authenticated;
grant execute on function public.is_staff(uuid) to authenticated;
grant usage on sequence public.seq_client to authenticated;
grant usage on sequence public.seq_devis to authenticated;
grant usage on sequence public.seq_bon_commande to authenticated;
grant usage on sequence public.seq_facture to authenticated;