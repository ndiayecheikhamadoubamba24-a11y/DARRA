<p align="center"><img src="frontend/public/logo.png" width="120" alt="Daara Touba Tenerife"></p>

# Daara Touba Tenerife — plateforme vitrine et gestion des cotisations

Plateforme web du Daara Touba Tenerife (Îles Canaries, Espagne), conforme au cahier des charges v1.0 (décembre 2026).

- **Site vitrine public** : Accueil, À propos, Activités, Photos, Vidéos, Contact. Pensé d'abord pour le téléphone.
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

Aucune donnée de membre ou de cotisation n'est exposée par l'API publique (`/api/public/*`) — vérifié par les tests.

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

## Mise en production

1. **API** : hébergement PHP (VPS, Laravel Forge, Ploi…) avec PostgreSQL et HTTPS.
   - `.env` : `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://api.votre-domaine`, `FRONTEND_URL=https://votre-domaine`, base PostgreSQL, `ADMIN_PASSWORD` fort.
   - `composer install --no-dev -o && php artisan migrate --force --seed && php artisan storage:link && php artisan optimize`
2. **Interface** : `VITE_API_URL=https://api.votre-domaine npm run build`, puis publier `frontend/dist/` (Netlify, Vercel, ou le même serveur). Configurer la réécriture de toutes les routes vers `index.html`.
3. **Sauvegardes** : sauvegarde quotidienne de la base PostgreSQL (`pg_dump`) et du dossier `backend/storage/app`, conservées hors du serveur.
4. Changer le mot de passe administrateur à la première connexion (menu « Mon compte »).

## Évolutions prévues (version 2)
Rappels WhatsApp/SMS, paiement en ligne, espace personnel des membres, objectifs de collecte, version arabe et espagnole.

---
Réalisé par Cheickh Amadou Bamba Ndiaye — Génie Informatique, Dakar.
