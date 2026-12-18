# RPA-Automatisierung & Eingabedaten (UiPath)

**Projekt:** STANDWERK (Gruppe 05) – Modul Modellierung von Anwendungssystemen  
**Redaktion & Bot 1:** David Marcel Mayer · **Stand:** 18.12.2026

Dieses Dokument ist das zentrale **Living Document** für den Ordner `rpa/` und beschreibt alle im Projekt umgesetzten UiPath-Bots sowie die zugehörigen Eingabe- und Testdatentabellen (Aufgabe 3A & 3B).

---

## 1. Übersicht der RPA-Artefakte im Ordner `rpa/`

| Bot / Artefakt | Arbeitspaket | Prozess | Datei / Unterordner | Topic / Auslöser | Status / Zweck |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Eingabetabelle für Bot 1** | `AP-83` | `02_wertschoepfung` | `wertschoepfung_bot1_eingabedaten.csv`<br>`wertschoepfung_bot1_eingabedaten.xlsx` | Eingabe für Bot 1 | **Umgesetzt & getestet:** 10 valide Messestand-Aufträge (`AT-2026-00101` bis `AT-2026-00110`), 1:1 abgestimmt auf `wertschoepfung_start.form` |
| **RPA-Bot 1 (Aufgabe 3B)** | `AP-82` | `02_wertschoepfung` | [`wertschoepfung_bot1_prozessstart/`](wertschoepfung_bot1_prozessstart/README.md) | Manueller Start (Tasklist UI) | **Umgesetzt & live getestet:** Vollständiges UiPath-Projekt (`Main.xaml`) für Camunda-Login (`demo`/`demo`) und Start von 10 Prozessinstanzen aus CSV/Excel inkl. Fehler-Recovery |
| **RPA-Bot 2 (Buchhaltung)** | `AP-84` | `01_auftrag` | `RPA_Bot2_Buchhaltung/`<br>`Buchhaltung_STANDWERK.xlsx` | `auftrag-erfassen` | **Entwurf / ungetestet (Christoph Hollmann):** External-Task-Bot zum Eintragen von Aufträgen in `Buchhaltung_STANDWERK.xlsx` (im Partnertest manuell per REST abschließbar, siehe [`workflows/01_auftrag/README.md`](../workflows/01_auftrag/README.md)) |
| **Recruiting-Bot: Stellenanzeige** | Recruiting RPA | `04_recruiting` | [`Recruiting_Bot_Stellenanzeige/`](Recruiting_Bot_Stellenanzeige/README.md) | `stellenanzeigeVeroeffentlichen` | **Umgesetzt (Candela Romina Orellana):** External-Task-Bot zur Veröffentlichung der Stellenanzeige in lokaler LinkedIn-Simulation |
| **Recruiting-Bot: Mitarbeiter anlegen** | Recruiting RPA | `04_recruiting` | [`Recruiting_Bot_MitarbeiterAnlegen/`](Recruiting_Bot_MitarbeiterAnlegen/README.md) | `mitarbeiterAnlegen` | **Umgesetzt (Candela Romina Orellana):** External-Task-Bot zur Anlage neuer Mitarbeitender in lokaler Personalsystem-Simulation |
| **RPA-Bot Service (Gutschrift)** | `AP-85` | `03_service` | *(in Arbeit auf Feature-Branch durch Anahita Karimi)* | `rpa-gutschrift` | Prozessintegrierter External-Task-Bot (im Partnertest per PowerShell/curl abschließbar, siehe [`workflows/03_service/README.md`](../workflows/03_service/README.md)) |

---

## 2. Eingabetabelle für Bot 1 (`AP-83`)

### 2.1 Enthaltene Dateien & Begründung der Formate

| Datei | Format | Zweck & technische Begründung |
| :--- | :--- | :--- |
| `wertschoepfung_bot1_eingabedaten.csv` | CSV (UTF-8 ohne BOM, Komma-separiert nach RFC 4180) | Primäre Eingabedatei für UiPath (*Read CSV* mit `Encoding: "utf-8"`). Funktioniert auf jedem Testrechner auch ohne installiertes Microsoft Excel und wird in GitHub direkt als Tabelle dargestellt. Ohne UTF-8-BOM am Dateianfang bleibt der erste Spaltenname `auftragsnummer` frei von unsichtbaren Steuerzeichen. |
| `wertschoepfung_bot1_eingabedaten.xlsx` | Excel-Arbeitsmappe (Blatt `Startdaten_Wertschoepfung`) | Inhaltsgleiche Datei für *Read Range Workbook* in UiPath bzw. zur Sichtung in Excel. Alle Text-, Telefon- und Datumsfelder sind explizit als Textzellen (`inlineStr`) gespeichert, damit Excel führende `+`-Zeichen bei Telefonnummern (`+49 ...`) nicht als Formel fehlinterpretiert und ISO-Datumsangaben (`YYYY-MM-DD`) nicht umformatiert. |

### 2.2 Spaltenaufbau & 1:1-Abgleich mit `wertschoepfung_start.form`

