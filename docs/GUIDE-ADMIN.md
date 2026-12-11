# Guide du back-office KOPNOSTOP

Ce guide explique comment gérer la boutique au quotidien : produits, photos, stock, couleurs et tailles, numéro WhatsApp. Aucune connaissance technique n'est nécessaire. Le back-office fonctionne aussi bien sur téléphone que sur ordinateur.

---

## Comment marche une commande

1. Le client choisit ses T-shirts (couleur, taille, quantité) et les met dans son panier.
2. Sur la page **Commande**, il peut ajouter ses informations de livraison (facultatives), puis appuie sur **Commander sur WhatsApp**.
3. WhatsApp s'ouvre avec un message déjà rédigé, envoyé à **votre** numéro. Le client peut encore le modifier avant de l'envoyer.
4. Vous recevez le message, vous confirmez avec le client la disponibilité, les frais de livraison et le paiement.
5. **Une fois la vente confirmée, vous baissez le stock dans le back-office** (voir « Après une vente »).

Le site n'enregistre pas les commandes et n'encaisse aucun paiement : tout se règle sur WhatsApp.

Exemple de message reçu :

```
Bonjour KOPNOSTOP, je souhaite passer commande :

*1. Classic Chrome*
Couleur : Noir | Taille : M
Quantité : 2 x 25 $ = 50 $

*Total : 50 $* (2 articles, hors livraison)

*Livraison*
Nom : Jean
Ville : Kinshasa

Frais de livraison à confirmer. Commande sous réserve de disponibilité.
```

---

## Se connecter

- Adresse : **votre-site/admin** (par exemple `https://kopnostop.vercel.app/admin`).
- Saisissez votre e-mail et votre mot de passe.
- Après **5 erreurs de mot de passe**, le compte est bloqué **15 minutes**. C'est une protection contre les tentatives d'intrusion : patientez, puis réessayez.
- Vous restez connecté 7 jours sur le même appareil. Sur un appareil partagé, cliquez sur **Déconnexion** en haut à droite.
- Pour changer de mot de passe, il n'y a pas encore de bouton dans le back-office : la personne qui gère l'installation lance la commande `npm run admin:create` (voir le guide de déploiement).

## Première chose à faire : le numéro WhatsApp

Menu **Paramètres** (« Réglages » sur téléphone) :

1. **Numéro WhatsApp de réception des commandes** : saisissez le numéro **avec l'indicatif du pays**, par exemple `+243 81 234 5678`. Les espaces sont acceptés. Un numéro local commençant par 0 est refusé.
2. Cliquez **Enregistrer**, puis **Tester le lien** : WhatsApp doit s'ouvrir sur ce numéro.

Tant qu'aucun numéro n'est enregistré, le tableau de bord affiche un avertissement et les clients ne voient **pas** de bouton « Commander sur WhatsApp ». Le site affiche à la place un message clair et propose de copier la commande.

Sur la même page :

- **Nom de la boutique** : utilisé dans le message WhatsApp (« Bonjour KOPNOSTOP… »).
- **Compte Instagram** : affiché dans le menu et en bas de page. Laissez vide pour le masquer.
- **Accroche** : la phrase affichée sur l'accueil et en bas de page.

## Ajouter un produit

Menu **Produits → Nouveau produit**. La création se fait en 4 étapes.

### 1. Les informations

- **Nom du produit** : par exemple « Classic Chrome ».
- **Prix (USD)** : `25` ou `24,99`. Le prix est le même pour toutes les tailles et couleurs.
- **Adresse de la page** : remplie automatiquement à partir du nom. Elle donne le lien du produit (`/produit/classic-chrome`). Évitez de la modifier une fois le produit partagé, sinon les anciens liens ne marcheront plus.
- **Description** : laissez une ligne vide pour créer un nouveau paragraphe.
- Cliquez **Créer le produit**. Il est créé en **brouillon** : invisible pour les clients.

### 2. Le stock par couleur et taille

Dans le bloc **Stock** :

1. Cochez les **couleurs proposées** et les **tailles proposées** pour ce produit.
2. Un tableau apparaît : saisissez le nombre de pièces pour chaque combinaison couleur × taille. Mettez `0` si une combinaison est épuisée.
3. Cliquez **Enregistrer le stock**.

