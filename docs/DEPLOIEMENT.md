# Mise en production — Vercel + Supabase

Ce guide met la boutique en ligne avec :

- **Supabase** : la base de données PostgreSQL et le stockage des photos ;
- **Vercel** : l'hébergement du site Next.js, avec déploiement automatique depuis GitHub.

Durée estimée : 30 à 45 minutes la première fois.

> ⚠️ **Blocage actuel (décembre 2026).** L'organisation Supabase connectée compte déjà **2 projets actifs**, le maximum de l'offre gratuite. Pour créer le projet KOPNOSTOP, il faut choisir une option :
>
> 1. mettre en pause un des deux projets existants (Supabase : _Project settings → General → Pause project_) ;
> 2. passer l'organisation à une offre payante ;
> 3. ou utiliser une autre base PostgreSQL, par exemple **Neon** depuis la place de marché Vercel. Le code n'utilise qu'une `DATABASE_URL` PostgreSQL standard. Il faudra alors un autre stockage pour les photos : seul Supabase Storage est prévu aujourd'hui, un autre fournisseur demanderait un petit développement.
>
> Rien n'a été mis en pause ni créé sans votre accord.

> ℹ️ **À vérifier au premier déploiement.** Le stockage des photos sur Supabase est écrit et testé avec des requêtes simulées, mais il n'a **pas encore été essayé sur un vrai projet Supabase**. L'étape 6 sert à le valider.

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

> Utilisez la chaîne **Session pooler** pour les migrations. Le _Transaction pooler_ est fait pour le site, et la connexion directe n'est souvent joignable qu'en IPv6.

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

| Variable                  | Valeur                                                                          |
| ------------------------- | ------------------------------------------------------------------------------- |
| `DATABASE_URL`            | chaîne **Transaction pooler** (port 6543)                                       |
| `STORAGE_DRIVER`          | `supabase`                                                                      |
| `SUPABASE_URL`            | `https://xxxx.supabase.co`                                                      |
| `SUPABASE_SECRET_KEY`     | clé `sb_secret_…`                                                               |
| `SUPABASE_STORAGE_BUCKET` | `products`                                                                      |
| `SITE_URL`                | l'adresse publique, par ex. `https://kopnostop.vercel.app` (puis votre domaine) |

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

## Sauvegardes et limites de l'offre gratuite

- Supabase **met en pause les projets gratuits inactifs** après une période sans activité (une semaine selon les conditions actuelles). Le site devient alors indisponible jusqu'à la réactivation manuelle depuis le tableau de bord. Pour une boutique réelle, une offre payante évite ce risque et inclut des sauvegardes quotidiennes.
- Les photos sont converties en WebP de 1600 px maximum (environ 100 à 300 Ko chacune) : l'offre gratuite suffit largement pour un catalogue de T-shirts.

## Sécurité — récapitulatif

- Secrets uniquement dans les variables d'environnement Vercel, jamais dans le dépôt (`.env` est ignoré par Git).
- Back-office protégé côté serveur : chaque page et chaque action vérifie la session en base.
- Cookie de session `httpOnly`, `Secure` en production, limité à `/admin`. Blocage 15 minutes après 5 mots de passe erronés.
- RLS activé sur toutes les tables. Le site n'utilise ni clé publique ni API REST Supabase pour les données.
- En cas de fuite de la clé secrète : révoquez-la dans Supabase (_API Keys_), créez-en une nouvelle, mettez à jour `SUPABASE_SECRET_KEY` sur Vercel, puis redéployez.
