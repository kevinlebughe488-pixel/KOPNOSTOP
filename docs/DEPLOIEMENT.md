# Mise en production — Vercel + Supabase

Ce guide met la boutique en ligne avec :

- **Supabase** : la base de données PostgreSQL et le stockage des photos ;
- **Vercel** : l'hébergement du site Next.js, avec déploiement automatique depuis GitHub.

Durée estimée : 30 à 45 minutes la première fois.

## Installation actuelle (3 décembre 2026)

Le site est déjà installé. Les étapes 1 à 4 ci-dessous décrivent comment cela a été fait, pour pouvoir le refaire.

| Élément           | Valeur                                                                                         |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| Projet Supabase   | `kopnostop` (réf. `hlocmeltjvbepadmveey`), région Paris (`eu-west-3`), offre gratuite          |
| Projet Vercel     | `kopnostop`, fonctions serveur à Paris (`cdg1`), Node 24                                       |
| Adresse publique  | https://kopnostop.vercel.app                                                                   |
| Branche déployée  | `claude/loving-cerf-v5ai16` (tant qu'elle n'est pas fusionnée dans `main`)                     |
| Accès à la base   | rôle dédié `kopnostop_app` (voir « Accès utilisés par le site »)                               |
| Envoi des photos  | fonction Supabase `photos` (voir « Accès utilisés par le site »)                               |
| Protection Vercel | les adresses de prévisualisation demandent une connexion Vercel ; l'adresse publique est libre |

### Accès utilisés par le site

Le site n'a ni le mot de passe principal de la base, ni la clé secrète Supabase. Il utilise deux accès créés pour lui :

