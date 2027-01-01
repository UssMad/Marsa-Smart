# Boîtier ESP32 : du branchement à la première mesure

Le programme lit les sondes DS18B20 toutes les 20 secondes et envoie les températures à ThingSpeak. Comptez une demi-journée au calme, pas le matin du salon.

## 1. Matériel

ESP32 (DevKit), 2 sondes DS18B20 étanches (4 plus tard), 1 résistance de 4,7 kΩ, plaque d'essai, fils, câble USB **de données**, batterie USB.

## 2. Branchement (ESP32 débranché)

| Fil de toutes les sondes | ESP32 |
|---|---|
| VCC, souvent rouge | 3V3 |
| GND, souvent noir | GND |
| DATA, souvent jaune | GPIO 4 |

```
3V3 ----+------------------ VCC sonde A, VCC sonde B
        |
     [4,7 kΩ]
        |
GPIO4 --+------------------ DATA sonde A, DATA sonde B
GND ----------------------- GND sonde A, GND sonde B
```

Une seule résistance suffit pour toutes les sondes. Les couleurs changent selon le vendeur : suivez sa fiche. Un VCC et un GND inversés font chauffer la sonde ; débranchez aussitôt.

## 3. Channel ThingSpeak

1. Créez un compte sur https://thingspeak.com, puis **Channels > New Channel**.
2. Cochez **Field 1**, nommez-le `Caisse A`. Cochez **Field 2**, nommez-le `Caisse B`. Enregistrez.
3. Onglet **Sharing** : choisissez de partager le channel avec tout le monde. Le site en a besoin.
4. Onglet **API Keys** : copiez la **Write API Key** pour l'étape 5. Notez aussi le **Channel ID**, il servira au site.

## 4. Arduino IDE

1. Installez Arduino IDE 2 depuis https://www.arduino.cc/en/software.
2. **Boards Manager** : cherchez `esp32`, installez **esp32 by Espressif Systems**.
3. **Library Manager** : installez **OneWire** (Paul Stoffregen) et **DallasTemperature** (Miles Burton).
4. Ouvrez `marsa_smart/marsa_smart.ino`. Choisissez la carte **ESP32 Dev Module** et le port USB.

## 5. Vos réglages

1. Dans le dossier `marsa_smart`, copiez `secrets.example.h` sous le nom `secrets.h`.
2. Remplissez le nom du WiFi, son mot de passe et la Write API Key. **Ne partagez jamais `secrets.h`.**

Avec le partage de connexion d'un téléphone : l'ESP32 ne voit que le WiFi **2,4 GHz**. Sur iPhone, activez « Maximiser la compatibilité ». Sur Android, choisissez la bande 2,4 GHz. Un WiFi qui ouvre une page de connexion (hôtel, salon) ne fonctionnera pas.

## 6. Trouver l'adresse de chaque sonde

1. Branchez **seulement la sonde A**. Téléversez, puis ouvrez le moniteur série à **115200** bauds.
2. Copiez l'adresse affichée, du type `{ 0x28, ... }`, à la ligne `A interne` de `config.h`.
3. Débranchez l'ESP32, remplacez par la sonde B, rebranchez, et copiez son adresse à la ligne `B interne`.
4. Collez une étiquette A ou B sur chaque câble, rebranchez les deux sondes et téléversez à nouveau.

Vous devez lire deux températures, puis `Envoye, mesure n ...`.

## 7. Relier le site

Dans le dossier du site, copiez `.env.example` vers `.env`, puis remplissez `VITE_THINGSPEAK_CHANNEL_ID` et `VITE_SESSION_START`. Relancez `npm run dev`. Le bandeau jaune de démonstration doit disparaître.

## 8. Tests avant une vraie session

- [ ] **Glace fondante :** plongez les deux sondes ensemble 10 minutes dans un verre de glace pilée et d'eau. Elles doivent afficher environ 0 °C. Notez l'écart de chacune : le fabricant annonce ± 0,5 °C, ce qui compte sur une plage de 0 à 2 °C.
- [ ] **A et B :** réchauffez la sonde A dans la main. Seule la caisse A doit monter sur le site.
- [ ] **Coupure :** arrêtez le WiFi 3 minutes. Le site doit passer hors ligne et garder l'ancienne valeur avec son heure.
- [ ] **Reconnexion :** rétablissez le WiFi. Les envois doivent reprendre sans toucher au boîtier.
- [ ] **Sonde débranchée :** le moniteur série doit écrire `ERREUR DE SONDE` et l'autre caisse continuer.
- [ ] **Durée :** laissez tourner 6 heures sur batterie. Certaines batteries USB s'éteignent quand l'appareil consomme peu.

## 9. Passer à quatre sondes

Ajoutez `Field 3` et `Field 4` au channel, retirez les `//` des deux dernières lignes de `config.h`, relevez les adresses comme à l'étape 6, et mettez `VITE_PROBES=4` dans `.env`.

## 10. Dépannage

| Ce que vous voyez | À vérifier |
|---|---|
| Aucune sonde trouvée | Résistance entre DATA et 3V3, fil DATA sur GPIO 4, faux contact |
| ERREUR DE SONDE par moments | Soudure ou connecteur, câble trop long |
| Le WiFi ne se connecte jamais | Bande 2,4 GHz, majuscules du nom, mot de passe |
| Envoi refusé (HTTP 200) | Autre appareil qui envoie avec la même clé, ou clé fausse |
| Envoi refusé (HTTP -1 ou -11) | Le téléphone a le WiFi mais pas de données mobiles |
| Connexion securisee refusee | WiFi qui intercepte les connexions (essayez le partage d'un téléphone), ou `certificats.h` à mettre à jour |
| Le téléversement échoue | Câble USB sans données, ou maintenez BOOT au début |
| Le site reste vide | Channel non public, mauvais Channel ID, ou `VITE_SESSION_START` dans le futur |

## Limites

- Sans réseau, les mesures sont perdues : le boîtier ne les garde pas en mémoire. Le site montre l'interruption.
- L'ESP32 vérifie l'identité de ThingSpeak avant d'envoyer la clé. Si ThingSpeak change un jour d'autorité de certification (aujourd'hui DigiCert), les envois s'arrêtent : il faut alors mettre à jour `certificats.h`. Ne revenez pas à `setInsecure()`.
- Le boîtier et la batterie ne sont pas étanches. Gardez-les hors de la caisse, loin de l'eau.
