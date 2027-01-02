# RPA-Bot 1: Prozessinstanzen starten (`AP-82` / Aufgabe 3B)

**Projekt:** STANDWERK (Gruppe 05) – Modul Modellierung von Anwendungssystemen  
**Prozess:** `02_wertschoepfung` (*Messestand umsetzen*, `Process_Wertschoepfung`)  
**Verantwortlich:** David Marcel Mayer · **Stand:** 02.01.2027

Vollständiges UiPath-Projekt (Windows / VB.NET) zur Umsetzung von **Aufgabe 3B (`AP-82`)**: Der Bot meldet sich automatisch in der lokalen **Camunda Platform 7 Tasklist** an, liest die in `AP-83` bereitgestellte Eingabetabelle mit **10 validen Messestand-Aufträgen** (`AT-2026-00101` bis `AT-2026-00110`) ein, füllt für jede Zeile das Camunda-Startformular (`wertschoepfung_start.form`) aus und startet eine neue Prozessinstanz. Fehlerhafte Zeilen werden protokolliert und übersprungen, ohne den restlichen Durchlauf abzubrechen.

---

## 1. Voraussetzungen

1. **Camunda Platform 7 Run (`7.23.0`)** läuft lokal auf `http://localhost:8080/camunda` (Java 17/21 LTS, Benutzer `demo` / `demo`, siehe [`docs/setup-camunda-run.md`](../../docs/setup-camunda-run.md)).
2. **Prozess `02_wertschoepfung` ist vollständig deployed** (alle 20 Dateien aus `workflows/02_wertschoepfung/` in einem Deployment: Hauptprozess, Subprozess, `wertschoepfung_start.form` und `ut01`–`ut17`).
3. **UiPath Studio** (Windows, VB.NET) sowie **Microsoft Edge** *(Standard)* oder **Google Chrome**:
   * Der Bot nutzt `WebDriverMode="DevTools"` (Chromium DevTools Protocol) – **keine manuelle Installation der UiPath-Browsererweiterung** und kein separater WebDriver-Download erforderlich.
   * Abhängigkeiten werden beim Öffnen aus `project.json` automatisch wiederhergestellt:
     * `UiPath.Excel.Activities` (`3.8.1`)
     * `UiPath.System.Activities` (`26.2.6`)
     * `UiPath.UIAutomation.Activities` (`26.10.11`)

---

## 2. Konfigurierbare Workflow-Argumente (`Main.xaml`)

Alle Eingabeargumente besitzen funktionierende Standardwerte, sodass der Bot in UiPath Studio direkt über **Debug** / **Ausführen** gestartet werden kann:

| Argument | Richtung | Typ | Standardwert | Zweck |
| :--- | :--- | :--- | :--- | :--- |
| `in_TasklistUrl` | `In` | `String` | `http://localhost:8080/camunda/app/tasklist/default/` | URL der Camunda Tasklist |
| `in_Benutzername` | `In` | `String` | `demo` | Benutzername für den Tasklist-Login |
| `in_Passwort` | `In` | `String` | `demo` | Passwort für den Tasklist-Login (vom Logging ausgeschlossen) |
| `in_EingabedateiPfad` | `In` | `String` | `..\wertschoepfung_bot1_eingabedaten.csv` | Relativer oder absoluter Pfad zur Eingabetabelle (`.csv` oder `.xlsx`) |
| `in_ExcelBlattName` | `In` | `String` | `Startdaten_Wertschoepfung` | Tabellenblattname bei Verwendung der `.xlsx`-Datei |
| `in_ProzessName` | `In` | `String` | `Messestand umsetzen` | Anzeigename des Prozesses im *Start process*-Dialog |
| `in_Browser` | `In` | `String` | `Edge` | Zielbrowser (`Edge` oder `Chrome` direkt via `WebDriverMode="DevTools"`) |
| `out_GestarteteInstanzen` | `Out` | `Int32` | – | Anzahl erfolgreich gestarteter Prozessinstanzen |
| `out_FehlerhafteZeilen` | `Out` | `Int32` | – | Anzahl übersprungener, fehlerhafter Zeilen |

---

## 3. Technische Funktionsweise (`Main.xaml`)

1. **Eingabetabelle laden (`CSV` & `Excel` ohne lokale Excel-Installation):**
   * Standardmäßig wird [`../wertschoepfung_bot1_eingabedaten.csv`](../wertschoepfung_bot1_eingabedaten.csv) über *Read CSV* (`UTF-8`, Komma-separiert, Kopfzeile aktiv) geladen.
   * Wird alternativ eine `.xlsx`-Datei übergeben (z. B. `..\wertschoepfung_bot1_eingabedaten.xlsx`), liest der Bot automatisch das Blatt `in_ExcelBlattName` über *Read Range Workbook*.
   * Durch relative Pfadangaben funktioniert der Bot ohne Pfadanpassung auf jedem Rechner im Team.
