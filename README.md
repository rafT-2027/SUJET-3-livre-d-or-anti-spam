# Livre d'or anti-spam

![Capture du site](capture.png)

Application décentralisée sur Sepolia : publier un message en payant 0,001 ETH de test minimum.
Les messages sont publics et définitifs. Le propriétaire du contrat retire les sommes collectées.

**Contrat sur Sepolia :** `0x47D3b7F7b5b849abeD16E8e89987d7522965E2ac`

## Lancer le projet
1. MetaMask sur le réseau Sepolia, avec un peu d'ETH de test.
2. Contrat déjà déployé : vérifier son adresse dans `web/config.js`.
   Pour en déployer un autre : compiler `contracts/MessageWall.sol` (0.8.28) dans Remix, déployer
   avec MetaMask, puis copier l'adresse dans `web/config.js`.
3. Avec Node.js : `npm run web`, puis ouvrir http://localhost:8000.
4. Tests (facultatif) : `npm install` puis `npm test` (7 tests).

## Fonctions du contrat
| Fonction | Type | Rôle |
|---|---|---|
| `postMessage(text)` | modifie l'état, `payable` | publier un message |
| `like(id)` | modifie l'état | aimer un message (une fois par adresse) |
| `getMessages(before, limit, viewer)` | `view` | lire une page de messages |
| `messageCount()` | `view` | nombre de messages |
| `withdraw()` | `onlyOwner` | retirer les fonds |

Événements : `MessagePosted`, `MessageLiked`, `FundsWithdrawn`.

## Choix techniques
- Solidity 0.8 ; messages stockés dans un tableau de `struct`.
- Page web en HTML et JavaScript avec **ethers.js v6**, qui lit et écrit dans le contrat.
- Lecture page par page (10 par page sur le site, 50 maximum par appel).
- Longueur limitée à 280 octets (un accent compte 2, un emoji 4 ou plus).

## Sécurité
- Retrait réservé au propriétaire (`onlyOwner`).
- Paiement minimum, message non vide et longueur vérifiés par le contrat.
- Un seul « j'aime » par adresse et par message.
- La page affiche les messages comme du texte, jamais comme du HTML (protection contre l'injection).
- La bibliothèque ethers.js est chargée avec un contrôle d'intégrité.
- Aucune donnée personnelle demandée ; avertissement et case à cocher avant de publier.
- Aucune clé privée dans le dépôt (`.env` est ignoré par Git).

## Limites
Aucune modération, pas d'audit, et l'avertissement peut être contourné en appelant le contrat
directement. Projet pédagogique réservé au réseau de test.
