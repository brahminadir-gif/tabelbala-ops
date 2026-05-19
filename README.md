# Tabelbala OPS 🔆
**Application de gestion opérationnelle — Centrale Sonelgaz Tabelbala**

> Sonelgaz PE / DRPO / Unité Béchar / Service Tabelbala TAB1+TAB2  
> Chef d'Établissement : BRAHMI Nadir

---

## 📦 Modules inclus

| Module | Description |
|--------|-------------|
| 📊 Tableau de bord | KPI temps réel, alertes critiques, rotation équipes |
| 📋 Interventions | Fiches d'intervention avec affectation automatique |
| 📅 Planning | Tâches quotidiennes & hebdomadaires + rotation |
| 👥 Équipes | Gestion des 3 équipes A/B/C + direction + HSE |
| 🛡️ HSE | Checklist 4 étapes (EPI → Risques → Validation) |
| 🌐 Organigramme | Vue interactive de l'organigramme |
| 📄 Export PDF | Fiche d'intervention au format A4 |

---

## 🚀 Déploiement rapide (30 minutes)

### ÉTAPE 1 — Créer le projet Supabase

1. Aller sur [supabase.com](https://supabase.com) → **Start your project**
2. Créer un compte gratuit (ou se connecter)
3. Cliquer **New project**
   - Name: `tabelbala-ops`
   - Password: choisir un mot de passe fort
   - Region: **EU West** (Frankfurt, plus proche)
4. Attendre la création (~2 min)
5. Aller dans **SQL Editor** (menu gauche)
6. Coller le contenu du fichier `supabase/schema.sql` et cliquer **Run**
7. Aller dans **Project Settings → API**
8. Copier :
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`

### ÉTAPE 2 — Déployer sur Vercel

1. Aller sur [vercel.com](https://vercel.com) → **Sign up** (avec GitHub recommandé)
2. Cliquer **New Project** → **Import Git Repository**
   - Ou utiliser **Vercel CLI** : `npx vercel deploy`
3. Si upload manuel : zipper le dossier `tabelbala-ops`, déposer sur Vercel
4. Dans **Environment Variables**, ajouter :
   ```
   VITE_SUPABASE_URL     = https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY = eyJhbGciOi...
   ```
5. Cliquer **Deploy** → attendre ~2 min
6. Votre application est en ligne ! 🎉

### ÉTAPE 3 — Installer comme app mobile (PWA)

**Sur Android Chrome :**
1. Ouvrir l'URL Vercel dans Chrome
2. Menu (3 points) → **"Ajouter à l'écran d'accueil"**
3. L'app s'installe comme une app native

**Sur iOS Safari :**
1. Ouvrir l'URL dans Safari
2. Partager → **"Sur l'écran d'accueil"**

---

## 🔧 Développement local

```bash
# Prérequis : Node.js 18+

# 1. Installer les dépendances
npm install

# 2. Configurer l'environnement
cp .env.example .env
# Éditer .env avec vos clés Supabase

# 3. Lancer en développement
npm run dev

# 4. Build de production
npm run build

# 5. Prévisualiser le build
npm run preview
```

---

## 📁 Structure du projet

```
tabelbala-ops/
├── src/
│   ├── data/data.js          ← Organigramme, équipements, tâches (62 personnels)
│   ├── lib/
│   │   ├── supabase.js       ← Client DB + fallback offline
│   │   └── offline.js        ← IndexedDB (Dexie)
│   ├── components/
│   │   └── Layout.jsx        ← Navigation sidebar/mobile
│   └── pages/
│       ├── Dashboard.jsx     ← Tableau de bord
│       ├── Interventions.jsx ← Liste des interventions
│       ├── NouvelleIntervention.jsx
│       ├── InterventionDetail.jsx ← Détail + export PDF
│       ├── Planning.jsx      ← Tâches jour/semaine/rotation
│       ├── Equipes.jsx       ← Gestion équipes
│       ├── HSE.jsx           ← Module HSE 4 étapes
│       └── Organigramme.jsx  ← Organigramme interactif
├── supabase/
│   └── schema.sql            ← Schéma base de données
├── .env.example              ← Modèle variables d'environnement
├── vercel.json               ← Config déploiement Vercel
└── README.md
```

---

## 👥 Personnel intégré (18 nominatifs)

| Catégorie | Personnel |
|-----------|-----------|
| Direction | BRAHMI Nadir (Chef Centrale), FEDLAOUI Mhamed (Chef Maintenance) |
| Chefs équipe | ZEKRAOUI Ahmed (A), NESSIRI Elaid (B), FEDLAOUI Abderrahmane (C) |
| Techniciens | MERZAK Brahim (A), CHIKHAOUI Mohamed (B), HAMIDI Zakaria (C) |
| Agents A | TOUHAMI Mejdoub, BOUAMEUR Mounir |
| Agents B | OULEDBENSAID Slimane, REZOUGUI Brahim |
| Agents C | REZOUGUI Mostafa, MAACHE Hemza, FELKAT Kadour |
| HSE | BOUDOUAYA Belkacem, YAHIAOUI Mebrouk, YAHIAOUI Mohamed |

---

## 🔄 Rotation équipes (3 semaines)

| Semaine | Équipe A | Équipe B | Équipe C |
|---------|----------|----------|----------|
| 1 | G01–G06 (Cat C18) | GE (V8/V12/V16) | HT/Skid/Locaux |
| 2 | HT/Skid/Locaux | G01–G06 (Cat C18) | GE (V8/V12/V16) |
| 3 | GE (V8/V12/V16) | HT/Skid/Locaux | G01–G06 (Cat C18) |

---

## 📱 Fonctionnement hors ligne

L'application fonctionne **sans connexion internet** grâce à :
- **Service Worker** (PWA) : mise en cache des ressources
- **IndexedDB** (Dexie) : stockage local des données
- **Synchronisation automatique** : dès le retour en ligne, les données hors ligne sont envoyées à Supabase

---

## 🛠️ Technologies

| Stack | Version |
|-------|---------|
| React | 18.3 |
| Vite  | 5.3 |
| Tailwind CSS | 3.4 |
| Supabase JS | 2.44 |
| React Router | 6.26 |
| Dexie (IndexedDB) | 3.2 |
| jsPDF + html2canvas | 2.5 / 1.4 |
| Lucide React | 0.400 |

---

*Application développée pour la Centrale Tabelbala — Sonelgaz*  
*Version 1.0.0 — 2026*