Dans la boutique, une taille à 0 apparaît barrée et ne peut pas être choisie. Quand il reste 3 pièces ou moins, le client voit « Plus que N en stock ».

### 3. Les photos

Dans le bloc **Photos** :

1. Choisissez d'abord **Couleur des nouvelles photos**, par exemple « Noir » si vous envoyez les photos du T-shirt noir, ou « Toutes couleurs ».
2. Cliquez **Ajouter des photos** et sélectionnez une ou plusieurs images (JPEG, PNG, WebP ou HEIC, celles de l'iPhone).
3. Les photos sont automatiquement redimensionnées et allégées.

Ensuite :

- La **première photo** est la photo principale, utilisée dans la boutique. Sur ordinateur, la deuxième s'affiche au survol.
- Les flèches **← →** changent l'ordre.
- Le menu sous chaque photo change sa couleur. Quand le client choisit « Blanc », il voit les photos associées au blanc (et celles « Toutes couleurs »).
- **Supprimer** retire la photo définitivement.

Conseil : des photos verticales (format portrait 4:5, idéalement 2000 × 2500 px) sur fond uni rendent le mieux. En dessous de 1200 px de large, le back-office affiche un avertissement : la photo risquerait d'être floue en grand (ordinateur, loupe de la fiche produit).

### 4. La mise en ligne

Dans le bloc **Publication**, cliquez **Mettre en ligne**. Le produit apparaît **immédiatement** dans la boutique.

## Après une vente : baisser le stock

Le site ne connaît pas vos ventes WhatsApp. Après chaque vente confirmée :

1. **Produits** → ouvrez le produit vendu.
2. Dans le tableau du stock, baissez le nombre de la couleur et de la taille vendues.
3. **Enregistrer le stock**. Les clients voient le nouveau stock tout de suite.

Le **tableau de bord** liste les variantes à surveiller : 2 pièces ou moins, ou épuisées.

## Modifier, archiver ou supprimer un produit

- **Modifier** : ouvrez le produit, changez ce que vous voulez, puis **Enregistrer** dans le bloc concerné.
- **Archiver (retirer de la boutique)** : le produit disparaît de la boutique, mais rien n'est effacé. Utile pour une pièce en rupture longue ou une collection terminée. Vous pouvez le **restaurer en brouillon** puis le remettre en ligne plus tard.
- **Supprimer définitivement** : efface le produit, son stock et ses photos. Il faut taper `SUPPRIMER` pour confirmer. **C'est irréversible** : en cas de doute, archivez.

Les onglets **En ligne / Brouillons / Archivés** de la liste des produits permettent de les retrouver.

## Couleurs et tailles

Menu **Couleurs & tailles** :

- **Ajouter une couleur** : choisissez la teinte (utilisée pour la pastille affichée au client) et un nom (« Gris chiné »).
- **Ajouter une taille** : par exemple « 3XL ». Le champ **Ordre** définit l'ordre d'affichage (S avant M avant L…).
- Renommer une couleur ou une taille la renomme partout.
- Une couleur ou une taille **utilisée par un produit** ne peut pas être supprimée. Retirez-la d'abord du stock des produits concernés.

## Questions fréquentes

**Un produit affiche « Épuisé » alors que j'ai du stock.**
Vérifiez le tableau du stock du produit : toutes les cases sont peut-être à 0, ou le stock n'a pas été enregistré (bouton **Enregistrer le stock**).

**Un produit n'apparaît pas dans la boutique.**
Il est sans doute en **brouillon** ou **archivé** : ouvrez-le et cliquez **Mettre en ligne**.

**Une photo est refusée.**
Formats acceptés : JPEG, PNG, WebP, HEIC. Les très grosses photos sont réduites automatiquement avant l'envoi. Si l'erreur persiste, réessayez avec une capture ou une photo plus légère.

**Un client dit que le bouton WhatsApp ne s'ouvre pas.**
Sur la page de commande, il peut appuyer sur **Copier le message** puis le coller dans WhatsApp. Vérifiez aussi que votre numéro est bien enregistré dans **Paramètres**, avec l'indicatif.

**Le client a modifié le message ou le prix.**
Le message est modifiable par le client avant l'envoi. Vérifiez toujours les prix et le stock dans le back-office avant de confirmer une commande.
