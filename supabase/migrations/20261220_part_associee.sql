-- Appliquée le 20 déc. 2026 via MCP (nom : llcfacile_part_associee_katia).
-- Ajoute la part « associée » (type 'associe', colonnes associe_id / commissions_associe) et l'étend au trigger commission_manager.
-- Les données (accès Angélica, barème Katia) ont été écrites directement en base ; le mot de passe n'est pas dans le dépôt.
alter table llcfacile.commissions drop constraint commissions_type_check;
alter table llcfacile.commissions add constraint commissions_type_check check (type = any (array['formule','itin','manager','associe']));
alter table llcfacile.apporteurs add column if not exists associe_id uuid references llcfacile.apporteurs(id) on delete set null;
alter table llcfacile.apporteurs add column if not exists commissions_associe jsonb;
