# MAS-WS26-STANDWERK

Ausführbares Workflow- und RPA-Repository der **Gruppe 05 (STANDWERK)** im Modul *Modellierung von Anwendungssystemen* (WS 2026/27).

STANDWERK plant, realisiert und betreut Messestände mit vernetzter Medientechnik (Digital Signage, Licht, Audio, Lead-Terminals). Dieses Repository enthält alle ausführbaren **BPMN-2.0-Prozesse**, **Camunda Forms**, **REST-/Script-Tasks**, **Mock-Worker** sowie **UiPath-RPA-Bots** für **Camunda Platform 7.23.0 Run**.

---

## Schnellstart für den Partnertest (5 Schritte)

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
   - **Mock-Worker für External Tasks (Node.js 18+):**
     - Wertschöpfung: `node workflows/02_wertschoepfung/scripts/mock_external_tasks.js`
     - Recruiting: `node workflows/04_recruiting/scripts/mock_external_tasks.js`
     - Auftrag (`auftrag-erfassen`) & Service (`rpa-gutschrift`): Abschluss per PowerShell/curl in den jeweiligen Prozess-READMEs dokumentiert.

---

## Übersicht der 4 Kernprozesse (`workflows/`)

| Prozess | Ordner & Testanleitung | Verantwortlich | Hauptprozess / Subprozess (Process ID) | Formulare | REST & Automatisierung |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **1. Auftrag / Bestellung** | [`workflows/01_auftrag/`](workflows/01_auftrag/README.md) | Christoph Hollmann | `Process_Auftrag` / `Process_Standplanung` | 12 (`.form`, `latest`) | REST Google Maps Distance Matrix (Fallback `350 km`), Timer (`P10D`), External Task `auftrag-erfassen` (RPA-Bot 2) |
| **2. Wertschöpfung (Messestand umsetzen)** | [`workflows/02_wertschoepfung/`](workflows/02_wertschoepfung/README.md) | David Marcel Mayer | `Process_Wertschoepfung` / `Process_MedientechnikVorbereiten` | 18 (`.form`, `deployment`) | E-Mail Send Tasks (JS), External Tasks `github-standakte` & `rpa-standdaten` (Mock-Worker), **RPA-Bot 1** (Prozessstart 10 Instanzen) |
| **3. Service (Servicemeldung bearbeiten)** | [`workflows/03_service/`](workflows/03_service/README.md) | Anahita Karimi | `Process_Service` / `Process_StoerungBeheben` | 11 (`.form`, `deployment`) | REST Slack Incoming Webhook (Demo-Fallback), E-Mail Script Tasks (JS), External Task `rpa-gutschrift` |
| **4. Recruiting (Personal rekrutieren)** | [`workflows/04_recruiting/`](workflows/04_recruiting/README.md) | Candela Romina Orellana | `Personal_rekrutieren` / `Bewerbung_pruefen` | 10 (`.form`, `latest`) | REST Personio (2 Demo-Bewerbungen) & Slack (Demo-Fallback), Timer-Events, Multi-Instance Call Activity, 2 Recruiting-RPA-Bots |

*Alle 8 BPMN-Dateien sind ausführbar (`isExecutable="true"`), alle 51 Formulare sind Camunda Forms (`.form`) mit Bearbeitungshinweisen (Anforderung 4.4) und Task-Dokumentationen (Anforderung 4.1).*

---

## RPA-Automatisierung & Eingabedaten (`rpa/`)

Alle UiPath-Projekte, Simulations-Webapps sowie die Eingabetabellen für Aufgabe 3B sind zentral in **[rpa/README.md](rpa/README.md)** dokumentiert:

- **RPA-Bot 1 – Prozessstart (`AP-82` / `AP-83`, `02_wertschoepfung`):** [`rpa/wertschoepfung_bot1_prozessstart/`](rpa/wertschoepfung_bot1_prozessstart/README.md) + Eingabetabellen (`wertschoepfung_bot1_eingabedaten.csv` / `.xlsx`) – **umgesetzt & live getestet (10/10 Instanzen)**.
- **RPA-Bot 2 – Buchhaltung (`AP-84`, `01_auftrag`):** `rpa/RPA_Bot2_Buchhaltung/` + `rpa/Buchhaltung_STANDWERK.xlsx` (Topic `auftrag-erfassen`, Entwurf / in Arbeit).
- **Recruiting RPA-Bots (`04_recruiting`):**
  - [`rpa/Recruiting_Bot_Stellenanzeige/`](rpa/Recruiting_Bot_Stellenanzeige/README.md) (Topic `stellenanzeigeVeroeffentlichen`, inkl. LinkedIn-Simulation)
  - [`rpa/Recruiting_Bot_MitarbeiterAnlegen/`](rpa/Recruiting_Bot_MitarbeiterAnlegen/README.md) (Topic `mitarbeiterAnlegen`, inkl. Personalsystem-Simulation)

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
- [RPA-Automatisierung & Eingabedaten (AP-82 / AP-83)](rpa/README.md)
