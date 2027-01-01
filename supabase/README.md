# Relier la base et créer le Super Admin

Aucun compte n'existe par défaut, et aucun mot de passe n'est écrit dans le code. Vous créez le vôtre dans Supabase.

## 1. Créer la base

1. Sur supabase.com, créez un projet. Gardez le mot de passe de la base pour vous : le site n'en a pas besoin.
2. Ouvrez **SQL Editor**, collez tout le fichier `migrations/0001_marsa_smart.sql`, puis **Run**. Une seule fois.
3. Faites de même avec `migrations/0002_auteur_evenements.sql`.

## 2. Fermer les inscriptions

Dans **Authentication**, réglages de connexion, désactivez l'inscription de nouveaux utilisateurs (« Allow new users to sign up »).
Même si vous l'oubliez, un nouveau compte n'a aucun droit tant qu'un Super Admin ne lui en donne pas.

Au même endroit, réglez la longueur minimale du mot de passe à 12 caractères et, si l'option est proposée, exigez le mot de passe actuel pour en changer.

## 3. Créer votre compte

1. **Authentication > Users > Add user** : votre email et un mot de passe long, connu de vous seul. Cochez la confirmation automatique de l'email.
2. Dans **SQL Editor**, avec votre email :

```sql
update public.profiles set role = 'super_admin' where email = 'VOTRE_EMAIL';
```

Le résultat doit indiquer une ligne modifiée. Zéro ligne : l'email ne correspond pas, ou le compte a été créé avant l'étape 1 (supprimez-le et recréez-le).

## 4. Relier le site

1. Copiez `.env.example` en `.env`, puis remplissez :
   - `VITE_SUPABASE_URL` : l'adresse du projet
   - `VITE_SUPABASE_KEY` : la clé **publiable** (`sb_publishable_...`) ou `anon`
2. Reconstruisez le site (`npm run build`). Chez l'hébergeur, ajoutez les deux mêmes variables.
3. Dans **Authentication > URL Configuration**, ajoutez `https://VOTRE_SITE/admin/nouveau-mot-de-passe` aux adresses de redirection, pour « Mot de passe oublié ».

N'utilisez jamais la clé secrète ou `service_role` ici : elle contourne toutes les règles d'accès. Si elle s'y trouve, la construction du site s'arrête.

## 5. Première connexion

Ouvrez `/admin`. La vue d'ensemble liste ce qu'il reste à faire :

1. Paramètres : numéro du channel ThingSpeak (public), adresse du site, puis « mesures réelles ».
2. Caisses : publier CAISSE-A et CAISSE-B.
3. Capteurs : vérifier le champ de chaque sonde et sa correction.
4. Sessions : en créer une, la publier, la démarrer.

## Qui peut faire quoi

| Rôle | Droits |
| --- | --- |
| Super Admin | Tout, dont réglages, accès, journal et sauvegarde |
| Opérateur | Caisses, sondes, sessions, lots, événements, alertes |
| Analyste | Consultation |
| Sans accès | Rien (rôle de tout nouveau compte) |

Ces droits sont appliqués par la base (Row Level Security), pas seulement par l'interface. Rien ne se supprime depuis le site : on archive.