- **`DATABASE_URL`** : rôle Postgres `kopnostop_app`, qui peut seulement lire et écrire les tables de la boutique (pas de création de table, pas d'accès aux autres schémas). Il passe outre le RLS, comme le propriétaire des tables. Les tables créées plus tard par les migrations lui sont accordées automatiquement. Supabase ne stocke que l'empreinte SCRAM de son mot de passe.
- **`SUPABASE_PHOTO_FUNCTION_SECRET`** : secret partagé avec la fonction Supabase `photos` ([supabase/functions/photos](../supabase/functions/photos/index.ts)). Le site lui envoie les photos ; la fonction les range dans le bucket avec la clé secrète Supabase, qui ne quitte jamais Supabase. La fonction ne contient que l'empreinte SHA-256 du secret. Elle refuse tout appel sans ce secret, toute clé de fichier suspecte, tout autre format que WebP et tout fichier de plus de 5 Mo.

La méthode classique reste possible : renseigner `SUPABASE_SECRET_KEY` (clé `sb_secret_…`) sur Vercel. Si elle est présente, le site l'utilise directement et n'appelle plus la fonction.

**Changer le mot de passe du rôle `kopnostop_app`** (par exemple en cas de fuite) : dans Supabase, _SQL Editor_, lancez `ALTER ROLE kopnostop_app PASSWORD '<nouveau mot de passe long>';`, puis remplacez le mot de passe dans `DATABASE_URL` sur Vercel et redéployez.

**Changer le secret de la fonction `photos`** : générez un nouveau secret d'au moins 32 caractères (`openssl rand -hex 32`), mettez son empreinte SHA-256 dans `supabase/functions/photos/index.ts`, redéployez la fonction (`supabase functions deploy photos --no-verify-jwt`), puis mettez à jour `SUPABASE_PHOTO_FUNCTION_SECRET` sur Vercel et redéployez le site.

---

## Étape 1 — Créer le projet Supabase

1. Sur [supabase.com](https://supabase.com), créez un projet (_New project_).
2. **Région** : choisissez la plus proche de vos clients.
3. **Mot de passe de la base** : générez-en un fort et conservez-le dans un gestionnaire de mots de passe.
4. Attendez que le projet soit prêt (1 à 2 minutes).

### Récupérer les informations

Sur la page du projet, ouvrez le bouton **Connect** (en haut) :

| Information                                   | Où la trouver                                      | Sert à                                                    |
| --------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| Chaîne **Transaction pooler** (port **6543**) | Connect → Connection string → _Transaction pooler_ | `DATABASE_URL` sur Vercel                                 |
| Chaîne **Session pooler** (port **5432**)     | Connect → Connection string → _Session pooler_     | migrations et création de l'admin depuis votre ordinateur |
| URL du projet (`https://xxxx.supabase.co`)    | Project settings → Data API                        | `SUPABASE_URL`                                            |
| Clé secrète **`sb_secret_…`**                 | Project settings → API Keys → _Secret keys_        | `SUPABASE_SECRET_KEY`                                     |

Remplacez `[YOUR-PASSWORD]` dans les chaînes de connexion par le mot de passe de l'étape 1.

> 🔒 La clé secrète donne tous les droits sur le stockage. Elle ne va **que** dans les variables d'environnement serveur (jamais dans le code, jamais dans une variable `NEXT_PUBLIC_…`, jamais dans un message). Les anciennes clés `service_role` fonctionnent encore, mais Supabase les retire début 2027 : utilisez une clé `sb_secret_…`.

### Créer le bucket des photos

1. **Storage → New bucket**.
2. Nom : `products`.
3. Cochez **Public bucket** : les photos produits doivent être visibles par tous.
4. Optionnel : _Allowed MIME types_ = `image/webp` (le site convertit toutes les photos en WebP).

L'envoi et la suppression de photos passent par le serveur avec la clé secrète. Aucune règle d'écriture publique n'est nécessaire.

## Étape 2 — Créer les tables

Depuis votre ordinateur, dans le dossier du projet (après `npm install`) :

```bash
DATABASE_URL="<chaîne Session pooler>" npm run db:migrate
```

Les migrations créent les 8 tables et activent le **RLS** sur chacune. Le site se connecte directement en tant que propriétaire des tables, donc il n'est pas concerné. En revanche, l'API REST automatique de Supabase ne peut ni lire ni écrire ces données.

> Utilisez la chaîne **Session pooler** pour les migrations. Le site, lui, utilise le _Transaction pooler_ : le mode session est limité à 15 connexions, vite atteintes par les fonctions Vercel. Le site se connecte avec node-postgres (`pg`), qui envoie une requête à la fois par connexion : c'est ce qu'attend ce pooler. Gardez `?sslmode=require` à la fin de `DATABASE_URL` : la connexion est alors chiffrée (le certificat du pooler n'est pas vérifié, comme avec `sslmode=require` de libpq). La connexion directe n'est souvent joignable qu'en IPv6.

## Étape 3 — Créer le compte administrateur

```bash
DATABASE_URL="<chaîne Session pooler>" npm run admin:create
```

Le script demande l'e-mail et le mot de passe (12 caractères minimum, saisie masquée). Il n'existe **aucun mot de passe par défaut**. Relancez la même commande pour changer le mot de passe : toutes les sessions ouvertes sont alors déconnectées.

> Les produits de démonstration (`npm run db:seed`) sont faits pour les essais : le script refuse de tourner en production. Ajoutez vos vrais produits depuis le back-office.

## Étape 4 — Importer le projet sur Vercel

1. Sur [vercel.com](https://vercel.com) : **Add New → Project**, puis importez le dépôt GitHub `KOPNOSTOP`.
2. Framework : **Next.js** (détecté automatiquement). Commandes de build : laisser par défaut.
3. Avant de déployer, ajoutez les **variables d'environnement** (Production, et Preview si vous voulez des aperçus) :

| Variable                  | Valeur                                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`            | chaîne **Transaction pooler** (port 6543), suivie de `?sslmode=require`                                    |
| `STORAGE_DRIVER`          | `supabase`                                                                                                 |
| `SUPABASE_URL`            | `https://xxxx.supabase.co`                                                                                 |
| `SUPABASE_SECRET_KEY`     | clé `sb_secret_…` (ou, à la place, `SUPABASE_PHOTO_FUNCTION_SECRET` : voir « Accès utilisés par le site ») |
| `SUPABASE_STORAGE_BUCKET` | `products`                                                                                                 |
| `SITE_URL`                | l'adresse publique, par ex. `https://kopnostop.vercel.app` (puis votre domaine)                            |

4. **Deploy**.

Le site refuse de démarrer sur Vercel si `STORAGE_DRIVER` n'est pas `supabase`, car le disque des serveurs Vercel n'est pas persistant. Il refuse aussi de démarrer s'il manque l'URL ou la clé Supabase.

> `SITE_URL` sert aux liens de partage. Après avoir branché un domaine, mettez-la à jour puis redéployez.

## Étape 5 — Domaine personnalisé (optionnel)

Vercel → projet → **Settings → Domains** → ajoutez le domaine, puis suivez les instructions DNS affichées. Mettez ensuite `SITE_URL` à jour et redéployez.

## Étape 6 — Vérifications après mise en ligne

À faire une fois, sur téléphone de préférence :

- [ ] `https://<site>/admin` → la page de connexion s'affiche ; connexion avec le compte de l'étape 3.
- [ ] **Paramètres** : renseignez le numéro WhatsApp au format international, puis cliquez **Tester le lien** : WhatsApp doit s'ouvrir sur le bon numéro.
- [ ] **Produits → Nouveau produit** : créez un produit, cochez couleurs et tailles, saisissez le stock, **ajoutez une photo**. La photo doit s'afficher : c'est le premier vrai test du stockage Supabase. En cas d'erreur, vérifiez le bucket `products` (public), `SUPABASE_URL` et `SUPABASE_SECRET_KEY`, puis consultez les journaux Vercel (_Deployments → Logs_).
- [ ] Mettez le produit en ligne et vérifiez qu'il apparaît dans la boutique.
- [ ] Ajoutez-le au panier, passez à la commande, cliquez **Commander sur WhatsApp** et vérifiez que le message reçu est complet (produits, tailles, couleurs, quantités, total).
- [ ] Supprimez le produit d'essai : sa photo disparaît aussi du bucket.

## Mises à jour

Chaque `git push` sur la branche de production redéploie automatiquement. Si une modification ajoute une migration (nouveau fichier dans `drizzle/`), appliquez-la **avant** de pousser le code qui en dépend :

```bash
DATABASE_URL="<chaîne Session pooler>" npm run db:migrate
```

Les migrations se lancent avec l'utilisateur principal `postgres` (chaîne _Session pooler_ du bouton **Connect**), pas avec le rôle `kopnostop_app` du site, qui ne peut pas créer de tables. Le mot de passe de `postgres` a été généré automatiquement à la création du projet et personne ne le connaît : réinitialisez-le d'abord dans _Project Settings → Database_. Le site n'en dépend pas, ce changement ne le coupe pas.

## Sauvegardes et limites de l'offre gratuite

- Supabase **met en pause les projets gratuits inactifs** après une période sans activité (une semaine selon les conditions actuelles). Le site devient alors indisponible jusqu'à la réactivation manuelle depuis le tableau de bord. Pour une boutique réelle, une offre payante évite ce risque et inclut des sauvegardes quotidiennes.
- Les photos sont converties en WebP de 2000 × 2500 px maximum (environ 150 à 500 Ko chacune) : l'offre gratuite suffit largement pour un catalogue de T-shirts. Le site sert ensuite des versions plus légères adaptées à chaque écran.

## Sécurité — récapitulatif

- Secrets uniquement dans les variables d'environnement Vercel, jamais dans le dépôt (`.env` est ignoré par Git).
- Back-office protégé côté serveur : chaque page et chaque action vérifie la session en base.
- Cookie de session `httpOnly`, `Secure` en production, limité à `/admin`. Blocage 15 minutes après 5 mots de passe erronés.
- RLS activé sur toutes les tables. Le site n'utilise ni clé publique ni API REST Supabase pour les données.
- En cas de fuite de la clé secrète : révoquez-la dans Supabase (_API Keys_), créez-en une nouvelle, mettez à jour `SUPABASE_SECRET_KEY` sur Vercel, puis redéployez.
