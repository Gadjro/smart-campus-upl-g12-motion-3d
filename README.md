# Smart Campus UPL · Groupe 12 — Motion Design 3D Studio & Labo Interactif

> **Auteurs :** DJAKO GADJRO MARC ANDRE & TARNAGDA MARIAM  
> **Établissement :** UTT LOKO — Licence 3 Réseaux & Télécommunications  
> **Sujet :** Supervision Réseau NOC (Zabbix 7.0 LTS, GNS3 & Bot Telegram Temps Réel)

## Deux modes dans une même interface web
1. **Film Motion 3D (2 min 30 — 150 s, 60 fps, 1920×1080)**  
   Rendu hybride **Three.js 3D PBR** (baie NOC, `CORE-A`, `CORE-B`, `SW-VLAN150`, fibres optiques lumineuses, smartphone Telegram) + **Canvas 2D vectoriel décomposé** (dashboard Zabbix 7.0 LTS, jauge SLA 99,9 %, UI Telegram Minimaliste Éditorial). Architecture strictement déterministe `renderAt(t)`.
2. **Labo Pratique Interactif 3D**  
   Cliquez directement sur **`CORE-A`**, **`CORE-B`**, **`SW-VLAN150`** ou **un câble fibre 3D** pour provoquer/réparer une coupure en direct : la topologie 3D, la console d'alertes Zabbix 7.0 et le smartphone Telegram réagissent simultanément. Bascule possible entre **Simulation autonome** et **Connexion réelle** (`Zabbix localhost:8088` + `GNS3 localhost:3080` via proxy sécurisé).

## Commandes
```bash
npm install         # Installe Three.js localement
npm run dev         # Démarre le studio sur http://127.0.0.1:5180
npm run voices      # Génère voix par beat (Gemini TTS → edge-tts → timeline.json)
npm run mix         # Génère public/audio/mix.wav (musique Cmaj7-Am7-Fmaj7-G + SFX + ducking)
npm run subs        # Génère public/subtitles/fr.srt et fr.vtt
npm run qa          # Contrôle qualité automatisé (determinisme, FPS, captures Chromium)
npm run export      # Export video_16x9.mp4 via Chromium + FFmpeg (sinon recorder navigateur)
npm run assets:3d   # Optionnel : génère public/models/*.glb via Blender headless
```

## Raccourcis lecteur
- **Espace** : Lecture / Pause
- **← / →** : ±5 secondes
- **S** : Afficher / masquer les sous-titres

## Sécurité
Aucune clé API ni mot de passe réel n'est stocké dans le code ou dans Git. Le fichier `.env` est bloqué par `serve.mjs` et exclu par `.gitignore`.
