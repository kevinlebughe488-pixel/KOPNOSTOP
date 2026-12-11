# KOPNOSTOP

Boutique en ligne de la marque de streetwear KOPNOSTOP. Le client choisit ses T-shirts (couleur, taille, quantité), compose son panier puis **finalise sa commande sur WhatsApp** grâce à un message pré-rempli. Pas de paiement en ligne, pas de compte client.

Un back-office protégé (`/admin`) permet au gérant de gérer les produits, les photos, le stock par couleur × taille et le numéro WhatsApp qui reçoit les commandes.

> **Statut : version de simulation, en ligne sur https://kopnostop.vercel.app.** Les deux produits de démonstration et leurs photos sont des maquettes. Installation et accès : [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md).

## Documentation

| Document                                     | Pour qui                     | Contenu                                               |
| -------------------------------------------- | ---------------------------- | ----------------------------------------------------- |
| [docs/GUIDE-ADMIN.md](docs/GUIDE-ADMIN.md)   | Le gérant de la boutique     | Utiliser le back-office au quotidien                  |
| [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md)   | La personne qui met en ligne | Mise en production Vercel + Supabase, pas à pas       |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Développeurs                 | Choix techniques, schéma de données, routes, sécurité |

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript strict · Tailwind CSS 4 · PostgreSQL + Drizzle ORM (node-postgres) · Zod · sharp (photos converties en WebP) · Vitest · Playwright. Hébergement prévu : Vercel (site) + Supabase (base de données et photos).

## Démarrer en local

Prérequis : Node.js 20.9 ou plus récent, PostgreSQL 14 ou plus récent.

```bash
npm install
cp .env.example .env          # puis adapter DATABASE_URL si besoin

# Base de données
createdb kopnostop            # ou via votre outil PostgreSQL habituel
npm run db:migrate            # crée les tables
npm run db:seed               # produits de démonstration (remplace tout le catalogue)
npm run admin:create          # crée le compte administrateur (questions interactives)

npm run dev                   # http://localhost:3000 · back-office : http://localhost:3000/admin
```

Les photos envoyées en local sont stockées dans `.uploads/` (ignoré par Git).

## Scripts

| Commande               | Rôle                                                           |
| ---------------------- | -------------------------------------------------------------- |
| `npm run dev`          | Serveur de développement                                       |
| `npm run build`        | Build de production                                            |
| `npm run start`        | Lance le build de production                                   |
| `npm run check`        | TypeScript + ESLint + tests unitaires                          |
| `npm test`             | Tests unitaires (Vitest)                                       |
| `npm run test:e2e`     | Tests de bout en bout (Playwright) sur une base de test dédiée |
| `npm run format`       | Formate le code (Prettier)                                     |
| `npm run db:generate`  | Génère une migration après modification de `src/db/schema.ts`  |
| `npm run db:migrate`   | Applique les migrations sur la base de `DATABASE_URL`          |
| `npm run db:seed`      | Données de démonstration (refusé si `NODE_ENV=production`)     |
| `npm run admin:create` | Crée l'administrateur ou change son mot de passe               |

## Tests

- **Unitaires** (`tests/unit`, 79 tests) : prix, message et lien WhatsApp (accents, `&`, `#`, `+`, emojis, retours à la ligne), panier, filtres, slugs, forme des requêtes vers Supabase Storage et vers la fonction `photos` (simulées).
- **Bout en bout** (`e2e`, 30 tests) : parcours client complet, back-office, sécurité (accès sans session, cookie falsifié, action serveur rejouée, verrouillage, RLS, absence de secrets côté navigateur) et affichage mobile / tablette / ordinateur.

Les tests e2e utilisent une base **séparée** dont le nom doit contenir « test » (par défaut `postgres://kopnostop:kopnostop_dev@localhost:5432/kopnostop_test`, modifiable via `E2E_DATABASE_URL`). Ils la migrent, la remplissent, construisent le site en mode production puis le lancent sur le port 3100. Créez la base une fois : `createdb kopnostop_test`. Les captures d'écran sont enregistrées dans `test-results/captures/`.

## Direction artistique

« Noir, crème & or » : des sections noires et des pages crème qui alternent, l'or réservé aux mots importants (serif italique) et aux boutons d'action. Les animations au défilement utilisent **Motion** (chargé en différé) et des animations CSS ; elles se désactivent si l'appareil demande moins d'animations, et le contenu reste lisible sans JavaScript. Détails : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#9-direction-artistique-animations-et-images).

## Organisation du code

```
src/
  app/(shop)/        pages publiques : accueil, boutique, produit, panier, commande
  app/admin/         back-office : connexion, pages protégées, actions serveur
  app/media/         service des photos en stockage local (développement)
  components/        composants boutique (shop/), accueil animé (home/), animations (motion/), back-office (admin/)
  db/                schéma Drizzle, connexion, données de démonstration
  lib/               logique métier : prix, panier, WhatsApp, filtres, auth, stockage
  lib/server/        lectures en base (catalogue mis en cache, back-office)
  proxy.ts           premier filtre /admin (la vraie vérification est côté serveur)
drizzle/             migrations SQL
supabase/functions/  fonction Supabase « photos » (envoi et suppression des photos)
public/brand/        visuels fixes de l'accueil (t-shirts détourés, détail du dos, grain, logo)
scripts/             création du compte administrateur ; brand-assets.mjs régénère public/brand
e2e/, tests/         tests de bout en bout et unitaires
```

## Sécurité, en bref

- Chaque page et chaque action du back-office vérifie la session **en base**, côté serveur ; cacher un lien ne protège rien, ce n'est pas ce qui est fait ici.
- Mots de passe hachés (bcrypt), session stockée sous forme de hachage, cookie `httpOnly` limité à `/admin`, blocage 15 minutes après 5 échecs.
- Le panier du navigateur ne contient que des identifiants et des quantités : prix et stock sont toujours recalculés par le serveur.
- Aucune variable `NEXT_PUBLIC_` : aucun secret n'est envoyé au navigateur (vérifié par un test).
- RLS activé sur toutes les tables : l'API publique automatique de Supabase ne peut ni lire ni écrire les données.
- En production, le site n'a ni le mot de passe principal de la base ni la clé secrète Supabase : un rôle Postgres limité aux tables de la boutique, et une fonction Supabase (`supabase/functions/photos`) pour les photos.
