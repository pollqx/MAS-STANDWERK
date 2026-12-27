# RPA-Automatisierung & Eingabedaten (`rpa/`)

**Projekt:** STANDWERK (Gruppe 05) – Modul *Modellierung von Anwendungssystemen* (WS 2026/27)  
**Stand:** 27.12.2026

Dieser Ordner enthält alle **5 vollständigen UiPath-Projektordner** (jeweils inkl. `project.json` und `Main.xaml`, gemäß Aufgabe 3, Punkt D) sowie alle zugehörigen **CSV-/Excel-Tabellen** und **lokalen Web-Simulationen** für **Aufgabe 3A** und **Aufgabe 3B**. Alle Bots nutzen **relative Pfade** und sind dadurch ohne Anpassung persönlicher Verzeichnisse lauffähig.

---

## 1. Übersicht aller 5 RPA-Bots

| Bot | Aufgabe | Prozess | UiPath-Projektordner | Eingabe- / Zieldatei bzw. Zielsystem | Auslöser / Topic & Rückgabe | Verantwortlich & Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| **Bot 1: Prozessinstanzen starten** | **3B** (`AP-82`, `AP-83`) | `02_wertschoepfung` (*Messestand umsetzen*) | [`wertschoepfung_bot1_prozessstart/`](wertschoepfung_bot1_prozessstart/README.md) | `wertschoepfung_bot1_eingabedaten.csv` / `.xlsx` (10 Aufträge `AT-2026-00101`–`00110`) | Direkter Start in UiPath → Browser-Login Tasklist (`demo`/`demo`) → 10× `wertschoepfung_start.form` | David Marcel Mayer – **umgesetzt & live getestet (10/10 Instanzen)** |
| **Bot 2: Auftrag in Buchhaltung erfassen** | **3A** (`AP-84`) | `01_auftrag` (*Auftrag / Bestellung*) | `RPA_Bot2_Buchhaltung/` ([Protokoll](RPA_Bot2_Buchhaltung/AENDERUNGSPROTOKOLL.md)) | `Buchhaltung_STANDWERK.xlsx` (Blatt `Tabellenblatt1`) | External Task `auftrag-erfassen` → setzt `buchhaltungErfasst = true` | Christoph Hollmann / David Marcel Mayer – **umgesetzt & live getestet** |
| **Bot 3: Gutschrift in Buchhaltung erfassen** | **3A** (`AP-85`, `AP-100`) | `03_service` (*Servicemeldung bearbeiten*) | `RPA_GutschriftErfassen/` | `Buchhaltungstabelle_bot3.xlsx` (Blatt `Tabelle1`) | External Task `rpa-gutschrift` → setzt `gutschriftNummer` (`GS-...`) | Anahita Karimi – **umgesetzt & live getestet** |
| **Bot 4: Stellenanzeige veröffentlichen** | **3A** | `04_recruiting` (*Personal rekrutieren*) | [`Recruiting_Bot_Stellenanzeige/`](Recruiting_Bot_Stellenanzeige/README.md) | `Ressourcen/JobPortal_LinkedIn_Simulation.html` (Chrome) | External Task `stellenanzeigeVeroeffentlichen` → setzt `stellenanzeigeId`, `stellenanzeigeVeroeffentlichtAm` | Candela Romina Orellana – **umgesetzt & getestet** |
| **Bot 5: Mitarbeiter im Personalsystem anlegen** | **3A** | `04_recruiting` (*Personal rekrutieren*) | [`Recruiting_Bot_MitarbeiterAnlegen/`](Recruiting_Bot_MitarbeiterAnlegen/README.md) | `Ressourcen/Personalsystem_Simulation.html` (Chrome) | External Task `mitarbeiterAnlegen` → setzt `personalnummer` (`SW-...`) | Candela Romina Orellana – **umgesetzt & getestet** |

### Tabellen im Ordner `rpa/`

