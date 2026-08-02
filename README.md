# NXGen-Airport - Smart Crowd Management PoC

NXGen-Airport est un Proof of Concept (PoC) de supervision de foule en temps réel pour les infrastructures aéroportuaires. Il combine l'intelligence artificielle (Computer Vision) et les technologies web modernes pour modéliser, visualiser et prédire les flux de passagers.

![NXGen-Airport Dashboard](https://img.shields.io/badge/Status-PoC_Active-success) ![React](https://img.shields.io/badge/Frontend-React_19-blue) ![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688) ![YOLOv8](https://img.shields.io/badge/IA-YOLOv8_Nano-yellow)

## 🌟 Fonctionnalités Principales

* **Computer Vision en Temps Réel** : Utilisation d'Ultralytics YOLOv8 (modèle nano) pour détecter et compter les personnes dans un flux vidéo.
* **Privacy by Design** : Seules des boîtes englobantes anonymisées sont extraites et diffusées (pas de reconnaissance faciale).
* **Streaming Vidéo MJPEG** : Rediffusion fluide et légère du flux vidéo analysé directement dans l'interface web.
* **Architecture Topologique "KISS"** : Le système simule intelligemment les transferts de foule à travers 4 zones (Entrée, Sécurité, Hall C, Portes) en se basant sur le flux vidéo agissant comme "source de vérité unique".
* **Prédictions Mathématiques** : Algorithme de projection asymptotique amortie pour anticiper l'affluence sur 15 minutes sans risque de dérive mathématique.
* **Dashboard Dynamique** : Interface React avec mode sombre, carte de déploiement interactive, et graphiques de données complexes via Recharts (Micro-évolution, Pressions, Macro-prédiction).

## 🛠️ Stack Technique

* **IA & Vision** : Python 3, OpenCV (`cv2`), Ultralytics YOLOv8.
* **Backend** : FastAPI, Uvicorn, WebSockets.
* **Frontend** : React 19, Vite, Tailwind CSS v4, Recharts.
* **Orchestration** : Node.js (`concurrently` via `package.json` racine) et Batch Scripting interactif.

## 📁 Architecture du Projet

```text
nxgen-airport/
├── data/                   # Contient le modèle IA (yolov8n.pt)
├── input_streams/          # Dossier "Drag & Drop" pour vos fichiers vidéos (.mp4)
├── nxgen-frontend/         # Application React (Vite + Tailwind v4)
├── main.py                 # Serveur backend FastAPI (Modèle topologique & WebSockets)
├── vision_manager.py       # Script d'analyse IA et d'envoi MJPEG
├── start.bat               # Lanceur interactif unifié
├── package.json            # Configuration "concurrently" pour tout lancer d'un coup
└── README.md
```

## 🚀 Installation & Lancement

Le projet a été conçu pour être extrêmement simple à lancer via un gestionnaire automatisé.

### Prérequis
* **Node.js** (v18+ recommandé)
* **Python** (v3.10+ avec un environnement virtuel configuré `.venv`)

### Démarrage
1. Double-cliquez sur le fichier **`start.bat`** à la racine du projet.
2. Un menu interactif s'affiche.
3. Tapez **`1`** (Démarrer le système). 
   * *Si c'est le premier lancement, le script téléchargera automatiquement toutes les dépendances Node (`node_modules`) requises.*
4. Le Backend, le Frontend et le script Vision se lanceront simultanément dans un seul terminal propre.
5. Ouvrez votre navigateur sur `http://localhost:5173`.

### Utilisation (Drag & Drop)
Le système fonctionne en mode "Plug and Play" :
1. Prenez n'importe quel fichier vidéo `.mp4` montrant une foule.
2. Glissez-le dans le dossier **`input_streams/`**.
3. Le système détecte la vidéo, lance l'IA, s'ancre mathématiquement au "Hall Central" et diffuse le tout sur le Dashboard en direct !

## 🧹 Nettoyage pour le Partage

Si vous devez partager ce projet (par clé USB ou Git), vous pouvez utiliser le lanceur pour le purger de tous ses fichiers lourds générés :
1. Lancez `start.bat`.
2. Tapez **`2`** (Nettoyer le projet).
3. Le script supprimera les dossiers `node_modules` et `dist`, allégeant le projet à quelques Mégaoctets (hors vidéos).