2. **Browser öffnen & robuster Login (`NSetRuntimeBrowser` + `NApplicationCard`):**
   * Öffnet die Tasklist im gewählten Browser (`DebuggerApi`-Interaktionsmodus).
   * Prüft per *Check App State* (`NCheckState`), ob das Login-Formular (`form[name=signinForm]`) angezeigt wird. Falls ja, erfolgt die Anmeldung mit `in_Benutzername` / `in_Passwort` (sprachunabhängige Selektoren für DE/EN). Falls bereits eine aktive Sitzung besteht, wird der Login sauber übersprungen.
3. **Schleife über alle 10 Datensätze (`For Each Row in Data Table`):**
   * Öffnet über `.start-process-action a` den *Start process*-Dialog und wählt **„Messestand umsetzen“** aus.
   * **Locale-sichere Datumsformatierung:** Liest aus dem geöffneten Formular das `placeholder`-Attribut des Datumsfelds (`Field_Start_aufbaubeginn-date`, z. B. `dd.mm.yyyy` bei deutscher oder `mm/dd/yyyy` bei US-englischer Browsereinstellung) und formatiert die ISO-Daten (`YYYY-MM-DD`) aus der Tabelle dynamisch in das erwartete Anzeigeformat.
   * **Vollständige Befüllung aller 19 Felder von `wertschoepfung_start.form`:**
     * 9 Textfelder + 1 Zahlenfeld (`standflaecheQm`) + 2 Datumsfelder (`aufbaubeginn`, `messebeginn`)
     * Custom-Dropdown `hauptkomponente` (*Schwerpunkt Medientechnik*): Zuordnung der technischen Codes (`digital_signage`, `licht`, `audio`, `lead_terminal`, `komplettpaket`) auf die sichtbaren Auswahltexte
     * 5 Checkboxen (`digitalSignage`, `lichtsteuerung`, `audioSystem`, `leadTerminal`, `kundeninhalteBereitgestellt`): gezieltes Anhaken per *Check/Uncheck* (`Action="Check"`), wenn Tabellenwert `true`
     * Optionales Textfeld `sonderanforderungen`
   * **Validierungs- & Erfolgsprüfung:** Prüft vor dem Absenden, ob der *Start*-Button nach der `form-js`-Validierung aktiv ist, klickt auf *Start* und wartet per `NCheckState (WaitDisappear)`, bis sich das Modal nach Bestätigung durch die Engine schließt.
4. **Fehlerbehandlung & Fortsetzen (`TryCatch` pro Zeile):**
   * Schlägt ein einzelner Datensatz fehl (z. B. Validierungsfehler bei Auftragsnummer, Telefon oder E-Mail, ungültiges Datum oder unbekannte Hauptkomponente), protokolliert der Bot die Zeilennummer, Auftragsnummer und Ursache als `Error`-Log, zählt `out_FehlerhafteZeilen` hoch, schließt das noch geöffnete Modal automatisch und fährt nahtlos mit der nächsten Zeile fort.

### Enthaltene Projektdateien

| Datei / Ordner | Zweck |
| :--- | :--- |
| `Main.xaml` | Vollständiger UiPath-Workflow (Eingabe lesen, Login, 10 Prozessstarts, Fehlerbehandlung) |
| `project.json` / `project.uiproj` / `entry-points.json` | UiPath-Projektdefinition, Paketabhängigkeiten und Einstiegspunkt |
| `.settings/`, `.project/`, `.objects/`, `.tmh/` | Projekt- und Design-Konfiguration von UiPath Studio (`26.0.194.0`) |
| `../wertschoepfung_bot1_eingabedaten.csv` / `.xlsx` | Eingabetabelle aus `AP-83` (10 Messestand-Aufträge, per relativem Pfad eingebunden – keine Dateiduplikate) |

---

## 4. Ausführung & Prüfung

1. Camunda 7 Run starten und Prozess `02_wertschoepfung` deployen (20 Dateien).
2. `rpa/wertschoepfung_bot1_prozessstart/project.json` in **UiPath Studio** öffnen.
3. Optional Argument `in_Browser` prüfen (`Edge` Standard; bei Bedarf auf `Chrome` umstellen).
4. **Debug** oder **Ausführen** klicken.
5. **Erwartetes Ergebnis:**
   * Im Output-Panel von UiPath Studio erscheinen 10 `[OK]`-Meldungen (`AT-2026-00101` bis `AT-2026-00110`) sowie die Abschlussmeldung `10 Prozessinstanzen erfolgreich gestartet, 0 fehlerhafte Zeilen protokolliert`.
   * Im **Camunda Cockpit** (`http://localhost:8080/camunda/app/cockpit/default/`) stehen 10 neue laufende Instanzen von **„Messestand umsetzen“** auf dem ersten User Task *„Ausführungs- und Detailplanung erstellen“* (`Task_Detailplanung`) mit vollständig gefüllten 19 Startvariablen.

---

## 5. Review- & Testprotokoll (18.12.2026)

