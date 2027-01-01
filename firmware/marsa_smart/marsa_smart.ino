// MARSA SMART : températures des caisses, de l'ESP32 vers ThingSpeak.
// Règle : une sonde en erreur n'est pas envoyée. On n'envoie jamais 0 à sa place.
#include <HTTPClient.h>
#include <OneWire.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>

#include "certificats.h"
#include "config.h"
#include "secrets.h"

OneWire bus(PIN_SONDES);
DallasTemperature capteurs(&bus);

uint32_t derniereMesure = 0;
uint32_t dernierEssaiWifi = 0;
uint32_t envoisReussis = 0, envoisRates = 0;
bool wifiEtaitConnecte = false;

bool adresseVide(const DeviceAddress a) {
  for (uint8_t i = 0; i < 8; i++) if (a[i]) return false;
  return true;
}

void afficherAdresse(const DeviceAddress a) {
  Serial.print("{ ");
  for (uint8_t i = 0; i < 8; i++) Serial.printf("0x%02X%s", a[i], i < 7 ? ", " : " }");
}

void listerSondes() {
  const uint8_t n = capteurs.getDeviceCount();
  Serial.printf("\nSondes trouvees sur le bus : %u (attendues : %u)\n", n, (unsigned)NB_SONDES);
  if (n == 0) Serial.println("Aucune sonde : verifiez 3,3 V, GND, DATA et la resistance de 4,7 kOhm.");
  for (uint8_t i = 0; i < n; i++) {
    DeviceAddress a;
    if (!capteurs.getAddress(a, i)) continue;
    Serial.printf("  Sonde %u : ", i + 1);
    afficherAdresse(a);
    Serial.printf("  %.2f C\n", capteurs.getTempC(a));
  }
}

// -127 : sonde absente. 85 : valeur de demarrage, la mesure n'a pas eu lieu.
bool valide(float t) { return t != DEVICE_DISCONNECTED_C && t != 85.0f && t >= -40.0f && t <= 60.0f; }

void connecterWifi() {
  if (WiFi.status() == WL_CONNECTED) {
    if (!wifiEtaitConnecte) Serial.printf("WiFi connecte, signal %d dBm\n", WiFi.RSSI());
    wifiEtaitConnecte = true;
    return;
  }
  if (wifiEtaitConnecte) Serial.println("WiFi perdu, reconnexion automatique");
  wifiEtaitConnecte = false;
  if (dernierEssaiWifi && millis() - dernierEssaiWifi < 15000) return;
  dernierEssaiWifi = millis();
  Serial.printf("Connexion au WiFi \"%s\"\n", WIFI_SSID);
  WiFi.disconnect();
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
}

bool envoyer(const String& champs) {
  WiFiClientSecure client;
  // Verifie l'identite de ThingSpeak avant d'envoyer la cle. Sinon, rien n'est envoye.
  client.setCACert(AUTORITES_THINGSPEAK);
  HTTPClient http;
  http.setConnectTimeout(6000);
  http.setTimeout(6000);
  if (!http.begin(client, "https://api.thingspeak.com/update")) return false;
  http.addHeader("Content-Type", "application/x-www-form-urlencoded");
  const int code = http.POST("api_key=" THINGSPEAK_WRITE_KEY + champs);
  const long numero = code == 200 ? http.getString().toInt() : 0;
  char erreurTls[96] = "";
  const int codeTls = code < 0 ? client.lastError(erreurTls, sizeof(erreurTls)) : 0;
  http.end();
  if (codeTls) { Serial.printf("  Connexion securisee refusee (%d) : %s\n", codeTls, erreurTls); return false; }
  // ThingSpeak repond 0 quand il refuse la mesure (cle fausse ou envoi trop rapproche).
  if (numero > 0) { Serial.printf("  Envoye, mesure n %ld\n", numero); return true; }
  Serial.printf("  Envoi refuse (HTTP %d). Cle d'ecriture ou delai a verifier.\n", code);
  return false;
}

void setup() {
  Serial.begin(115200);
  delay(1500);
  Serial.println("\nMARSA SMART");
  capteurs.begin();
  capteurs.setResolution(12);
  capteurs.requestTemperatures();
  listerSondes();
  WiFi.mode(WIFI_STA);
  derniereMesure = millis() - PERIODE_MS;
}

void loop() {
  connecterWifi();
  if (millis() - derniereMesure < PERIODE_MS) { delay(50); return; }
  derniereMesure += PERIODE_MS;
  if (millis() - derniereMesure > PERIODE_MS) derniereMesure = millis();

  capteurs.requestTemperatures();  // environ 0,75 s
  String champs;
  bool adressesManquantes = false;
  Serial.printf("[%lu s]\n", millis() / 1000);
  for (const Sonde& s : SONDES) {
    if (adresseVide(s.adresse)) { adressesManquantes = true; Serial.printf("  %s : adresse a renseigner dans config.h\n", s.nom); continue; }
    const float t = capteurs.getTempC(s.adresse);
    if (!valide(t)) { Serial.printf("  %s : ERREUR DE SONDE, non envoyee\n", s.nom); continue; }
    Serial.printf("  %s : %.2f C\n", s.nom, t);
    champs += "&field" + String(s.champ) + "=" + String(t, 4);
  }
  if (adressesManquantes) {
    // Une sonde branchee apres le demarrage doit aussi apparaitre dans la liste.
    capteurs.begin();
    capteurs.requestTemperatures();
    listerSondes();
  }

  if (champs.isEmpty()) return;
  if (WiFi.status() != WL_CONNECTED) { envoisRates++; Serial.println("  Pas de WiFi : mesure non envoyee"); return; }
  envoyer(champs) ? envoisReussis++ : envoisRates++;
  Serial.printf("  Bilan : %lu envoyees, %lu perdues\n", (unsigned long)envoisReussis, (unsigned long)envoisRates);
}
