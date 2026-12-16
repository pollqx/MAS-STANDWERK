# RPA-Automatisierung & Eingabedaten (UiPath)

**Projekt:** STANDWERK (Gruppe 05) – Modul Modellierung von Anwendungssystemen  
**Verantwortlich (Bot 1 & Eingabetabelle):** David Marcel Mayer · **Stand:** 16.12.2026

Dieses Dokument ist das zentrale **Living Document** für den Ordner `rpa/` und beschreibt die im Projekt umgesetzten UiPath-Bots sowie die zugehörigen Eingabe- und Testdatentabellen (Aufgabe 3A & 3B).

---

## 1. Übersicht der RPA-Artefakte im Ordner `rpa/`

| Bot / Artefakt | Arbeitspaket | Prozess | Datei / Unterordner | Status / Zweck |
| :--- | :--- | :--- | :--- | :--- |
| **Eingabetabelle für Bot 1** | `AP-83` | `02_wertschoepfung` | `wertschoepfung_bot1_eingabedaten.csv`<br>`wertschoepfung_bot1_eingabedaten.xlsx` | **Umgesetzt:** 10 valide Messestand-Aufträge (`AT-2026-00101` bis `AT-2026-00110`), exakt abgestimmt auf `wertschoepfung_start.form` |
| **RPA-Bot 1 (Aufgabe 3B)** | `AP-82` | `02_wertschoepfung` | *(folgt in `AP-82`)* | Login in Camunda Tasklist (`demo`/`demo`) und automatischer Start von 10 Prozessinstanzen aus der Eingabetabelle |
| **RPA-Bot 2** | `AP-84` | `01_auftrag` | *(folgt durch Christoph Hollmann)* | Prozessintegrierter RPA-Bot |
| **RPA-Bot 3** | `AP-85` | `03_service` | *(folgt durch Anahita Karimi)* | Prozessintegrierter RPA-Bot (`rpa-gutschrift`) |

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
