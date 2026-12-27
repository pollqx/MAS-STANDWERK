# MAS-WS26-STANDWERK

Ausführbares Workflow- und RPA-Repository der **Gruppe 05 (STANDWERK)** im Modul *Modellierung von Anwendungssystemen* (WS 2026/27).

STANDWERK plant, realisiert und betreut Messestände mit vernetzter Medientechnik (Digital Signage, Licht, Audio, Lead-Terminals). Dieses Repository enthält alle ausführbaren **BPMN-2.0-Prozesse**, **Camunda Forms**, **REST-/Script-Tasks**, **Mock-Worker** sowie **UiPath-RPA-Bots** für **Camunda Platform 7.23.0 Run**.

---

## Zuordnung zu den Teilaufgaben 3A, 3B und 3C (Aufgabe 3, Punkt D)

| Teilaufgabe | Inhalt gemäß Aufgabenbeschreibung | Zugeordnete Ordner & Dateien |
| :--- | :--- | :--- |
| **3A** | **Ausführbare Workflows, Formulare, REST-Anbindungen & prozessintegrierte RPA-Bots** (lokal ausführbar in Camunda 7 Run) | • **Prozesse & Formulare (8 `.bpmn`, 51 `.form`, REST-/JS-Tasks, Mock-Worker):** [`workflows/01_auftrag/`](workflows/01_auftrag/README.md), [`workflows/02_wertschoepfung/`](workflows/02_wertschoepfung/README.md), [`workflows/03_service/`](workflows/03_service/README.md), [`workflows/04_recruiting/`](workflows/04_recruiting/README.md)<br>• **4 prozessintegrierte UiPath-Bots inkl. Zieltabellen / Simulationen:** `rpa/RPA_Bot2_Buchhaltung/` + `rpa/Buchhaltung_STANDWERK.xlsx` (`01_auftrag`), `rpa/RPA_GutschriftErfassen/` + `rpa/Buchhaltungstabelle_bot3.xlsx` (`03_service`), [`rpa/Recruiting_Bot_Stellenanzeige/`](rpa/Recruiting_Bot_Stellenanzeige/README.md) & [`rpa/Recruiting_Bot_MitarbeiterAnlegen/`](rpa/Recruiting_Bot_MitarbeiterAnlegen/README.md) (`04_recruiting`) – Übersicht in **[`rpa/README.md`](rpa/README.md)**<br>• **Setup, Konventionen & E2E-Tests:** [`docs/setup-camunda-run.md`](docs/setup-camunda-run.md), [`docs/workflow-conventions.md`](docs/workflow-conventions.md), [`tests/`](tests/README.md) |
| **3B** | **RPA-Bot zum Login in der Camunda Tasklist & Start von 10 Prozessinstanzen** inkl. Eingabetabelle | • **Vollständiges UiPath-Projekt (RPA-Bot 1):** [`rpa/wertschoepfung_bot1_prozessstart/`](rpa/wertschoepfung_bot1_prozessstart/README.md) (automatisierter Tasklist-Login `demo`/`demo` & Start von 10 Instanzen für `02_wertschoepfung`)<br>• **Eingabetabellen (10 Datensätze `AT-2026-00101`–`00110`, 19 Felder):** `rpa/wertschoepfung_bot1_eingabedaten.csv` und `rpa/wertschoepfung_bot1_eingabedaten.xlsx` |
| **3C** | **Test der Workflows einer Partnergruppe** anhand der Moodle-Checkliste (Peer-Review Team 12) | • **Ausgefüllte Prüfchecklisten / Bewertungsbögen zu allen 4 Prozessen der Partnergruppe (Team 12):** Abgelegt im Team-Projektraum (`3C_PeerReview_Team12/`) sowie im zugehörigen Ordner `3C_PeerReview_Team12/` des Moodle-Abgabepakets (kein Fremdcode im eigenen Git-Repository)<br>• **Einstieg für den Gegentest unserer Workflows:** Abschnitt *Schnellstart* unten sowie die 4 Prozess-READMEs unter `workflows/` |

---

## Schnellstart für lokale Ausführung & Partnertest (5 Schritte)

1. **Repository aktualisieren:**
   ```bash
   git pull origin main
   ```
