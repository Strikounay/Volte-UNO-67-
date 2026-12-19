# Mettre VOLTE en ligne gratuitement (Render)

Une fois en ligne, VOLTE a une adresse fixe du genre `https://volte-xxxx.onrender.com`.
Plus besoin du PC qui fait serveur ni du même Wi-Fi : on ouvre le site sur l'ordi ou la télé,
on clique **Créer une table**, et chacun scanne le QR code (ou tape le code de 4 lettres) en 4G ou en Wi-Fi.
Plusieurs tables peuvent jouer en même temps, chacune avec son code.

Le mode Wi-Fi local (`Lancer-VOLTE.bat`) marche toujours comme avant.

## Ce qu'il faut savoir sur l'offre gratuite

- Gratuit, normalement sans carte bancaire.
- Le site **s'endort après 15 minutes sans joueurs**. La première ouverture suivante prend environ 1 minute (écran de chargement), ensuite tout est rapide.
- Si le site redémarre (mise à jour, réveil), les tables en cours sont perdues : il suffit d'en recréer une.

## Étape 1 : mettre les fichiers sur GitHub

1. Crée un compte gratuit sur https://github.com (si tu n'en as pas).
2. En haut à droite : **+** → **New repository**.
   - Repository name : `volte`
   - Laisse **Public** (ou Private, les deux marchent avec Render)
   - Clique **Create repository**.
3. Sur la page du dépôt vide, clique sur le lien **uploading an existing file**.
4. Ouvre le dossier `volte` sur ton PC, sélectionne **tout ce qu'il y a dedans**
   (`server.js`, `package.json`, `render.yaml`, `.gitignore`, `Lancer-VOLTE.bat`, les `.md` et le dossier `public`)
   et glisse-le dans la page. Ne mets pas le dossier `outils` s'il existe.
   - Important : `server.js` doit être à la racine du dépôt, pas dans un sous-dossier `volte/`.
5. En bas, clique **Commit changes**.

## Étape 2 : créer le site sur Render

1. Va sur https://render.com et clique **Get Started** → **GitHub** pour te connecter avec ton compte GitHub.
   Autorise Render à voir ton dépôt `volte`.
2. Dans le tableau de bord : **New +** → **Blueprint**.
3. Choisis le dépôt `volte` → **Connect**. Render lit le fichier `render.yaml` et prépare un service web **Free** nommé `volte`.
4. Clique **Apply** (ou **Deploy Blueprint**). Attends 2 à 3 minutes que le statut passe à **Live**.
5. Clique sur l'adresse en `https://volte-….onrender.com` : c'est ton site !

Si l'option Blueprint n'apparaît pas : **New +** → **Web Service** → dépôt `volte`, puis
- Runtime : **Node**
- Build Command : `npm install`
- Start Command : `node server.js`
- Instance Type : **Free**
- Environment Variables : ajoute `VOLTE_EN_LIGNE` = `1`
- **Create Web Service**.

## Jouer

1. Sur l'ordi (ou la télé), ouvre l'adresse du site → **Créer une table**.
2. Les joueurs scannent le QR code, ou vont sur l'adresse du site → **Rejoindre avec un code** et tapent les 4 lettres.
3. Les réglages (règles maison, chrono, sons) sont les mêmes qu'en mode Wi-Fi.

Garde l'onglet de la table ouvert : son adresse contient la clé qui permet de lancer les manches.

## Mettre à jour le jeu plus tard

Quand je te donne une nouvelle version :

1. Dézippe le nouveau `volte.zip` sur ton PC.
2. Sur GitHub, ouvre ton dépôt `volte` → **Add file** → **Upload files**.
3. Ouvre le dossier `volte` dézippé, sélectionne **tout ce qu'il y a dedans** (dont le dossier `public`)
   et glisse-le dans la page. Les fichiers du même nom remplacent les anciens.
4. En bas, clique **Commit changes**.
5. Render voit le changement et remet le site à jour tout seul en 2 à 3 minutes
   (sur Render, l'onglet **Events** du service affiche « Deploy live » quand c'est fini).
6. Sur l'ordi et les téléphones, recharge la page (Ctrl + F5 sur PC).

Si rien ne change au bout de 5 minutes : sur Render, ouvre le service → **Manual Deploy** → **Deploy latest commit**.
Attention : une mise à jour redémarre le serveur, donc les tables en cours sont fermées. Fais-la entre deux parties.
