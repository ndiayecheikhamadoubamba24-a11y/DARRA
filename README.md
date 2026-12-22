<p align="center"><img src="frontend/public/logo.png" width="120" alt="Daara Touba Tenerife"></p>

# Daara Touba Tenerife — plateforme vitrine et gestion des cotisations

Plateforme web du Daara Touba Tenerife (Dakar, Sénégal), conforme au cahier des charges v1.0 (décembre 2026).

- **Site vitrine public** : Accueil, Qui sommes-nous (histoire, valeurs et présentation du bureau), Activités, Photos, Vidéos, Contact. Pensé d'abord pour le téléphone, aux couleurs du Sénégal.
- **Publications avec photos et vidéos** : chaque actualité ou activité peut avoir une image de couverture, une galerie de photos et des vidéos de la vidéothèque.
- **Images envoyées depuis l'administration** : logo, grande image de l'accueil, image de « Qui sommes-nous », photos du bureau, albums photos et images des publications. Sans image, le site garde son style vert et or.
- **Montants en francs CFA** (sans centimes), devise modifiable dans les Paramètres.
- **Espace des responsables** (protégé) : membres, cotisations, publications, comptes et paramètres.

| Dossier | Contenu |
|---|---|
| `backend/` | API **Laravel 13** (PHP 8.3), PostgreSQL en production, Sanctum pour l'authentification |
| `frontend/` | Interface **React 19 + TypeScript** (Vite) |

## Fonctionnalités

