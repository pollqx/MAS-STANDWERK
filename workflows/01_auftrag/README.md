# Auftrag / Bestellung – Übersicht & Testanleitung

**Projekt:** STANDWERK (Gruppe 05) · **Prozess:** `01_auftrag`  
**Verantwortlich:** Christoph Hollmann · **Stand:** 27.12.2026

Diese Anleitung beschreibt den Aufbau, das Deployment und den Schritt-für-Schritt-Test des Prozesses **„Auftrag / Bestellung“** (`Auftrag_Bestellung.bpmn` inkl. Subprozess `Standplanung.bpmn`), der Google-Maps-REST-Anbindung sowie der Übergabe an **RPA-Bot 2** (`auftrag-erfassen`).

---

## 1. Projektstruktur & Dateien

| Ordner | Datei | Inhalt |
| :--- | :--- | :--- |
| `bpmn/` | `Auftrag_Bestellung.bpmn` | Hauptprozess **„Auftrag / Bestellung“** (`Process_Auftrag`) |
| `bpmn/` | `Standplanung.bpmn` | Subprozess **„Standplanung“** (`Process_Standplanung`), aufgerufen per Call Activity |
| `forms/` | `Startformular_Auftrag_Bestellung.form` | Startformular (`Form_Auftrag_Start`) |
| `forms/` | `Anfrage_pruefen.form`, `Angaben_nachfordern.form`, `Machbarkeit_bewerten.form`, `Angebot_erstellen.form`, `Kundenantwort_erfassen.form` | 5 User-Task-Formulare des **Hauptprozesses** (Gruppe `vertrieb`) |
| `forms/` | `Verfuegbarkeit_pruefen.form`, `Komponenten_beschaffen.form`, `Standentwurf_abstimmen.form`, `Material_reservieren.form`, `Montageplan_erstellen.form`, `Montageplan_freigeben.form` | 6 User-Task-Formulare des **Subprozesses** (Gruppe `technischePlanung`) |
| `scripts/` | `start.bat` | Optionales Beispiel-Startskript für Camunda Platform Run unter Windows (setzt `JAVA_HOME` auf JDK 17 und enthält einen Hinweis auf `GOOGLE_MAPS_API_KEY`) |

* Alle 12 Formulare sind Camunda Forms (`.form`), eingebunden per `camunda:formRef` mit **Binding `latest`**.

---

## 2. Voraussetzungen & Deployment

* **Camunda Platform Run 7.23.0** mit **Java 17 LTS oder Java 21 LTS** (vollständige Anleitung für Windows, macOS und Linux siehe [`docs/setup-camunda-run.md`](../../docs/setup-camunda-run.md)).
* *Optional unter Windows:* Falls mehrere Java-Versionen installiert sind, kann `scripts/start.bat` als Vorlage für die `start.bat` im Camunda-Run-Hauptordner (`<camunda-bpm-run-7.23.0>\start.bat`, Pfad `JDK_ROOT` ggf. an die eigene JDK-Installation anpassen) genutzt werden.

1. **Prozesse und Formulare deployen (14 Dateien: 2 `.bpmn` + 12 `.form`):**
   * **Empfohlen (Auto-Deployment):** Beide `.bpmn`-Dateien aus `bpmn/` und alle 12 `.form`-Dateien aus `forms/` direkt in `configuration/resources/` von Camunda Run kopieren und Camunda Run (neu) starten (`start.bat --rest` bzw. `./start.sh --webapps --rest`).
   * **Alternativ per Camunda Modeler 5.52.0:** `bpmn/Auftrag_Bestellung.bpmn` öffnen → **Deploy** → unter *Include additional files* `bpmn/Standplanung.bpmn` sowie alle 12 `.form`-Dateien auswählen (REST-Endpoint `http://localhost:8080/engine-rest`).
2. **Tasklist öffnen:** `http://localhost:8080/camunda` (Login `demo` / `demo`) → links den Filter **All tasks** wählen (oder `demo` den Gruppen `vertrieb` und `technischePlanung` zuweisen) und jeden Task vor dem Ausfüllen über **Claim** übernehmen.

---

## 3. Google-Maps-REST-Anbindung (`AP-78`)

Der Script-Task **„Transportstrecke ermitteln (Google Maps)“** (`Script_Transport`) ruft die *Google Maps Distance Matrix API* ab (`Lager STANDWERK, Berlin` → eingegebener `messeort`) und berechnet:
* `transportKm` (Entfernung in km)
* `fahrzeitMinuten` (Fahrzeit in Minuten)
* `transportkosten` (`transportKm * 2,50 EUR`)