| Datei | Zugehöriger Bot | Zweck |
| :--- | :--- | :--- |
| `wertschoepfung_bot1_eingabedaten.csv` | **Bot 1** (`02_wertschoepfung`, 3B) | Primäre UTF-8-CSV-Eingabetabelle mit 10 validen Messestand-Aufträgen (19 Spalten 1:1 abgestimmt auf `wertschoepfung_start.form`; ohne Excel-Installation lesbar) |
| `wertschoepfung_bot1_eingabedaten.xlsx` | **Bot 1** (`02_wertschoepfung`, 3B) | Inhaltsgleiche Excel-Arbeitsmappe (Blatt `Startdaten_Wertschoepfung`) als alternatives Eingabeformat für Bot 1 |
| `Buchhaltung_STANDWERK.xlsx` | **Bot 2** (`01_auftrag`, 3A) | Buchhaltungstabelle (Blatt `Tabellenblatt1`, 7 Spalten) zur Erfassung bestätigter Aufträge inkl. Anzahlungsrechnungs-Status |
| `Buchhaltungstabelle_bot3.xlsx` | **Bot 3** (`03_service`, 3A) | Buchhaltungstabelle (Blatt `Tabelle1`, mit vorbereiteten Testaufträgen wie `AT-2026-00123`) zur Verbuchung genehmigter Gutschriften |

---

## 2. Kurzbeschreibung & Ausführung der einzelnen Bots

### 2.1 Bot 1 – Prozessinstanzen starten (`wertschoepfung_bot1_prozessstart`, Aufgabe 3B)

* **Zweck:** Meldet sich automatisch in der lokalen Camunda-7-Tasklist (`http://localhost:8080/camunda/app/tasklist/default/`, Login `demo` / `demo`) an, liest die 10 Datensätze aus `..\wertschoepfung_bot1_eingabedaten.csv` (oder `.xlsx`) ein, füllt alle 19 Felder von `wertschoepfung_start.form` aus und startet 10 Instanzen von **„Messestand umsetzen“**. Fehlerhafte Zeilen werden protokolliert und übersprungen (`TryCatch` mit Modal-Recovery).
* **Besonderheit:** Nutzt Chromium `WebDriverMode="DevTools"` (Microsoft Edge als Standard, alternativ Chrome über `in_Browser`) – keine manuelle Installation einer Browsererweiterung nötig.
* **Vollständige Anleitung & Testprotokoll:** **[`wertschoepfung_bot1_prozessstart/README.md`](wertschoepfung_bot1_prozessstart/README.md)**

---

### 2.2 Bot 2 – Auftrag in Buchhaltung erfassen (`RPA_Bot2_Buchhaltung`, Aufgabe 3A)

Dieser UiPath-Bot ruft offene External Tasks vom Topic `auftrag-erfassen` aus Camunda Platform Run ab, trägt die Auftragsdaten in `Buchhaltung_STANDWERK.xlsx` ein, prüft per Read-Back die geschriebene Zeile (bei Fehlern bis zu 3 Wiederholungsversuche, danach `failure`-Meldung an Camunda) und meldet den Task als abgeschlossen zurück (`buchhaltungErfasst = true`). Detailprotokoll siehe **[`RPA_Bot2_Buchhaltung/AENDERUNGSPROTOKOLL.md`](RPA_Bot2_Buchhaltung/AENDERUNGSPROTOKOLL.md)**.

#### Voraussetzungen & Pakete
* **Windows** mit **UiPath Studio** (`UiPath.System.Activities`, `UiPath.WebAPI.Activities`, `UiPath.Excel.Activities` – werden beim Öffnen von `project.json` automatisch wiederhergestellt).
* Laufendes **Camunda Platform Run 7.23.0** auf `http://localhost:8080` mit deploytem Prozess `01_auftrag` (`Auftrag_Bestellung.bpmn`, `Standplanung.bpmn` + 12 `.form`-Dateien, siehe [`../workflows/01_auftrag/README.md`](../workflows/01_auftrag/README.md)).

#### Zieldatei `Buchhaltung_STANDWERK.xlsx` prüfen
Die Datei liegt unter `rpa/Buchhaltung_STANDWERK.xlsx` (relativer Standardpfad `..\Buchhaltung_STANDWERK.xlsx` über `in_ExcelPfad`):
* **Tabellenblattname:** `Tabellenblatt1` (`in_SheetName`)
* **Spalten in Zeile 1:** `Auftragsnummer`, `Kundenname`, `Ansprechpartner`, `Messe`, `Auftragswert_EUR`, `Anzahlungsrechnung_Status`, `Erfassungsdatum`
* **Wichtig:** Excel-Datei vor der Ausführung schließen, damit sie nicht durch Excel gesperrt ist.

