# VOLTE : jeu de cartes multijoueur (écran + téléphones)

L'ordinateur affiche la table (les joueurs, la pioche, la pile). Chaque téléphone affiche la main de son joueur.
Mêmes cartes et mêmes règles qu'au UNO classique, avec un design maison.

## Lancer une partie

1. Double-clique sur **Lancer-VOLTE.bat**.
   - La première fois, si Node.js n'est pas installé, le script l'installe (winget). Relance ensuite le `.bat`.
   - Au premier lancement, le jeu télécharge aussi **cloudflared** (l'outil officiel de Cloudflare, gratuit, sans compte) dans le dossier `outils`. C'est lui qui rend le jeu accessible depuis internet.
   - Windows peut demander d'autoriser « Node.js » sur le réseau : coche **Réseaux privés** et clique sur Autoriser (utile seulement pour jouer en Wi-Fi local).
2. La table s'ouvre toute seule dans le navigateur (adresse `http://localhost:3000/?cle=…`, aussi affichée dans la fenêtre noire ; la clé change à chaque lancement et empêche les téléphones de prendre le contrôle de la table). Mets-la en plein écran avec **F11**.
3. L'écran affiche 2 QR codes :
   - **Partout (4G, 5G, n'importe quel Wi-Fi)** : adresse `https://….trycloudflare.com`. Il apparaît quand l'accès internet est prêt
     (quelques secondes, ou 1 à 2 minutes au tout premier lancement à cause du téléchargement). Tant qu'il y a la roue qui tourne, ne scanne pas.
   - **Même Wi-Fi que cet ordinateur** : adresse `http://192.168…`. Marche seulement si le téléphone est sur le même réseau que le PC.
     Le navigateur peut afficher « non sécurisé » pour celle-là : c'est normal en local.
   Chaque joueur scanne le code qui lui convient et choisit un pseudo.
4. Quand tout le monde est là, clique sur **Lancer la partie** (2 à 10 joueurs).

Laisse la fenêtre noire ouverte pendant la partie, la fermer arrête le jeu.

## Sur le téléphone

- Les cartes jouables brillent quand c'est ton tour, les autres sont grisées.
- Touche une carte pour la choisir, touche-la encore (ou « Jouer ») pour la poser.
- Joker et +4 : tu choisis la couleur.
- Pas de carte jouable : **Piocher**. Si la carte piochée va sur la pile, tu peux la jouer tout de suite ou **Garder et passer**.
- Quand il te reste 2 cartes, appuie sur **VOLTE !** avant de jouer l'avant-dernière.
  Si tu oublies, les autres voient un bouton **Attrapé !** : s'ils appuient avant le coup suivant, tu pioches 2 cartes.
- Si le téléphone se met en veille, il se reconnecte tout seul en le rallumant (même pseudo, même main).

## Règles maison (à cocher dans le salon, sur l'ordinateur)

- **Cumul des +2 / +4** : au lieu de piocher, on peut renvoyer un +2 (sur un +2) ou un +4 (sur un +2 ou un +4).
  Le total grimpe jusqu'à ce que quelqu'un n'ait plus de quoi renvoyer : il pioche tout et passe son tour.
- **Carte identique hors tour** : si tu as exactement la même carte que la pile (même couleur, même symbole),
  elle se met à briller : touche-la pour couper le tour, même si ce n'est pas à toi. Le jeu continue depuis toi.
- **Mélange des +2 / +4 / +6** : comme le cumul, mais on peut aussi poser un +2 sur un +4 ou un +6, et inversement.
- **Même symbole hors tour** : comme la carte identique, mais n'importe quelle couleur suffit (un 5 bleu coupe sur un 5 rouge).
- **Carte +6** (cochée par défaut) : une seule dans le paquet. Le suivant pioche 6 cartes et la couleur est tirée au hasard.
- **Échange de main sur le 7** : quand tu poses un 7, tu choisis un joueur et vous échangez vos mains.
- **Chrono par tour** (10 à 60 s) : une barre se vide sur les téléphones et à l'écran. Temps écoulé = tu pioches et tu passes.

**Score** : par défaut, 1 point par manche gagnée. Option « Points des cartes » : le gagnant marque la valeur des cartes restées dans les mains des autres.

À chaque nouvelle manche, l'ordre des joueurs autour de la table est mélangé.

Les règles se changent entre deux manches (« Retour au salon »). Elles sont affichées sur les téléphones et en haut de la table.

## Cartes spéciales VOLTE (règle maison, cochée par défaut)

2 exemplaires de chaque dans le paquet :
- **Miroir** 🪞 : quand on t'envoie un +2 ou un +4, celui qui l'a joué pioche à ta place. Sinon, se pose sur n'importe quoi (la couleur ne change pas).
- **Bouclier** 🛡️ : quand on t'envoie un +2 ou un +4, personne ne pioche. Sinon, se pose sur n'importe quoi.
- **Pluie** 🌧️ : tu choisis la couleur et tous les autres piochent 1 carte… mais 1 chance sur 4 que tu en pioches 1 aussi.

Quand tu as un Miroir ou un Bouclier et qu'on t'envoie un +2/+4, ton téléphone te laisse choisir : contrer ou piocher.

## Jouer une carte sur le téléphone

- **Lance la carte vers le haut** avec le doigt : elle part sur la table.
- Un simple toucher la met en valeur (avec son explication), un 2e toucher ou le bouton « Jouer » la pose.
- Les cartes spéciales ont un petit résumé écrit dessus, et le bouton jaune « ❓ Cartes » explique tout.
- Quand c'est ton tour : le téléphone vibre, fait un petit son et affiche « À toi de jouer ! ».

## Sons, avatars, émojis

- Bruitages et musique sur l'ordinateur : boutons 🔊 et 🎵 en haut à droite (le son démarre au premier clic sur la page).
- Au moment de rejoindre, chacun choisit un émoji et une couleur, ou une **photo** (📷 appareil photo ou 🖼️ galerie). Elle s'affiche à côté de son nom sur l'écran. Modifiable dans la salle d'attente.
- Pendant la partie, la barre d'émojis en bas du téléphone les fait apparaître sur la table, au-dessus de ton nom.

## Langues

VOLTE existe en français, anglais et coréen. Le petit sélecteur **FR / EN / 한** se trouve en haut à droite de l'ordinateur, en haut à gauche de l'écran d'accueil du téléphone, et dans l'aide (bouton ?). Chacun choisit sa langue : l'ordinateur peut être en français pendant qu'un joueur a son téléphone en coréen. Le choix est retenu pour la prochaine fois.

## Règles

- 108 cartes, 4 couleurs (Corail, Soleil, Menthe, Lagon) : chiffres 0 à 9, **Stop** (le suivant passe son tour),
  **Volte** ⇄ (change de sens ; à 2 joueurs, ça fait rejouer), **+2**, **Joker** ★ et **Joker +4**.
- 7 cartes chacun. On pose une carte de la même couleur ou du même symbole, ou un joker.
- Sans règle maison : pas de cumul des +2/+4 (règle officielle).
- Le premier qui n'a plus de cartes gagne la manche et marque les points des cartes des autres
  (chiffre = sa valeur, Stop/Volte/+2 = 20, jokers = 50).

## Sur l'ordinateur

- Un joueur déconnecté apparaît en transparent, avec une croix pour le retirer si besoin.
- « Retour au salon » arrête la manche (les scores sont gardés) pour laisser entrer de nouveaux joueurs.

## Si les téléphones n'arrivent pas à se connecter

- **« Votre connexion n'est pas privée » / `ERR_CERT_AUTHORITY_INVALID` sur le grand code** : un filtre bloque le service
  (contrôle parental de l'opérateur ou du téléphone, Wi-Fi d'école, box filtrée…). Essaie dans l'ordre :
  1. sur ce téléphone, couper le Wi-Fi pour passer en vraie 4G ;
  2. cliquer sur **« Bloqué sur un téléphone ? Essayer le service n°2 »** sous le grand code (localhost.run au lieu de Cloudflare,
     rien à installer). L'adresse change : tout le monde doit rescanner ;
  3. tout le monde se connecte au partage de connexion du téléphone qui sert d'internet au PC, et scanne le **petit code « Même Wi-Fi »**.
- L'adresse internet change à chaque lancement : scanne toujours le QR code affiché à l'écran.
- Si le grand code affiche une erreur, l'accès internet n'a pas pu s'ouvrir. Le jeu réessaie tout seul toutes les 10 secondes.
- En « Même Wi-Fi », si les téléphones n'arrivent pas sur la page, autorise Node.js dans le pare-feu Windows
  (réseaux privés **et** publics : un partage de connexion est souvent vu comme « public »).
- Pour jouer seulement en Wi-Fi local, sans tunnel : lance `set VOLTE_WIFI_SEUL=1` puis `node server.js` dans le dossier.

## Version en ligne (sans PC serveur)

Voir **HEBERGER-EN-LIGNE.md** : le jeu peut être mis en ligne gratuitement sur Render, avec un code de table.

## Fichiers

- `server.js` : le serveur et les règles (Node.js, aucun module à installer).
- `public/host.html` : l'écran de la table (`public/local.html` : page d'aide si on ouvre la table sans la clé). `public/phone.html` : l'écran du téléphone.
- `public/cards.css` + `public/cards.js` : le design des cartes.
- `public/sound.js` : bruitages et musique (générés en direct, aucun fichier audio).
- `public/qrcode.js` : générateur de QR code (MIT, Kazuhiko Arase).
- `outils/cloudflared.exe` : téléchargé automatiquement au premier lancement.
- `public/accueil.html` : page d'accueil de la version en ligne. `package.json` + `render.yaml` : pour l'hébergeur.

## Crédits

Musique : composition originale façon trio de jazz. Sons de piano, contrebasse et vibraphone : banque FluidR3_GM (Frank Wen), licence CC BY 3.0, via midi-js-soundfonts. Détails dans `public/sons/CREDITS.md`.
