# Tama Speak sur Google Play

Ce dossier emballe l’app web (`https://tamaspeak.com/app`) dans une application Android. Une mise à jour du site
arrive dans l’application sans nouvel envoi à Google.

- Nom de paquet : `com.tamaspeak.app`. **Définitif dès le premier envoi à Google.**
- Dans cette version, l’app ne vend rien et n’a aucun lien vers un paiement : voir `src/lib/magasin.js`.
- La fiche du magasin est dans `fiche/`.

## Construire

Il faut Java 17 ou plus, Gradle 8.13 ou plus, et le SDK Android 36.

```bash
export TAMA_KEYSTORE=/chemin/tamaspeak-upload.jks
export TAMA_KEYSTORE_PASSWORD='…'
gradle bundleRelease
```

Le fichier à envoyer est `app/build/outputs/bundle/release/app-release.aab`. Augmenter `versionCode` à chaque envoi.
La clé et son mot de passe ne vont jamais dans le dépôt.

## Après le premier envoi

Google signe l’app avec sa propre clé. Copier son empreinte SHA-256 (Play Console, rubrique « Signature d’application »)
et l’**ajouter** dans `public/.well-known/assetlinks.json`, puis publier le site. Sans cela, une barre d’adresse
s’affiche en haut de l’app.
