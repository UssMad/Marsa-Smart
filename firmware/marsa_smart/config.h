#pragma once
#include <DallasTemperature.h>

// Broche DATA des sondes. Résistance de 4,7 kOhm entre DATA et 3,3 V.
constexpr uint8_t PIN_SONDES = 4;

// Une mesure toutes les 20 s. ThingSpeak gratuit refuse moins de 15 s.
constexpr uint32_t PERIODE_MS = 20000;

struct Sonde {
  const char* nom;
  uint8_t champ;          // numéro du field ThingSpeak
  DeviceAddress adresse;  // adresse unique, lue au premier démarrage
};

// Premier démarrage : laissez les adresses à zéro. Le moniteur série affiche
// l'adresse de chaque sonde branchée, prête à coller ici.
// Quatre sondes : retirez les "//" des deux dernières lignes.
const Sonde SONDES[] = {
  { "A interne", 1, { 0, 0, 0, 0, 0, 0, 0, 0 } },
  { "B interne", 2, { 0, 0, 0, 0, 0, 0, 0, 0 } },
  // { "A poisson", 3, { 0, 0, 0, 0, 0, 0, 0, 0 } },
  // { "B poisson", 4, { 0, 0, 0, 0, 0, 0, 0, 0 } },
};
constexpr size_t NB_SONDES = sizeof(SONDES) / sizeof(SONDES[0]);