#### Ausführung (Schritt für Schritt)
1. Camunda Run starten (`start.bat --rest`).
2. Prozess **„Auftrag / Bestellung“** in der Tasklist bis zum External Task *„Auftrag in Buchhaltung erfassen (RPA-Bot)“* (Topic `auftrag-erfassen`) durchlaufen.
3. In UiPath Studio `rpa/RPA_Bot2_Buchhaltung/project.json` öffnen und **`Main.xaml` ausführen**.
4. **Ergebnis:** Im UiPath-Log erscheint `Auftrag AT-... in Buchhaltung erfasst (...)`, in `Buchhaltung_STANDWERK.xlsx` (`Tabellenblatt1`) wurde die neue Zeile angehängt und verifiziert, und die Prozessinstanz endet im Camunda Cockpit mit `buchhaltungErfasst = true`.

---

### 2.3 Bot 3 – Gutschrift in Buchhaltung erfassen (`RPA_GutschriftErfassen`, Aufgabe 3A)

* **Zweck:** Übernimmt im Service-Prozess (`03_service`) bei berechtigten Reklamationen den External Task *„Gutschrift in Buchhaltung erfassen“* (Topic `rpa-gutschrift`).
* **Ablauf:**
  1. Holt über `POST /engine-rest/external-task/fetchAndLock` einen offenen Task inkl. `auftragsnummer`, `gutschriftBetrag` und `gutschriftBegruendung` ab (ist kein Task offen, protokolliert der Bot `Keine Gutschrift offen` und beendet sich fehlerfrei).
  2. Erzeugt eine eindeutige Gutschriftnummer (`GS-JJJJMMTT-hhmmss`, z. B. `GS-20261216-235850`).
  3. Öffnet `..\Buchhaltungstabelle_bot3.xlsx` (`in_ExcelPfad`, Blatt `Tabelle1`), sucht die Zeile zur `auftragsnummer` (z. B. `AT-2026-00123`) und trägt Gutschriftbetrag (Spalte D), Begründung (Spalte E) sowie Gutschriftnummer (Spalte F) ein.
  4. Meldet `gutschriftNummer` über `POST /engine-rest/external-task/{id}/complete` an Camunda zurück.
* **Ausführung:** `Buchhaltungstabelle_bot3.xlsx` geschlossen halten → `rpa/RPA_GutschriftErfassen/project.json` in UiPath Studio öffnen → **F5 / Ausführen** drücken.
* **Vollständige Einrichtung & Testfall 4:** **[`workflows/03_service/README.md` (Abschnitt 5 & 6.3)](../workflows/03_service/README.md#5-rpa-bot-gutschrift-erfassen-einrichten)**

---

### 2.4 Bot 4 – Stellenanzeige veröffentlichen (`Recruiting_Bot_Stellenanzeige`, Aufgabe 3A)

* **Zweck:** Holt im Recruiting-Prozess (`04_recruiting`) offene External Tasks vom Topic `stellenanzeigeVeroeffentlichen` ab, öffnet in Google Chrome die lokale Jobportal-Simulation (`Ressourcen/JobPortal_LinkedIn_Simulation.html`), überträgt alle 9 Anzeigenfelder, veröffentlicht die Anzeige, liest die generierte `#anzeigeId` aus und schließt den Task mit `stellenanzeigeId` und `stellenanzeigeVeroeffentlichtAm` ab.
* **Hinweis:** In der Chrome-Erweiterung von UiPath muss *„Zugriff auf Datei-URLs zulassen“* aktiv sein; der Mock-Worker `workflows/04_recruiting/scripts/mock_external_tasks.js` darf während des Bot-Tests nicht gleichzeitig laufen.
* **Vollständige Anleitung:** **[`Recruiting_Bot_Stellenanzeige/README.md`](Recruiting_Bot_Stellenanzeige/README.md)**

---

### 2.5 Bot 5 – Mitarbeiter im Personalsystem anlegen (`Recruiting_Bot_MitarbeiterAnlegen`, Aufgabe 3A)

* **Zweck:** Holt nach Vertragsannahme im Recruiting-Prozess (`04_recruiting`) offene External Tasks vom Topic `mitarbeiterAnlegen` ab, öffnet die lokale Personalsystem-Simulation (`Ressourcen/Personalsystem_Simulation.html`) in Google Chrome, trägt die 8 Vertrags- und Stammdaten ein, speichert den Datensatz, liest die vergebene `#personalnummer` (z. B. `SW-1001`) aus und meldet `personalnummer` an Camunda zurück.
* **Vollständige Anleitung:** **[`Recruiting_Bot_MitarbeiterAnlegen/README.md`](Recruiting_Bot_MitarbeiterAnlegen/README.md)**