Die Spaltennamen in Zeile 1 entsprechen **1:1 den technischen Variablennamen (`key`)** aller 19 Eingabefelder in [`workflows/02_wertschoepfung/forms/wertschoepfung_start.form`](../workflows/02_wertschoepfung/forms/wertschoepfung_start.form). Sämtliche Werte halten die Validierungsregeln des Startformulars ein:

| Nr. | Spaltenname (`key`) | Formular-Typ | Prüfregel im Startformular | Umsetzung in den 10 Datensätzen |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `auftragsnummer` | `textfield` | Pflicht, 13 Zeichen, `^AT-[0-9]{4}-[0-9]{5}$` | `AT-2026-00101` bis `AT-2026-00110` (keine Überschneidung mit dem manuellen Testfall `AT-2026-00123`) |
| 2 | `kundenname` | `textfield` | Pflicht, 1–100 Zeichen | 10 B2B-Ausstellerfirmen |
| 3 | `messename` | `textfield` | Pflicht, 1–100 Zeichen | 10 verschiedene Fachmessen (2027) |
| 4 | `messeort` | `textfield` | Pflicht, 3–150 Zeichen | Vollständige Messeadresse mit PLZ und Ort |
| 5 | `standnummer` | `textfield` | Pflicht, **1–20 Zeichen** | Maximal 20 Zeichen eingehalten (18–20 Zeichen, z. B. `Halle 4.2, Stand B14`) |
| 6 | `standflaecheQm` | `number` | Pflicht, Ganzzahl `4`–`2000` | Ganzzahlen zwischen `24` und `180` |
| 7 | `aufbaubeginn` | `datetime` (`date`) | Pflicht | ISO-Datum `YYYY-MM-DD` (jeweils 2–3 Tage vor Messebeginn) |
| 8 | `messebeginn` | `datetime` (`date`) | Pflicht | ISO-Datum `YYYY-MM-DD` (immer nach `aufbaubeginn`) |
| 9 | `projektleitung` | `textfield` | Pflicht, 1–100 Zeichen | Verantwortliche Projektleitung bei STANDWERK |
| 10 | `hauptkomponente` | `select` | Pflicht (`digital_signage`, `licht`, `audio`, `lead_terminal`, `komplettpaket`) | Alle 5 Auswahlwerte sind über die 10 Zeilen abgedeckt |
| 11 | `digitalSignage` | `checkbox` | Boolean (`true` / `false`) | Fachlich passend zum gewählten Schwerpunkt gesetzt |
| 12 | `lichtsteuerung` | `checkbox` | Boolean (`true` / `false`) | Passend zum Auftrag gesetzt |
| 13 | `audioSystem` | `checkbox` | Boolean (`true` / `false`) | Passend zum Auftrag gesetzt |
| 14 | `leadTerminal` | `checkbox` | Boolean (`true` / `false`) | Passend zum Auftrag gesetzt |
| 15 | `kundeninhalteBereitgestellt` | `checkbox` | Boolean (`true` / `false`) | Gemischt (`true` und `false`), um nachgelagerte Freigabe-/Änderungspfade testen zu können |
| 16 | `sonderanforderungen` | `textarea` | Optional, max. 1000 Zeichen | Einzeilige Technikhinweise ohne eckige Klammern (vermeidet Sondertasten-Konflikte bei UiPath *Type Into*) |
| 17 | `ansprechpartner` | `textfield` | Pflicht, 1–100 Zeichen | Kontaktperson beim Aussteller |
| 18 | `telefon` | `textfield` | Pflicht, max. 20 Zeichen, `^[0-9 +]+$` | Nur `+`, Ziffern und Leerzeichen (15 Zeichen, z. B. `+49 170 4120101` – keine Bindestriche/Schrägstriche) |
| 19 | `email` | `textfield` | Pflicht, max. 100 Zeichen, `validationType: "email"` | Gültige geschäftliche E-Mail-Adressen ohne Umlaute |

### 2.3 Schnittstellenhinweise für RPA-Bot 1 (`AP-82`)

* **Dropdown `hauptkomponente` (*Schwerpunkt Medientechnik*):**  
  Zuordnung zwischen Tabellenwert (`value`) und sichtbarem Auswahltext (`label`) in der Camunda-Tasklist:
  * `digital_signage` → **Digital Signage**
  * `licht` → **Licht**
  * `audio` → **Audio**
  * `lead_terminal` → **Lead-Terminal**
  * `komplettpaket` → **Komplettpaket**
* **Checkboxen (`true` / `false`):**  
  Da im Startformular alle 5 Checkboxen mit `defaultValue: false` vorbelegt sind, klickt der Bot eine Checkbox nur an, wenn der Tabellenwert `true` ist.
* **Datumsfelder (`aufbaubeginn`, `messebeginn`):**  
  Als eindeutiges ISO-Datum `YYYY-MM-DD` gespeichert, damit es unabhängig von deutschen oder englischen Systemeinstellungen keine Verwechslung von Tag und Monat gibt.

---

## 3. RPA-Bot 1: Prozessinstanzen starten (`AP-82`, Aufgabe 3B)