2. **Camunda 7.23.0 Run starten (mit Java 17 oder Java 21 LTS – kein Java 25!):**
   - Vollständige Anleitung für Windows, macOS und Linux: **[docs/setup-camunda-run.md](docs/setup-camunda-run.md)**
   - Webapps öffnen unter `http://localhost:8080/camunda` (Login: **`demo` / `demo`**).
3. **Aufgaben sichtbar machen (Tasklist):**
   - **Schnellste Option für den Partnertest:** In der Tasklist links den Filter **All tasks** auswählen und jeden User Task vor dem Ausfüllen über **Claim** übernehmen.
   - **Optional mit Benutzergruppen:** In *Admin → Groups* die Gruppen aus [docs/setup-camunda-run.md (Abschnitt 4)](docs/setup-camunda-run.md#4-anmeldung--standwerk-benutzergruppen-alle-systeme) anlegen und `demo` zuweisen.
4. **Prozesse & Formulare deployen:**
   - **Empfohlen (Auto-Deployment aller 4 Prozesse auf einmal):** Alle `.bpmn`- und `.form`-Dateien der jeweiligen Prozesse in `configuration/resources/` von Camunda Run kopieren (bei `02_wertschoepfung` und `03_service` wegen `Binding: deployment` alle Dateien je Prozess gemeinsam deployen) und Camunda Run neu starten.
   - **Alternativ per Camunda Modeler 5.52.0:** Hauptprozess öffnen → **Deploy** → unter *Include additional files* den zugehörigen Subprozess sowie **alle** `.form`-Dateien desselben Prozessordners mit auswählen.
5. **External Tasks & REST-Anbindungen testen:**
   - **Keine API-Keys erforderlich:** Aus Sicherheitsgründen liegen keine Zugangsdaten im Repository. Alle REST-Anbindungen (**Google Maps**, **Slack**, **Personio**) laufen ohne Umgebungsvariablen automatisch im dokumentierten **Demo-/Fallback-Modus** weiter.
   - **Mock-Worker bzw. manueller REST-Abschluss (ohne UiPath, Node.js 18+):**
     - Wertschöpfung: `node workflows/02_wertschoepfung/scripts/mock_external_tasks.js`
     - Recruiting: `node workflows/04_recruiting/scripts/mock_external_tasks.js`
     - Auftrag (`auftrag-erfassen`) & Service (`rpa-gutschrift`): Ausführung per UiPath-Bot (Bot 2 / Bot 3) oder manueller Abschluss per PowerShell/curl in den jeweiligen Prozess-READMEs dokumentiert.

---

## Übersicht der 4 Kernprozesse (`workflows/`)

| Prozess | Ordner & Testanleitung | Verantwortlich | Hauptprozess / Subprozess (Process ID) | Formulare | REST & Automatisierung |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **1. Auftrag / Bestellung** | [`workflows/01_auftrag/`](workflows/01_auftrag/README.md) | Christoph Hollmann | `Process_Auftrag` / `Process_Standplanung` | 12 (`.form`, `latest`) | REST Google Maps Distance Matrix (Fallback `350 km`), Timer (`P10D`), External Task `auftrag-erfassen` (**RPA-Bot 2**) |
| **2. Wertschöpfung (Messestand umsetzen)** | [`workflows/02_wertschoepfung/`](workflows/02_wertschoepfung/README.md) | David Marcel Mayer | `Process_Wertschoepfung` / `Process_MedientechnikVorbereiten` | 18 (`.form`, `deployment`) | E-Mail Send Tasks (JS), External Tasks `github-standakte` & `rpa-standdaten` (Mock-Worker), **RPA-Bot 1** (Prozessstart 10 Instanzen) |
| **3. Service (Servicemeldung bearbeiten)** | [`workflows/03_service/`](workflows/03_service/README.md) | Anahita Karimi | `Process_Service` / `Process_StoerungBeheben` | 11 (`.form`, `deployment`) | REST Slack Incoming Webhook (Demo-Fallback), E-Mail Script Tasks (JS), External Task `rpa-gutschrift` (**RPA-Bot 3**) |
| **4. Recruiting (Personal rekrutieren)** | [`workflows/04_recruiting/`](workflows/04_recruiting/README.md) | Candela Romina Orellana | `Personal_rekrutieren` / `Bewerbung_pruefen` | 10 (`.form`, `latest`) | REST Personio (2 Demo-Bewerbungen) & Slack (Demo-Fallback), Timer-Events, Multi-Instance Call Activity, **RPA-Bots 4 & 5** |

*Alle 8 BPMN-Dateien sind ausführbar (`isExecutable="true"`), alle 51 Formulare sind Camunda Forms (`.form`) mit Bearbeitungshinweisen (Anforderung 4.4) und Task-Dokumentationen (Anforderung 4.1).*

---

## RPA-Automatisierung & Eingabedaten (`rpa/`)

Alle **5 vollständigen UiPath-Projekte**, Simulations-Webapps sowie die CSV-/Excel-Tabellen für Aufgabe 3A und 3B sind zentral in **[rpa/README.md](rpa/README.md)** dokumentiert:

- **RPA-Bot 1 – Prozessstart (Aufgabe 3B, `AP-82` / `AP-83`, `02_wertschoepfung`):** [`rpa/wertschoepfung_bot1_prozessstart/`](rpa/wertschoepfung_bot1_prozessstart/README.md) + Eingabetabellen (`rpa/wertschoepfung_bot1_eingabedaten.csv` / `.xlsx`) – **umgesetzt & live getestet (10/10 Instanzen)**.
- **RPA-Bot 2 – Auftrag in Buchhaltung erfassen (Aufgabe 3A, `AP-84`, `01_auftrag`):** `rpa/RPA_Bot2_Buchhaltung/` ([Änderungs- & Testprotokoll](rpa/RPA_Bot2_Buchhaltung/AENDERUNGSPROTOKOLL.md)) + `rpa/Buchhaltung_STANDWERK.xlsx` (Topic `auftrag-erfassen`, inkl. Read-Back-Verifikation & 3x Retry) – **umgesetzt & live getestet**.
- **RPA-Bot 3 – Gutschrift in Buchhaltung erfassen (Aufgabe 3A, `AP-85` / `AP-100`, `03_service`):** `rpa/RPA_GutschriftErfassen/` + `rpa/Buchhaltungstabelle_bot3.xlsx` (Topic `rpa-gutschrift`, Details in [`workflows/03_service/README.md` (Abschnitt 5)](workflows/03_service/README.md#5-rpa-bot-gutschrift-erfassen-einrichten)) – **umgesetzt & live getestet**.
- **RPA-Bots 4 & 5 – Recruiting (Aufgabe 3A, `04_recruiting`):**
  - **Bot 4 (Stellenanzeige):** [`rpa/Recruiting_Bot_Stellenanzeige/`](rpa/Recruiting_Bot_Stellenanzeige/README.md) (Topic `stellenanzeigeVeroeffentlichen`, inkl. LinkedIn-Simulation) – **umgesetzt & getestet**.
  - **Bot 5 (Mitarbeiteranlage):** [`rpa/Recruiting_Bot_MitarbeiterAnlegen/`](rpa/Recruiting_Bot_MitarbeiterAnlegen/README.md) (Topic `mitarbeiterAnlegen`, inkl. Personalsystem-Simulation) – **umgesetzt & getestet**.

---

## Optionale Umgebungsvariablen für Live-REST-Tests

Ohne gesetzte Umgebungsvariablen laufen alle Prozesse **fehlerfrei im Demo-/Fallback-Modus**:

| Variable | Prozess | Wirkung bei gesetzter Variable | Verhalten ohne Variable |
| :--- | :--- | :--- | :--- |
| `GOOGLE_MAPS_API_KEY` | `01_auftrag` | Echte Distanz-/Fahrzeitabfrage via Google Maps Distance Matrix API | Fallback `350 km` / `240 Min.` |
| `STANDWERK_SLACK_WEBHOOK` | `03_service`, `04_recruiting` | Echter HTTP-POST an Slack Incoming Webhook | Log-Ausgabe + Variable `slackStatus` |
| `STANDWERK_PERSONIO_TOKEN` | `04_recruiting` | Abruf realer Bewerbungen aus Personio | 2 Demo-Bewerbungen (*Jonas Weber*, *Lea Schmidt*) |

---

## Weitere Dokumentation

- [Lokales Setup: Camunda 7 Run (AP-59)](docs/setup-camunda-run.md)
- [Ablage-, Namens- und Versionsregeln (AP-60)](docs/workflow-conventions.md)
- [RPA-Automatisierung & Eingabedaten – Alle 5 Bots (AP-82 bis AP-85, AP-100)](rpa/README.md)
- [Ende-zu-Ende-Tests & Testprotokolle (AP-87)](tests/README.md)