### Cotisations (cœur du projet)
- Inscription des membres (nom, prénom, téléphone, adresse, date d'inscription, photo privée facultative).
- Recherche instantanée par nom ou numéro de téléphone.
- **Fiche membre** : tous les versements du plus récent au plus ancien, total cotisé, total par année.
- Enregistrement d'un paiement : montant, date, période (AAAA-MM), mode (espèces, virement, mobile money), note.
- Statut automatique par période : **à jour**, **en retard**, **inactif** (selon la cotisation mensuelle définie dans les paramètres).
- **Historique inaltérable** : un paiement n'est jamais supprimé. Il peut être *corrigé* (motif obligatoire, ancienne et nouvelle valeur conservées) ou *annulé* (reste visible, barré, avec motif, date et auteur).
- **Reçu PDF** numéroté (`DTT-2026-00001`) pour chaque paiement.
- **Export Excel** : membres et statut, versements de l'année, récapitulatif membre × mois.
- **Tableau de bord** : collecté ce mois / cette année / depuis le début, membres à jour et en retard, évolution sur 12 mois, derniers paiements.
- **Journal d'audit** de toutes les actions importantes.

### Rappels WhatsApp (V2)
- Page **Rappels WhatsApp** : liste des membres en retard pour un mois, avec le message déjà rédigé
  (prénom, période et **montant restant dû**).
- **Mode « lien »** (sans configuration, gratuit) : bouton « Ouvrir WhatsApp » qui ouvre la conversation
  avec le message prêt ; le responsable n'a plus qu'à appuyer sur Envoyer. Chaque ouverture est notée.
- **Mode automatique** (API WhatsApp Cloud de Meta) : envoi groupé en un clic, et envoi **mensuel automatique**
  le jour choisi (une seule relance automatique par membre et par mois).
- Consentement : chaque membre peut refuser les rappels (case dans sa fiche). Les membres sans numéro valide sont signalés.
- Message, jour d'envoi et indicatif par défaut (221 = Sénégal) se règlent dans **Paramètres**.
- Historique complet des rappels (date, mode, statut, erreur éventuelle, auteur).

### Publications
- Actualités et activités (date, lieu, image), avec **prévisualisation**, **brouillon** et **publication programmée**.
- Albums photos par événement (envoi multiple, légendes, visionneuse plein écran).
- Vidéos par lien YouTube ou fichier.
- Messages reçus via le formulaire de contact (avec protection anti-robots).

### Rôles
| Rôle | Accès |
|---|---|
| Administrateur principal (`admin`) | Tout, y compris comptes, paramètres et journal d'audit |
| Trésorier (`tresorier`) | Membres et paiements |
| Éditeur (`editeur`) | Actualités, activités, photos, vidéos, messages |
| Membre (`membre`) | Son espace personnel seulement : ses cotisations et ses reçus. Aucun accès à l'administration |

Aucune donnée de membre ou de cotisation n'est exposée par l'API publique (`/api/public/*`) — vérifié par les tests.

### Adhésion et espace membre
1. Le bouton « Se connecter » ouvre `/connexion` : se connecter avec son compte, ou « Faire partie du Daara » (`/adhesion`).
   Le formulaire contient un petit QCM ; ses questions se modifient dans « Demandes d'adhésion » → « Modifier les questions ».
2. La demande arrive dans « Demandes d'adhésion » (administrateur principal). Aucun compte n'existe avant l'acceptation.
3. En acceptant, l'administrateur crée la fiche membre ou relie la demande à une fiche existante, ce qui garde l'historique des cotisations.
4. Le membre se connecte avec l'e-mail et le mot de passe choisis dans sa demande et arrive sur `/mon-espace`.

La personne est prévenue par e-mail si l'envoi est configuré ; un bouton WhatsApp avec le message prêt est aussi proposé.

## Installation en local

Prérequis : PHP 8.3+ (extensions `pdo_pgsql` ou `pdo_sqlite`, `gd`, `zip`, `mbstring`), Composer, Node 20+.

```bash
# 1. API
cd backend
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite        # ou configurer PostgreSQL dans .env (voir docker-compose.yml)
php artisan migrate --seed            # crée le compte administrateur et les paramètres par défaut
php artisan storage:link
php artisan serve                     # http://localhost:8000

# 2. Interface (dans un second terminal)
cd frontend
npm install
npm run dev                           # http://localhost:5173
```

Le compte administrateur est créé avec `ADMIN_EMAIL` / `ADMIN_PASSWORD` du fichier `.env`. Si `ADMIN_PASSWORD` est vide, un mot de passe aléatoire est affiché une seule fois dans la console.

### Mot de passe oublié

Sur la page de connexion, le lien « Mot de passe oublié ? » envoie un e-mail avec un lien valable 1 heure et utilisable une seule fois. Après le changement, toutes les connexions ouvertes du compte sont fermées.

Pour que les e-mails partent vraiment, renseignez dans `.env` le serveur d'envoi (celui de l'hébergeur ou d'un service comme Brevo) :

```
MAIL_MAILER=smtp
MAIL_HOST=…
MAIL_PORT=587
MAIL_USERNAME=…
MAIL_PASSWORD=…
MAIL_FROM_ADDRESS=contact@votre-domaine
MAIL_FROM_NAME="Daara Touba Tenerife"
FRONTEND_URL=https://votre-domaine
```

`FRONTEND_URL` sert à construire le lien de l'e-mail. En local (`MAIL_MAILER=log`), l'e-mail est écrit dans `backend/storage/logs/laravel.log`.

**Données de démonstration** (12 membres fictifs, paiements, publications) — jamais en production :

```bash
php artisan migrate:fresh --seed --seeder=DemoSeeder
```

### PostgreSQL avec Docker

```bash
docker compose up -d
```

Puis dans `backend/.env` : `DB_CONNECTION=pgsql`, `DB_DATABASE=daara`, `DB_USERNAME=daara`, `DB_PASSWORD=daara`.

## Tests

```bash
cd backend && php artisan test
cd frontend && npm run build
```

Les tests couvrent : connexion et rôles, historique et totaux, statuts à jour / en retard, correction tracée, interdiction de supprimer un paiement, annulation, reçu PDF, export Excel, absence de données privées sur l'API publique, brouillons invisibles, formulaire de contact.

## Configurer l'envoi automatique WhatsApp (facultatif)

Sans configuration, les rappels fonctionnent en mode « lien ». Pour l'envoi automatique :

1. Créer un compte **WhatsApp Business Platform** sur [developers.facebook.com](https://developers.facebook.com)
   (application de type Business, produit WhatsApp) et y enregistrer un numéro dédié au Daara.
2. Créer un **modèle de message** (catégorie *Utilitaire*, langue *français*) nommé `rappel_cotisation`, par exemple :
   > Assalamou alaykoum {{1}}, petit rappel du Daara Touba Tenerife : votre cotisation de {{2}} ({{3}}) n'a pas encore été enregistrée. Si vous avez déjà payé, merci de ne pas tenir compte de ce message.

   `{{1}}` = prénom, `{{2}}` = période, `{{3}}` = montant. WhatsApp impose un modèle approuvé pour écrire en premier à quelqu'un ;
   le texte libre des paramètres ne sert qu'au mode « lien ».
3. Dans `backend/.env` : `WHATSAPP_TOKEN` (jeton d'accès permanent d'un utilisateur système), `WHATSAPP_PHONE_NUMBER_ID`,
   `WHATSAPP_TEMPLATE=rappel_cotisation`, `WHATSAPP_TEMPLATE_LANG=fr`.
4. Ajouter le planificateur Laravel au cron du serveur :
   `* * * * * cd /chemin/vers/backend && php artisan schedule:run >> /dev/null 2>&1`
5. Activer « Envoi automatique » dans Paramètres et choisir le jour du mois.

Tester sans rien envoyer : `php artisan daara:rappels --force --dry-run`.
Les conversations initiées par l'entreprise sont facturées par Meta selon le pays du destinataire.

## Version de démonstration (Netlify, gratuite)

Une démo complète tourne **sans serveur**, entièrement dans le navigateur, avec des données fictives
(14 membres, paiements, actualités, albums). Les visiteurs entrent dans l'espace des responsables en un clic
(responsable, trésorier ou éditeur). Rien n'est envoyé à un serveur : les essais restent dans le navigateur du visiteur jusqu'à « Réinitialiser la démo ».

```bash
cd frontend
npm run build:demo        # produit le dossier frontend/dist-demo
```

Mise en ligne : créer un compte gratuit sur [netlify.com](https://app.netlify.com/drop), puis glisser-déposer
le dossier `dist-demo` sur la page « Netlify Drop ». Le fichier `frontend/netlify.toml` permet aussi un déploiement
automatique depuis GitHub (dossier de base : `frontend`).

Différences avec la vraie plateforme : le reçu s'ouvre en page HTML (au lieu d'un PDF), l'export est un fichier CSV
(au lieu d'Excel), les rappels WhatsApp ne ciblent aucun numéro, et les vidéos s'ajoutent par lien YouTube (pas d'envoi de fichier vidéo).

## Mise en production

1. **API** : hébergement PHP (VPS, Laravel Forge, Ploi…) avec PostgreSQL et HTTPS.
   - `.env` : `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://api.votre-domaine`, `FRONTEND_URL=https://votre-domaine`, base PostgreSQL, `ADMIN_PASSWORD` fort.
   - `composer install --no-dev -o && php artisan migrate --force --seed && php artisan storage:link && php artisan optimize`
2. **Interface** : `VITE_API_URL=https://api.votre-domaine npm run build`, puis publier `frontend/dist/` (Netlify, Vercel, ou le même serveur). Configurer la réécriture de toutes les routes vers `index.html`.
3. **Sauvegardes** : sauvegarde quotidienne de la base PostgreSQL (`pg_dump`) et du dossier `backend/storage/app`, conservées hors du serveur.
4. Changer le mot de passe administrateur à la première connexion (menu « Mon compte »).

## Évolutions prévues
Rappels par SMS, paiement en ligne, espace personnel des membres, objectifs de collecte, version arabe et espagnole.

---
Réalisé par Cheickh Amadou Bamba Ndiaye — Génie Informatique, Dakar.

## Accueil en 3D

- La mosquée de l'accueil est une vraie scène 3D (`frontend/src/three/mosque.ts`, bibliothèque Three.js), chargée à part. Une image fixe (`public/3d/mosquee.webp`) s'affiche en attendant, ou si l'appareil ne gère pas la 3D. L'animation s'arrête quand la scène n'est pas à l'écran.
- Les dessins des activités et les lanternes (`public/3d/*.webp`) sont des images produites par `frontend/src/three/objects.ts` (`renderObjects`). Une photo envoyée dans l'administration remplace le dessin.
- « Nos activités », la citation, le slogan et les textes se modifient dans l'espace des responsables.
- En développement, si le port 8000 est déjà pris : `php artisan serve --port=8010` et `API_PROXY=http://localhost:8010` dans `frontend/.env.local`.

## Logo

Le dessin d'origine est `frontend/design/logo.svg` (version image en grand : `logo-1024.png`). Les fichiers utilisés par défaut sont `frontend/public/logo.png` et `backend/public/logo.png` ; un logo envoyé dans « Paramètres du site » les remplace sur le site et sur les reçus.
