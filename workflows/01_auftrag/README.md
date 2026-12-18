# Auftrag / Bestellung – Übersicht & Testanleitung

**Projekt:** STANDWERK (Gruppe 05) · **Prozess:** `01_auftrag`  
**Verantwortlich:** Christoph Hollmann · **Stand:** 18.12.2026

Diese Anleitung beschreibt den Aufbau, das Deployment und den Schritt-für-Schritt-Test des Prozesses **„Auftrag / Bestellung“** inkl. Subprozess **„Standplanung“** und Google-Maps-REST-Anbindung (auch für den Partnertest).

---

## 1. Dateien

| Ordner | Datei | Inhalt |
| :--- | :--- | :--- |
| `bpmn/` | `Auftrag_Bestellung.bpmn` | Hauptprozess **„Auftrag / Bestellung“** (`Process_Auftrag`) |
| `bpmn/` | `Standplanung.bpmn` | Subprozess **„Standplanung“** (`Process_Standplanung`), aufgerufen per Call Activity |
| `forms/` | `Startformular_Auftrag_Bestellung.form` | Startformular (`Form_Auftrag_Start`) |
| `forms/` | `Anfrage_pruefen.form`, `Angaben_nachfordern.form`, `Machbarkeit_bewerten.form`, `Angebot_erstellen.form`, `Kundenantwort_erfassen.form` | User-Task-Formulare des **Hauptprozesses** (`vertrieb`) |
| `forms/` | `Verfuegbarkeit_pruefen.form`, `Komponenten_beschaffen.form`, `Standentwurf_abstimmen.form`, `Material_reservieren.form`, `Montageplan_erstellen.form`, `Montageplan_freigeben.form` | User-Task-Formulare des **Subprozesses** (`technischePlanung`) |
| `scripts/` | `start.bat` | Beispiel-Startskript für Camunda Run (Windows, mit optionalem Hinweis auf `GOOGLE_MAPS_API_KEY`) |

* Alle 12 Formulare sind Camunda Forms (`.form`), eingebunden per `camunda:formRef` mit **Binding `latest`**.

---

## 2. Deployment & Vorbereitung

Voraussetzungen: Camunda 7.23.0 Run mit **Java 17 oder 21 LTS** (siehe [docs/setup-camunda-run.md](../../docs/setup-camunda-run.md)).

1. Beide `.bpmn`-Dateien aus `bpmn/` sowie alle 12 `.form`-Dateien aus `forms/` deployen:
   - **Per Modeler:** `bpmn/Auftrag_Bestellung.bpmn` öffnen → **Deploy** → unter *Include additional files* `bpmn/Standplanung.bpmn` und alle 12 `.form`-Dateien mit auswählen.
   - **Alternativ (Auto-Deployment):** Alle 14 Dateien in `configuration/resources/` von Camunda Run kopieren und Camunda Run neu starten.
2. In der Tasklist (`http://localhost:8080/camunda`, Login `demo` / `demo`) den Filter **All tasks** verwenden (oder `demo` den Gruppen `vertrieb` und `technischePlanung` hinzufügen).

---

## 3. Google-Maps-REST-Anbindung (`AP-78`)

Der Script-Task **„Transportstrecke ermitteln (Google Maps)“** ruft die *Google Maps Distance Matrix API* ab (`Lager STANDWERK, Berlin` → eingegebener `messeort`) und berechnet:
- `transportKm` (Entfernung in km)
- `fahrzeitMinuten` (Fahrzeit in Minuten)
- `transportkosten` (`transportKm * 2,50 EUR`)

**Sicherheit & Demo-Fallback:** Im Repository ist **kein** API-Key hinterlegt.
- **Ohne Key (Standard im Partnertest):** Der Prozess läuft fehlerfrei mit automatischen Fallback-Werten (`350 km`, `240 Min.`, `875 EUR`) weiter.
- **Mit eigenem API-Key (optional):** Vor dem Start von Camunda Run die Umgebungsvariable `GOOGLE_MAPS_API_KEY` setzen (oder beim Start als Prozessvariable `googleMapsApiKey` übergeben).

---

## 4. Schritt-für-Schritt-Test (Happy Path & Verzweigungen)

