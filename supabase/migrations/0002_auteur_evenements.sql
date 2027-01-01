-- L'auteur d'un événement est toujours le compte connecté : personne ne peut en écrire un autre.
-- À exécuter après 0001. Peut être relancé sans risque.
begin;
revoke insert, update on public.events from authenticated;
grant insert (session_id, crate_id, type, happened_at, comment, published) on public.events to authenticated;
grant update (session_id, crate_id, type, happened_at, comment, published) on public.events to authenticated;
commit;
