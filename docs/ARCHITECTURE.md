# KOPNOSTOP — Architecture (Phase 2)

Version de simulation. Hypothèses validées en phase 1 :

| Sujet     | Décision                                                                                             |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Devise    | Dollar américain (USD). Affichage `25 $`, centimes affichés seulement s'ils existent (`24,99 $`).    |
| Livraison | Champs facultatifs (nom, téléphone, ville, quartier/adresse, remarque). Frais convenus sur WhatsApp. |
| Commandes | Option A : le site n'enregistre pas les commandes. Le stock est ajusté à la main par l'admin.        |
| Prix      | Un prix par produit (pas de prix par taille), pas de prix barrés.                                    |
| Variantes | Tailles et couleurs gérées en base ; chaque couleur peut avoir ses propres photos.                   |
| Catalogue | T-shirts uniquement, sans catégories (ajout possible plus tard).                                     |
| Pages     | Accueil, Boutique, Produit, Panier, Récapitulatif. Présentation de la marque sur l'accueil.          |
| Langue    | Français uniquement.                                                                                 |
| Admin     | Un compte, back-office utilisable sur téléphone.                                                     |

## 1. Stack technique

| Couche                 | Choix                                                                                                        | Pourquoi                                                                                                                                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Framework              | **Next.js 16 (App Router) + React 19 + TypeScript strict**                                                   | Un seul projet pour la boutique, le back-office et la logique serveur. Rendu serveur (rapide sur mobile, bon référencement), Server Actions pour les mutations admin sans API à maintenir. Déploiement natif sur Vercel. |
| Styles                 | **Tailwind CSS 4**                                                                                           | Design sur mesure sans dépendre d'une bibliothèque de composants « générique ».                                                                                                                                          |
| Animations             | **Motion** (`motion/react`, chargé en différé via `LazyMotion`) + animations CSS liées au défilement         | Effets liés au défilement (t-shirt qui se retourne, collection horizontale, zoom) sans alourdir les autres pages. Voir §9.                                                                                               |
| Base de données        | **PostgreSQL** (local en développement, Supabase en production)                                              | Relationnel, contraintes d'intégrité (unicité des variantes, stock ≥ 0). Supabase fournit Postgres + stockage d'images sur l'offre gratuite.                                                                             |
| Accès aux données      | **Drizzle ORM** + driver `postgres`                                                                          | Schéma en TypeScript, migrations SQL lisibles, léger (pas de moteur binaire), compatible avec le pooler Supabase.                                                                                                        |
| Validation             | **Zod**                                                                                                      | Mêmes règles de validation pour les formulaires, les actions serveur et le panier.                                                                                                                                       |
| Authentification admin | **Maison, minimale** : mot de passe haché (bcrypt), session en base, cookie `httpOnly`                       | Un seul rôle, pas de fournisseur externe nécessaire. Voir §5.                                                                                                                                                            |
| Images                 | `sharp` (redimensionnement + WebP à l'envoi) ; stockage **local** en dev, **Supabase Storage** en production | Photos légères sur mobile ; un seul point d'entrée (`lib/storage`) qui choisit le stockage selon l'environnement.                                                                                                        |
| Tests                  | **Vitest** (logique métier) + **Playwright** (parcours navigateur, mobile et ordinateur)                     |                                                                                                                                                                                                                          |
| Qualité                | ESLint, Prettier, `tsc --noEmit`                                                                             |                                                                                                                                                                                                                          |

Écarté : un back-end séparé (Express/Nest) — inutile pour ce périmètre ; un CMS headless — moins de contrôle sur le stock par variante ; Supabase Auth — surdimensionné pour un seul admin et lie l'app au fournisseur.

## 2. Architecture générale

```mermaid
flowchart LR
  subgraph Navigateur
    V[Visiteur] -->|pages| PUB
    A[Admin] -->|pages| ADM
    CART[(Panier<br/>localStorage)]
  end

  subgraph "Next.js (serveur)"
    PUB["app/(shop)<br/>Accueil, Boutique, Produit,<br/>Panier, Récapitulatif"]
    ADM["app/admin<br/>Connexion, Tableau de bord,<br/>Produits, Couleurs/Tailles, Paramètres"]
    PROXY["proxy.ts<br/>redirection /admin → /admin/login"]
    AUTH["lib/auth<br/>sessions, requireAdmin()"]
    SRV["lib/server<br/>catalogue, stock, validation panier,<br/>produits, paramètres"]
    WA["lib/whatsapp<br/>message + lien wa.me"]
    STO["lib/storage<br/>local | Supabase"]
  end

  DB[(PostgreSQL)]
  IMG[(Images)]
  WHATS[WhatsApp]

  PUB --> SRV
  ADM --> AUTH --> SRV
  PROXY -.-> ADM
  SRV --> DB
  AUTH --> DB
  SRV --> STO --> IMG
  PUB --> WA -->|wa.me?text=…| WHATS
  PUB <--> CART
```

Séparation demandée :

| Couche             | Emplacement                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| Interface publique | `src/app/(shop)/…`, `src/components/shop/…`                                                                  |
| Back-office        | `src/app/admin/…`, `src/components/admin/…`                                                                  |
| Logique métier     | `src/lib/server/…` (serveur uniquement), `src/lib/*.ts` (fonctions pures partagées : prix, panier, WhatsApp) |
| Base de données    | `src/db/schema.ts`, `drizzle/` (migrations), `src/db/seed.ts`                                                |
| Authentification   | `src/lib/auth/…`, `src/proxy.ts`                                                                             |

Les modules serveur importent `server-only` : une importation accidentelle depuis le navigateur casse la compilation, ce qui empêche toute fuite de secret.

## 3. Base de données

```mermaid
erDiagram
  admins ||--o{ sessions : "ouvre"
  products ||--o{ product_variants : "décliné en"
  products ||--o{ product_images : "illustré par"
  colors ||--o{ product_variants : ""
  sizes  ||--o{ product_variants : ""
  colors |o--o{ product_images : "photo d'une couleur"

  admins {
    uuid id PK
    text email UK
    text password_hash
    int failed_attempts
    timestamptz locked_until
  }
  sessions {
    text id PK "SHA-256 du jeton"
    uuid admin_id FK
    timestamptz expires_at
  }
  products {
    uuid id PK
    text slug UK
    text name
    text description
    int price_cents
    enum status "draft | active | archived"
  }
  colors {
    uuid id PK
    text name UK
    text hex
    int sort_order
  }
  sizes {
    uuid id PK
    text label UK
    int sort_order
  }
  product_variants {
    uuid id PK
    uuid product_id FK
    uuid color_id FK
    uuid size_id FK
    int stock "CHECK >= 0"
  }
  product_images {
    uuid id PK
    uuid product_id FK
    uuid color_id FK "nullable"
    text storage_key
    text url
    int sort_order
  }
  settings {
    int id PK "toujours 1"
    text shop_name
    text whatsapp_number
    text instagram_handle
    text tagline
  }
```

Points clés :

- **Couleurs et tailles sont des tables**, pas du texte libre : une variante = (produit, couleur, taille) avec une contrainte d'unicité. Renommer « Noir » le renomme partout ; impossible d'avoir « noir » et « Noir ».
- **Le stock vit sur la variante** (`CHECK stock >= 0`). Une variante à 0 est affichée « épuisée ».
- **Prix en centimes entiers** (`2500` = 25 $) : aucun arrondi flottant dans les totaux.
- **Archivage** par `status = archived` : le produit disparaît de la boutique sans perdre ses données. La suppression définitive retire aussi ses variantes et images (cascade).
- Une couleur ou une taille utilisée par une variante **ne peut pas être supprimée** (`ON DELETE RESTRICT`) : l'admin reçoit un message clair.
- `settings` est une ligne unique (paramètres boutique, numéro WhatsApp).
- 8 tables au total, aucune table superflue (pas de table commandes : option A).

## 4. Routes

### Publiques

| Route             | Contenu                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| `/`               | Accueil animé au défilement : t-shirt qui se retourne, slogans, collection horizontale, zoom dos |
| `/boutique`       | Catalogue. Paramètres d'URL : `q` (recherche), `couleur`, `taille`, `dispo=1`                    |
| `/produit/[slug]` | Fiche produit : galerie, couleur → tailles disponibles, quantité plafonnée au stock              |
| `/panier`         | Panier : modifier les quantités, supprimer                                                       |
| `/commande`       | Récapitulatif vérifié par le serveur + infos de livraison facultatives + bouton WhatsApp         |
| `/media/[...key]` | Images en développement (stockage local)                                                         |

### Administration (toutes protégées côté serveur)

| Route                           | Contenu                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `/admin/login`                  | Connexion (seule page admin publique)                                         |
| `/admin`                        | Tableau de bord : produits actifs, ruptures, stocks faibles                   |
| `/admin/produits`               | Liste, filtres par statut                                                     |
| `/admin/produits/nouveau`       | Création                                                                      |
| `/admin/produits/modifier?id=…` | Modification : infos, prix, statut, photos, matrice couleur × taille du stock |
| `/admin/attributs`              | Couleurs (nom + pastille) et tailles (ordre)                                  |
| `/admin/parametres`             | Nom de la boutique, numéro WhatsApp, Instagram, accroche                      |

Les mutations passent par des **Server Actions** ; chacune appelle `requireAdmin()` avant toute lecture ou écriture.

## 5. Authentification

1. L'admin saisit e-mail + mot de passe sur `/admin/login`.
2. Le serveur compare au hachage **bcrypt** (coût 12). Après 5 échecs, le compte est verrouillé 15 minutes. Les messages d'erreur ne disent pas si l'e-mail existe.
3. En cas de succès : un jeton aléatoire de 32 octets est généré ; **seul son SHA-256 est stocké** en base (`sessions`), le jeton part dans un cookie `httpOnly`, `SameSite=Lax`, `Secure` en production, durée 7 jours.
4. **Trois niveaux de contrôle** :
   - `proxy.ts` : redirection rapide vers `/admin/login` si le cookie est absent (confort, pas sécurité) ;
   - le layout `/admin` vérifie la session **en base** avant tout rendu ;
   - chaque Server Action revérifie (`requireAdmin()`), car une action peut être appelée directement sans passer par la page.
5. Déconnexion : suppression de la session en base + du cookie.
6. Le premier compte admin est créé par une commande (`npm run admin:create`) — aucun mot de passe par défaut dans le code.

Secrets (URL de base, clé secrète Supabase `SUPABASE_SECRET_KEY`) : variables d'environnement serveur uniquement, jamais préfixées `NEXT_PUBLIC_` (un test e2e vérifie qu'aucun n'apparaît dans le JavaScript envoyé au navigateur).

En production, le site utilise un rôle Postgres dédié (`kopnostop_app`, lecture/écriture des tables de la boutique uniquement) et envoie les photos via la fonction Supabase `photos` (`supabase/functions/photos`), authentifiée par un secret partagé (`SUPABASE_PHOTO_FUNCTION_SECRET`) : ni le mot de passe principal de la base ni la clé secrète Supabase ne sont sur Vercel. `lib/storage` utilise directement `SUPABASE_SECRET_KEY` si elle est fournie. Détails : [DEPLOIEMENT.md](DEPLOIEMENT.md#accès-utilisés-par-le-site).

**RLS** : la migration `0001_rls.sql` active la Row Level Security sur les 8 tables, sans aucune politique. Le site, propriétaire des tables, n'est pas concerné ; l'API REST automatique de Supabase (clés publiques) ne peut ni lire ni écrire les données.

## 6. Parcours utilisateurs

```mermaid
sequenceDiagram
  actor C as Client
  participant S as Site
  participant SV as Serveur
  participant W as WhatsApp
  C->>S: Parcourt /boutique, ouvre une fiche
  S->>SV: Variantes + stock
  C->>S: Choisit couleur, taille, quantité (≤ stock)
  S->>S: Ajout au panier (navigateur)
  C->>S: /panier puis /commande
  S->>SV: Revalidation (prix, stock, produits archivés)
  SV-->>S: Panier corrigé + avertissements
  C->>S: Infos facultatives, « Commander sur WhatsApp »
  S->>W: wa.me/<numéro>?text=<message encodé>
  C->>W: Relit, modifie, envoie
```

Parcours admin : connexion → tableau de bord (ruptures visibles) → produit → ajuste le stock dans la matrice → enregistre. Après une vente confirmée sur WhatsApp, l'admin baisse le stock de la variante vendue.

## 7. Plan de développement

| Phase | Contenu                                                                                                              | Vérification                                             |
| ----- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| 3     | Projet Next.js, dépendances, Postgres local, Drizzle, ESLint/Prettier, variables d'environnement                     | `npm run dev`, `typecheck`, `lint`                       |
| 4–5   | Schéma + migration + données de démonstration ; accueil, boutique, fiche, panier, récapitulatif branchés sur la base | Rendu mobile et ordinateur, données issues de la base    |
| 6     | Connexion, protection, tableau de bord, produits, photos, variantes, stock, couleurs/tailles, paramètres             | Accès refusé sans session, actions refusées sans session |
| 7     | Message WhatsApp (accents, emojis, retours à la ligne, montants)                                                     | Tests unitaires d'encodage + ouverture réelle            |
| 8     | Tests unitaires + parcours Playwright, captures mobile/ordinateur                                                    | Tous verts                                               |
| 9     | Configuration production, documentation, guide admin, déploiement                                                    | Vérification en production                               |

## 8. Limite connue pour le déploiement

L'organisation Supabase connectée a déjà **2 projets actifs**, le maximum de l'offre gratuite. Un projet KOPNOSTOP nécessitera de mettre en pause un projet existant, de passer à une offre payante, ou d'utiliser un autre Postgres (Neon via Vercel, par exemple). La simulation tourne en local en attendant ; le code ne dépend que d'une `DATABASE_URL` Postgres standard. Procédure complète : [DEPLOIEMENT.md](DEPLOIEMENT.md).

## 9. Direction artistique, animations et images

**Couleurs et typographies** (`src/app/globals.css`). Fond noir `#0b0b0b` pour l'accueil, l'en-tête et le pied de page ; crème `#f3efe6` pour la boutique, la fiche produit, le panier et le récapitulatif. L'or (`gold-100` → `gold-700`) est réservé aux mots mis en valeur, aux prix et aux boutons d'action : dégradé métallique (`text-gold`) sur fond noir, or foncé lisible (`text-gold-ink`, contraste ≈ 5:1) sur fond crème. Titres en Geist, mots en or en Instrument Serif italique.

**Animations**

| Où                          | Effet                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------- |
| Accueil — ouverture         | Section épinglée : le t-shirt noir se retourne en t-shirt blanc, les lettres du nom s'écartent |
| Accueil — slogans           | Deux bandeaux croisés dont la vitesse et l'inclinaison suivent celles du défilement            |
| Accueil — collection        | Défilement vertical transformé en défilement horizontal, photos en parallaxe                   |
| Accueil — « Time is money » | Une fenêtre s'ouvre en plein écran sur le dos du t-shirt                                       |
| Accueil — manifeste, étapes | Mots qui s'allument un à un ; cartes qui s'empilent                                            |
| Boutique, fiche produit     | Cartes et photos qui montent à l'écran (CSS `animation-timeline: view()`, sans JavaScript)     |
| Partout                     | Fine ligne dorée de progression sous l'en-tête                                                 |

Garde-fous : seules `transform`, `opacity` et `clip-path` sont animées ; si l'appareil demande moins d'animations (`prefers-reduced-motion`), chaque section affiche une version fixe ; sans JavaScript, une feuille de style `<noscript>` révèle tout le contenu ; les entrées visibles au chargement sont en CSS pour ne pas attendre le JavaScript.

**Images**

- Chaque `<Image>` déclare `sizes` selon sa largeur réellement affichée : le navigateur télécharge la plus petite version nette pour l'écran (AVIF/WebP, qualité 75).
- Les photos produits sont stockées en WebP jusqu'à 2000 × 2500 px. Sur ordinateur, la loupe de la fiche produit charge la version haute définition (qualité 85) au premier survol seulement, et ne grossit jamais au-delà des pixels réels de la photo.
- Le back-office prévient si une photo envoyée fait moins de 1200 px de large.
- Les visuels fixes de l'accueil (`public/brand`) sont générés par `node scripts/brand-assets.mjs` à partir de `seed-assets/` : détourage du fond uni, export WebP.