1. **Prozess starten (`Startformular_Auftrag_Bestellung.form`):**
   - *Start process* → **„Auftrag / Bestellung“**.
   - Beispielwerte: Kunde `Nordic Tech GmbH`, Ansprechpartner `Lena Lindqvist`, Telefon `+49 170 1234567`, E-Mail `l.lindqvist@nordictech.com`, Messe `IFA Berlin 2027`, Messeort `Messedamm 22, 14055 Berlin`, Standnummer `Halle 4.2, Stand B14`, Messetermin (zukünftiges Datum), Standgröße `48`, Komponenten z. B. `Digital Signage` + `Licht`, Budget `25000` → **Start**.
2. **Anfrage prüfen (`vertrieb`):**
   - *Schleifentest optional:* „Angaben vollständig“ **nicht** setzen → Task *Fehlende Angaben beim Kunden nachfordern* → zurück zur Prüfung.
   - *Happy Path:* „Angaben vollständig“ setzen → **Complete**.
   - Automatisch läuft **„Transportstrecke ermitteln (Google Maps)“** (setzt `transportKm`, `fahrzeitMinuten`, `transportkosten`).
3. **Machbarkeit bewerten (`vertrieb`):**
   - Transportdaten prüfen, „Auftrag machbar“ setzen → **Complete**. *(Ohne Haken: Absage-E-Mail → Ende „Auftrag abgelehnt“.)*
4. **Angebot erstellen → Kundenantwort erfassen (`vertrieb`):**
   - Angebotssumme und Text eintragen → **Complete** (Angebots-E-Mail wird simuliert).
   - In *Kundenantwort erfassen* (hat einen 10-Tage-Boundary-Timer `P10D`): „Angebot angenommen“ setzen → **Complete**.
   - Automatisch wird eine **Auftragsnummer** (`AT-JJJJ-NNNNN`) vergeben und der Subprozess **„Standplanung“** gestartet.
5. **Subprozess „Standplanung“ (`technischePlanung`):**
   - *Verfügbarkeit prüfen* (optional Zweig `Teilweise zu beschaffen` → *Fehlende Komponenten beschaffen*), *Standentwurf mit Kunden abstimmen* (inkl. optionaler Korrekturschleife), *Material und Personal reservieren* (setzt `projektleitung`), *Montageplan erstellen* (setzt `aufbautermin` – **Hinweis:** ein Script-Task prüft automatisch, dass `aufbautermin` streng vor `messetermin` liegt; sonst springt der Prozess mit Hinweis zurück!), *Montageplan freigeben*.
6. **Abschluss & External Task `auftrag-erfassen` (RPA-Bot 2):**
   - Nach Rückkehr aus dem Subprozess wird die Auftragsbestätigung simuliert und die Instanz wartet am External Task **„Auftrag in Buchhaltung erfassen (RPA-Bot)“** (Topic `auftrag-erfassen`).
   - **Ohne laufenden RPA-Bot im Partnertest manuell abschließen:**

   **Windows (PowerShell):**
   ```powershell
   $base = "http://localhost:8080/engine-rest"
   $body = '{"workerId":"test","maxTasks":1,"topics":[{"topicName":"auftrag-erfassen","lockDuration":60000}]}'
   $task = Invoke-RestMethod -Method Post -Uri "$base/external-task/fetchAndLock" -ContentType "application/json" -Body $body
   $done = '{"workerId":"test","variables":{"buchhaltungErfasst":{"value":true,"type":"Boolean"}}}'
   Invoke-RestMethod -Method Post -Uri "$base/external-task/$($task[0].id)/complete" -ContentType "application/json" -Body $done
   ```

   **macOS / Linux (Terminal):**
   ```bash
   # 1. Task abholen (Wert von "id" kopieren)
   curl -s -X POST http://localhost:8080/engine-rest/external-task/fetchAndLock \
     -H "Content-Type: application/json" \
     -d '{"workerId":"test","maxTasks":1,"topics":[{"topicName":"auftrag-erfassen","lockDuration":60000}]}'

   # 2. Task abschließen (<ID> ersetzen)
   curl -s -X POST http://localhost:8080/engine-rest/external-task/<ID>/complete \
     -H "Content-Type: application/json" \
     -d '{"workerId":"test","variables":{"buchhaltungErfasst":{"value":true,"type":"Boolean"}}}'
   ```

   Danach erreicht die Instanz das End-Event **„Auftrag erfasst“**.
