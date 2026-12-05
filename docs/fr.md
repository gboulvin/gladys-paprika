# Paprika

Les recettes, les menus et la liste de courses de [Paprika Recipe Manager](https://www.paprikaapp.com) dans Gladys. Le service passe par le cloud Paprika : l'intégration a besoin d'Internet et ne modifie jamais vos données (lecture seule).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Paprika** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **E-mail** et **Mot de passe** de votre compte Paprika (celui des applications Paprika ; l'intégration utilise le service de synchronisation non officiel des applications, Paprika ne proposant pas d'API publique) ;
- **Intervalle de rafraîchissement** : fréquence de lecture de Paprika (5 minutes minimum, 15 par défaut).

Cliquez sur **Tester la connexion** pour vérifier les identifiants : le message indique le nombre de recettes, de repas du jour et d'articles à acheter.

## Utilisation

Ajoutez l'appareil **Paprika** depuis l'onglet Découverte. Ses fonctionnalités :

- **Recettes**, **Repas planifiés aujourd'hui**, **Courses à acheter** : compteurs ;
- **Menu du jour** et **Menu de demain** : texte, les noms des repas du planning.

## Scènes et tableaux de bord

**Déclencheurs**

- **Repas planifié** : un repas est ajouté au planning pour aujourd'hui ou plus tard. Filtre par repas (petit-déjeuner, déjeuner, dîner, collation). Variables : `name`, `meal_type`, `date`.
- **Article de courses ajouté** : un article à acheter est ajouté à la liste. Variable : `name`.

La première lecture après un démarrage enregistre seulement l'état actuel : aucun événement pour ce qui existe déjà.

**Actions**

- **Actualiser Paprika** : lit Paprika tout de suite. Sorties : `recipes`, `meals_today`, `groceries_to_buy`.
- **Lire le menu** : les repas d'aujourd'hui ou de demain. Sorties : `menu` (noms séparés par ·), `meals` (nombre). Pratique pour annoncer le menu le matin.

**Widget**

**Menu Paprika** : les repas du jour, les trois compteurs et un bouton **Actualiser**.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-paprika/issues).
