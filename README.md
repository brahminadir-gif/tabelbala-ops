# CENTRALE TABELBALA — Application Android

Conduite de centrale (synoptiques **Tabelbala 1** et **Tabelbala 2**, groupes CAT / GE / MTU, centrale PV 2 MWc, modes manuel et automatique, 11 scénarios de conduite) et simulateur de circuits électriques (8 scénarios de formation).

Logiciel libre et gratuit, sans inscription, fonctionne sans connexion Internet.

## Télécharger l'APK

**Téléchargement : rubrique « Releases » du dépôt, version « CENTRALE TABELBALA Android » la plus récente, fichier `CENTRALE_TABELBALA.apk`.**

1. Ouvrez ce lien sur le téléphone Android et téléchargez le fichier.
2. Ouvrez le fichier téléchargé ; si Android le demande, autorisez « Installer des applications inconnues » pour le navigateur.
3. Lancez **CENTRALE TABELBALA** (affichage en paysage).

Android 7.0 ou plus récent.

## Organisation

| Dossier | Contenu |
|---|---|
| `web/` | Interface et moteurs de simulation (identiques au logiciel Windows) |
| `android/` | Projet Android (WebView, enregistrement dans Téléchargements, ouverture de fichiers, impression) |
| `.github/workflows/android.yml` | Compilation automatique de l'APK par GitHub à chaque modification |

## Utilisation sur téléphone

- **Conduite centrale** : touchez un groupe, un départ, un disjoncteur ou la centrale PV pour ouvrir ses commandes. Un doigt pour déplacer, deux doigts pour zoomer. Bouton « Courbes » : tendances, journal et bilan.
- **Schéma électrique** : « + Composants » pour choisir un composant, puis glissez du doigt sur la grille. « Propriétés » pour régler le composant sélectionné.
- Menu ☰ : centrale, scénarios, mode MANUEL / AUTO, vitesse, saison, météo.
- Bouton retour Android : ferme le panneau ouvert, puis quitte l'application.

## Signature

L'APK est signé avec la clé `android/app/tabelbala.keystore` (mot de passe par défaut `tabelbala`), ce qui permet d'installer les mises à jour par-dessus la version précédente. Cette clé étant publique dans ce dépôt, il est conseillé, pour une diffusion large, de la remplacer par une clé privée conservée dans les secrets GitHub (`KEYSTORE_PASSWORD`).