**Testumgebung:** Windows · UiPath Studio / UiRobot `26.0.194` (`UiPath.UIAutomation.Activities 26.10.11`, `UiPath.Excel.Activities 3.8.1`, `UiPath.System.Activities 26.2.6`) · Microsoft Edge `159.0` (`WebDriverMode="DevTools"`, `InteractionMode="DebuggerApi"`) · Camunda Platform 7 Run `7.23.0` (Eclipse Temurin JDK `21.0.13.1`, Deployment-ID `5de9e79f-fab9-11f1-a2b9-14ac60b4ff98` mit allen 20 Workflow-Dateien).

### 5.1 Durchgeführte Testfälle

| Testfall | Gegenstand | Erwartung | Ergebnis |
| :--- | :--- | :--- | :--- |
| **`TF-RPA-01`** | **Build & Paketierung (`UiRobot pack`)** | XAML-Validierung, VB.NET-Kompilierung und Paket-Erzeugung ohne Fehler | **Bestanden** (Exit-Code `0`, Paket `1.0.2` in 24 s erzeugt) |
| **`TF-RPA-02`** | **Hauptlauf CSV (10 Datensätze `AT-2026-00101`–`AT-2026-00110`)** | Login (`demo`/`demo`), Start von 10 Instanzen, 1:1-Abgleich aller `10 × 19 = 190` Prozessvariablen via REST-API | **Bestanden** (`out_GestarteteInstanzen = 10`, `out_FehlerhafteZeilen = 0`, Laufzeit `1m 45s`, `190/190` Felder identisch, `0` Incidents) |
| **`TF-RPA-03`** | **Fehlertoleranz- & Negativtest (3 Zeilen inkl. ungültiger `auftragsnummer = UNGUELTIG-123`)** | Zeile 1 startet, Zeile 2 wird wegen Formularvalidierung abgefangen, geloggt, Modal geschlossen und Zeile 3 erfolgreich gestartet | **Bestanden** nach Bugfix `F-02` (`out_GestarteteInstanzen = 2` für `AT-2026-00901` & `AT-2026-00902`, `out_FehlerhafteZeilen = 1`, Laufzeit `36s`) |
| **`TF-RPA-04`** | **Alternativlauf Excel (`.xlsx`, Blatt `Startdaten_Wertschoepfung`, 10 Datensätze)** | Einlesen über *Read Range Workbook* ohne Excel-App, Start aller 10 Instanzen inkl. Umlaute, Telefonnummern (`+49 ...`) & ISO-Daten | **Bestanden** (`out_GestarteteInstanzen = 10`, `out_FehlerhafteZeilen = 0`, Laufzeit `1m 38s`, `190/190` Felder identisch, `10/10` aktive `Task_Detailplanung`-Tasks, `0` Incidents) |

### 5.2 Im Review gefundene und behobene Fehler

| Nr. | Fundstelle | Befund / Ursache | Behebung & Verifikation | Status |
| :--- | :--- | :--- | :--- | :--- |
| **`F-01`** | `Main.xaml` (`NApplicationCard`) | Erster Live-Lauf brach mit *„Erweiterung ist nicht installiert“* ab, da auf dem Testrechner die Edge-Erweiterung nicht im Browser aktiviert war (entspricht Sprint-5-Risiko `R4`). | `WebDriverMode="DevTools"` am `NApplicationCard` ergänzt; Edge/Chrome werden seither ohne manuelle Erweiterungsinstallation direkt per Chromium DevTools gesteuert. Verifiziert in `TF-RPA-02` bis `TF-RPA-04`. | **Behoben** |
| **`F-02`** | `Main.xaml` (`TryCatch` / Recovery) | Im ersten Negativlauf wurde der Validierungsfehler in Zeile 2 korrekt erkannt, der Recovery-Selektor mit Komma-CSS-Liste und `CheckVisibility="True"` schloss jedoch das Formular-Modal nicht, wodurch Zeile 3 blockierte. | Recovery auf dedizierten Selektor `.modal-footer .col-xs-8 button.btn-link` (`CheckVisibility="False"`), anschließendes `WaitDisappear` und `NGoToUrl`-Fallback umgestellt. In `TF-RPA-03` erfolgreich verifiziert (`2` gestartet, `1` übersprungen). | **Behoben** |
| **`F-03`** | `Main.xaml` (`NCheckState_1`, `NClick_LoginSubmit`, `NClick_StartProcessNav`) | **Peer-Review Team 12 (`AP-107` / 02.01.2027):** Beim ersten Kaltstart wurde der Login übersprungen, da `Timeout="8"` nicht reichte, bis das Login-Formular sichtbar war. | `NCheckState_1` (`Timeout`: `8` → `30` s), `NClick_LoginSubmit` (`DelayAfter`: `0.5` → `1.0` s) und `NClick_StartProcessNav` (`Timeout`: `20` → `30` s) erhöht. XAML/XML-Wohlgeformtheit, alle 10 CSV-Datensätze (`TF-04`) und sämtliche Tasklist-UI-Selektoren wurden live gegen Camunda 7.23.0 (Playwright) verifiziert. | **Behoben** *(einmaliger Kaltstart-Gegencheck in UiPath Studio unter Windows vor Abgabe empfohlen)* |