**Sicherheit & Demo-Fallback:** Im Repository ist bewusst **kein** API-Key hinterlegt.
* **Ohne API-Key (Standard im Test / Partnertest):** Der Prozess läuft fehlerfrei mit automatischen Fallback-Werten (`350 km`, `240 Min.`, `875 EUR`) weiter.
* **Mit eigenem API-Key (optional):** Vor dem Start von Camunda Run die Umgebungsvariable `GOOGLE_MAPS_API_KEY` setzen (oder beim Start als Prozessvariable `googleMapsApiKey` übergeben).

---

## 4. Schritt-für-Schritt-Test (Happy Path & Verzweigungen)

1. **Prozess starten (`Startformular_Auftrag_Bestellung.form`):**
   * *Start process* → **„Auftrag / Bestellung“**.
   * Beispielwerte: Kunde `Nordic Tech GmbH`, Ansprechpartner `Lena Lindqvist`, Telefon `+49 170 1234567`, E-Mail `l.lindqvist@nordictech.com`, Messe `IFA Berlin 2027`, Messeort `Messedamm 22, 14055 Berlin`, Standnummer `Halle 4.2, Stand B14`, Messetermin (zukünftiges Datum), Standgröße `48`, Komponenten z. B. `Digital Signage` + `Licht`, Budget `25000` → **Start**.
2. **Anfrage prüfen (`vertrieb`):**
   * *Optionaler Schleifentest:* „Angaben vollständig“ **nicht** setzen → Task *Fehlende Angaben beim Kunden nachfordern* → zurück zur Prüfung.
   * *Happy Path:* „Angaben vollständig“ setzen → **Complete**.
   * Automatisch läuft **„Transportstrecke ermitteln (Google Maps)“** (setzt `transportKm`, `fahrzeitMinuten`, `transportkosten`).
3. **Machbarkeit bewerten (`vertrieb`):**
   * Berechnete Transportdaten prüfen, „Auftrag machbar“ setzen → **Complete**. *(Ohne Haken: Absage-E-Mail → Ende „Auftrag abgelehnt“.)*
4. **Angebot erstellen → Kundenantwort erfassen (`vertrieb`):**
   * Angebotssumme (z. B. `38500`) und Angebotstext eintragen → **Complete** (Angebots-E-Mail wird im Log protokolliert).
   * In *Kundenantwort erfassen* (besitzt einen 10-Tage-Boundary-Timer `P10D`): „Angebot angenommen“ setzen → **Complete**.
   * Automatisch wird eine **Auftragsnummer** (`AT-JJJJ-NNNNN`) vergeben und der Subprozess **„Standplanung“** gestartet.
5. **Subprozess „Standplanung“ (`technischePlanung`):**
   * *Verfügbarkeit der Komponenten prüfen* (optional Zweig `Teilweise zu beschaffen` → *Fehlende Komponenten beschaffen*), *Standentwurf mit Kunden abstimmen* (inkl. optionaler Korrekturschleife), *Material und Personal reservieren* (setzt `projektleitung`), *Montageplan erstellen* (setzt `aufbautermin` – **wichtig:** ein Script-Task prüft automatisch, dass `aufbautermin` streng vor `messetermin` liegt; andernfalls springt der Prozess mit Hinweis zur Korrektur zurück!), *Montageplan freigeben*.
6. **Abschluss & External Task `auftrag-erfassen` (RPA-Bot 2):**
   * Nach Rückkehr aus dem Subprozess wird die Auftragsbestätigung protokolliert und die Instanz wartet am External Task **„Auftrag in Buchhaltung erfassen (RPA-Bot)“** (Topic `auftrag-erfassen`).
   * **Option A – Mit UiPath-Bot ausführen (Windows):** `rpa/RPA_Bot2_Buchhaltung/project.json` in UiPath Studio öffnen und `Main.xaml` starten (trägt den Auftrag in `rpa/Buchhaltung_STANDWERK.xlsx` ein und setzt `buchhaltungErfasst = true`, siehe [`rpa/README.md`](../../rpa/README.md)).
   * **Option B – Ohne UiPath manuell per REST abschließen (z. B. macOS/Linux oder Schnelltest):**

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
   # 1. Task abholen (Wert von "id" aus der Antwort kopieren)
   curl -s -X POST http://localhost:8080/engine-rest/external-task/fetchAndLock \
     -H "Content-Type: application/json" \
     -d '{"workerId":"test","maxTasks":1,"topics":[{"topicName":"auftrag-erfassen","lockDuration":60000}]}'

   # 2. Task abschließen (<ID> durch die kopierte Task-ID ersetzen)
   curl -s -X POST http://localhost:8080/engine-rest/external-task/<ID>/complete \
     -H "Content-Type: application/json" \
     -d '{"workerId":"test","variables":{"buchhaltungErfasst":{"value":true,"type":"Boolean"}}}'
   ```

   Danach erreicht die Prozessinstanz das Endereignis **„Auftrag erfasst“**.