Das vollständige UiPath-Projekt liegt unter [`rpa/wertschoepfung_bot1_prozessstart/`](wertschoepfung_bot1_prozessstart/) (Detaildokumentation siehe [`wertschoepfung_bot1_prozessstart/README.md`](wertschoepfung_bot1_prozessstart/README.md)).

### 3.1 Kernmerkmale der Umsetzung
* **Eingabeformate:** Liest standardmäßig `..\wertschoepfung_bot1_eingabedaten.csv` (UTF-8) über *Read CSV* ein; bei Übergabe von `..\wertschoepfung_bot1_eingabedaten.xlsx` erfolgt automatisch das Einlesen des Blatts `Startdaten_Wertschoepfung` über *Read Range Workbook* (ohne Excel-Installation).
* **Null-Setup-Browserautomatisierung:** Nutzt Modern UI Automation (`NApplicationCard`) mit `WebDriverMode="DevTools"` und `InteractionMode="DebuggerApi"` (Standardbrowser `Edge`, über `in_Browser` auf `Chrome` umschaltbar) – keine manuelle Installation der UiPath-Browsererweiterung erforderlich.
* **Robuster Login & sprachunabhängige Selektoren:** Prüft per `NCheckState`, ob das Camunda-Loginformular (`signinForm`) sichtbar ist, meldet sich bei Bedarf mit `demo`/`demo` an und steuert alle UI-Elemente über stabile, DE/EN-unabhängige CSS-/ID-Selektoren.
* **Locale-unabhängige Datumsfelder & `form-js`-Dropdown:** Liest das vom Browser erwartete Datumsformat dynamisch aus dem `placeholder`-Attribut von `Field_Start_aufbaubeginn-date` und steuert das Custom-Dropdown `Field_Start_hauptkomponente` sowie alle 5 Checkboxen deterministisch an.
* **Fehlertoleranz (Fachkonzept D.3):** Jeder Datensatz ist in ein eigenes `TryCatch` gekapselt. Validierungsfehler (deaktivierter *Start*-Button) oder Datenfehler werden protokolliert (`out_FehlerhafteZeilen`), das geöffnete Modal automatisch per Recovery geschlossen und die verbleibenden Zeilen nahtlos weiterverarbeitet.

### 3.2 Schnellstart (UiPath Studio)
1. Camunda 7.23.0 Run lokal starten (`http://localhost:8080/camunda`) und alle 20 Dateien aus `workflows/02_wertschoepfung/` deployen.
2. `rpa/wertschoepfung_bot1_prozessstart/project.json` in **UiPath Studio** öffnen und auf **Ausführen** / **Debug** klicken (alle Argumente sind vorbelegt).
3. Im Camunda Cockpit kontrollieren, dass 10 neue Prozessinstanzen von **„Messestand umsetzen“** (`AT-2026-00101` bis `AT-2026-00110`) im ersten User Task (`Task_Detailplanung`) anstehen.

---

## 4. Weitere prozessintegrierte RPA-Bots (External Tasks)

### 4.1 Recruiting-Bots (`04_recruiting`, Candela Romina Orellana)
* **[`Recruiting_Bot_Stellenanzeige/`](Recruiting_Bot_Stellenanzeige/README.md):** Holt offene External Tasks vom Topic `stellenanzeigeVeroeffentlichen` ab, veröffentlicht die Stellenanzeige in der lokalen Simulation `Ressourcen/JobPortal_LinkedIn_Simulation.html` und meldet `stellenanzeigeId` sowie `stellenanzeigeVeroeffentlichtAm` an Camunda zurück.
* **[`Recruiting_Bot_MitarbeiterAnlegen/`](Recruiting_Bot_MitarbeiterAnlegen/README.md):** Holt offene External Tasks vom Topic `mitarbeiterAnlegen` ab, legt den neuen Mitarbeitenden in `Ressourcen/Personalsystem_Simulation.html` an und gibt `personalnummer` an Camunda zurück.
* **Voraussetzung:** UiPath Studio (Windows), Google Chrome mit UiPath-Erweiterung (*„Zugriff auf Datei-URLs zulassen“* aktiv). Beim Test des Bots darf der Mock-Worker `workflows/04_recruiting/scripts/mock_external_tasks.js` nicht parallel dasselbe Topic abholen.

### 4.2 RPA-Bot 2 – Buchhaltung (`AP-84`, `01_auftrag`, Christoph Hollmann)
* **Ordner & Zieldatei:** `rpa/RPA_Bot2_Buchhaltung/` und `rpa/Buchhaltung_STANDWERK.xlsx` (External-Task-Topic `auftrag-erfassen`).
* **Aktueller Stand (18.12.2026):** Erster Arbeitsentwurf (*ungetestet*, u. a. mit lokalem Dateipfad in `Main.xaml`). Für den Partnertest kann der External Task `auftrag-erfassen` direkt per PowerShell/curl abgeschlossen werden – siehe [`workflows/01_auftrag/README.md`](../workflows/01_auftrag/README.md).

