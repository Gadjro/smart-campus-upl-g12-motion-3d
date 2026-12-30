# Direction Artistique & Spécification Motion — `STYLE.md`

**Projet :** Smart Campus UPL (UTT LOKO) — Groupe 12 : Supervision NOC Zabbix 7.0 LTS, GNS3 & Bot Telegram  
**Auteurs :** DJAKO GADJRO MARC ANDRE & TARNAGDA MARIAM  
**Référence visuelle :** Minimaliste Éditorial Tech 2025 (Apple Keynote · Stripe · Linear · `prompt-motion.com` Opus 5.5)

## 1. Palette stricte (3 couleurs douces uniquement)
| Rôle | Valeur | Usage |
|---|---|---|
| Fond principal | `#FFFFFF` / Slate glacé `#F8FAFC` | Arrière-plan clair pur, cartes verre dépoli, bordure `1px #E2E8F0`, ombre douce `rgba(15, 23, 42, 0.06)` |
| Primaire (Architecture & Réseau) | `#1E3A8A` → `#2563EB` | Titres clés, structures 3D métalliques/verre, flux réseau, kickers, liserés de transition |
| État (Vie & Temps réel) | Émeraude `#10B981` | Tout ce qui est **EN LIGNE (UP)**, LEDs actives, SLA validé, fibres optiques nominales |
| État incident (ponctuel) | Corail `#EF4444` | **Uniquement** lors de la démonstration de coupure (Scène 8) et des pannes provoquées en mode Labo 3D |
| Texte neutre | `#0F172A` / `#475569` | Titres principaux (contraste > 15:1), sous-titres & labels techniques (contraste > 6:1) |

*Zéro couleur criarde, zéro dessin enfantin, zéro capture brute figée, zéro emoji.*

## 2. Typographie cinétique
- **Titres :** `Plus Jakarta Sans`, `Inter`, sans-serif — graisse `800`, taille `72–84 px` (canvas 1920×1080), tracking `-0.03em`, max 6 mots/ligne.
- **Corps / Sous-titres :** `Inter`, graisse `500`, `26–30 px`.
- **Technique (IP, VLAN, SLA, CLI) :** `JetBrains Mono`, graisse `600`, `16–22 px`.
- **Révélation :** mot par mot (`easeOutExpo`, `+14 px → 0`, opacité `0 → 1`), maintien lisible ≥ 2 s complètes.
- **Zones de sécurité :** marge 5 % (96 px) pour les titres, 8–10 % pour les contenus critiques.

## 3. Physique du mouvement & 7 Lois d'Or
- **Zéro linéaire :** `easeOutExpo` pour les entrées UI, `easeOutCubic` pour la lisibilité, `spring` / `easeOutBack` léger pour les pops/badges, `easeInOutCubic` pour la caméra et les morphs.
- **Cascades :** écart `0.09–0.12 s`.
- **Transitions par masques (0,85 s) :** `iris` circulaire, `wipe` diagonal droite→gauche, `curtain` oblique bas→haut, `shared` (élément partagé / zoom multi-échelles) avec liseré `2 px` `#2563EB`.
- **Déterminisme pur :** `renderAt(t)` ne lit ni `Date.now()`, ni `performance.now()`, ni `Math.random()`. Toutes les particules/ondes reposent sur `mulberry32(seed)`.

## 4. Moteur hybride 3D (Three.js + Blender `bpy`) + Canvas 2D décomposé
- **Couche WebGL Three.js :** baie NOC 19", routeurs `CORE-A-Master` et `CORE-B-Backup`, switch `SW-VLAN150`, fibres optiques courbes animées par particules lumineuses, smartphone Telegram 3D.
- **Pipeline Blender optionnel :** `scripts/build_3d_assets.py` génère `public/models/{rack_noc,router_core,switch_l2,phone_noc}.glb`. En l'absence de Blender ou des `.glb`, Three.js bascule automatiquement sur les modèles PBR procéduraux équivalents (`RoundedBoxGeometry`, `MeshPhysicalMaterial`, studio 3 points + `RoomEnvironment`).
- **Couche Canvas 2D :** typographie cinétique, dashboard Zabbix 7.0 LTS 72 colonnes décomposé, courbes de latence temps réel, jauge SLA 99,9 %, écran Telegram Minimaliste Éditorial avec icônes `Path2D` vectorielles animées (remplaçant les emojis/stickers bruts).

## 5. Signature audio
- **Narration :** 1 fichier par beat (`public/audio/voix_SXX_BY.mp3`) via Gemini TTS (`GEMINI_API_KEY` dans `.env`) ou repli `edge-tts fr-FR-HenriNeural --rate=+8%`, débit cible `165–175 mots/min` (~400 mots / 150 s), secours aperçu `speechSynthesis`.
- **Musique ambient douce :** accords `Cmaj7 → Am7 → Fmaj7 → G`, sine/triangle désaccordés ±5 cents, passe-bas soyeux, `-24 dB`, ducking `-6 dB` pendant la voix.
- **SFX discrets :** whoosh transition, micro-clic apparition carte, bip doux d'alerte coupure (Scène 8), carillon harmonieux au rétablissement.
- **Normalisation cible :** `-14 LUFS`, crête `-1 dBTP`.

## 6. Rythme & Durée
- **10 scènes**, **150 secondes exactes** (`9 000 frames @ 60 fps`, `1920×1080`).
- Chaque beat visuel démarre à `±0.1 s` du début de sa phrase vocale.
- Quelque chose respire ou bouge chaque seconde (flux fibre, pulsation LED, courbe de latence, caméra orbitale douce).
