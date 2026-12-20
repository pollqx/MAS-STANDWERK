# Änderungs- & Testprotokoll – RPA-Bot 2 (`RPA_Bot2_Buchhaltung`, Prozess `01_auftrag`)

**Datum:** 20.12.2026  
**Geprüfte Artefakte:**
- `rpa/RPA_Bot2_Buchhaltung/Main.xaml`
- `rpa/RPA_Bot2_Buchhaltung/project.json` & `project.uiproj`
- `rpa/Buchhaltung_STANDWERK.xlsx`
- `rpa/README.txt`
- `workflows/01_auftrag/bpmn/Auftrag_Bestellung.bpmn`, `Standplanung.bpmn` & Formulare (`workflows/01_auftrag/forms/*.form`)
- **Anforderungsabgleich (Google Drive):** `FachlicheKonzeption_Gruppe05_STANDWERK_v1.0_04.12.2026.docx` (Abschnitt D.3), `Sprintplanung 5` (`AP-84`), `Sprintplanung 6`, `DoD_STANDWERK_v1.0_25.11.2026`

---

## 1. Ergebnis der Funktions- & Anforderungsprüfung

1. **Erste Prüfung (Ursprungsstand):** Der Bot war ursprünglich nicht funktionsfähig (fehlende Bindings für `NetHttpRequest`/`DeserializeJsonArray`, hartkodierter Pfad `C:\Users\Pyrom\...`, falsches Tabellenblatt `Tabelle1` statt `Tabellenblatt1`).
2. **Live-Prüfung (20.12.2026, Windows / UiPath 26.0.194 / Camunda 7.23.0):**
   - Beim Live-Test des paketierten Bots (`UiRobot execute --file ...nupkg`) brach `Main.xaml` mit `FileNotFoundException` ab, da keine Eingabeargumente (`in_ExcelPfad`) vorhanden waren und der relative Pfad im entpackten `.nupkg`-Kontext nicht auf `rpa/Buchhaltung_STANDWERK.xlsx` auflöste.
   - Im Abgleich mit der **Fachlichen Konzeption (`FK-01`, Abschnitt D.3)** fehlten außerdem:
     1. **Bestätigungsprüfung** nach dem Speichern in Excel (*„prüft die Bestätigung“*),
     2. **3-maliger Wiederholungsversuch** bei Fehlern (*„wiederholt er den Vorgang bis zu 3-mal“*),
     3. **Fehlermeldung an Camunda** nach endgültigem Fehlschlag (*„und meldet ihn dann als fehlgeschlagen“* → `POST /external-task/{id}/failure`).
   - Zudem meldete der UiPath Workflow Analyzer 9 Warnungen (Default-Aktivitätsnamen, fehlendes `dt_`-Präfix) und `project.json`/`project.uiproj` führten noch `"Leerer Prozess"` als Beschreibung.

Nach Behebung aller Punkte ist der Bot **vollständig funktionsfähig** und alle 4 Live-Testfälle gegen Camunda Platform Run 7.23.0 wurden erfolgreich bestanden.

---

## 2. Gefundene Probleme & umgesetzte Lösungen

| Nr. | Schweregrad | Problem (Ist-Zustand) | Ursache | Lösung (Änderung) | Betroffene Datei |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | Kritisch | `fetchAndLock`-Antwort wurde nie gespeichert (`responseBody` blieb `Nothing`). | `Result`-Attribut fehlte an `NetHttpRequest_1` (`HttpResponseSummary`). | `xmlns:uwahm` ergänzt, `fetchResponse` gebunden und `fetchResponse.TextContent` extrahiert. | `Main.xaml` |
| **2** | Kritisch | `NullReferenceException` bei `tasksArray.Count > 0`. | `DeserializeJsonArray_1` hatte `JsonArray="{x:Null}"`. | `JsonArray="[tasksArray]"` gebunden und null-sicher geprüft. | `Main.xaml` |
| **3** | Kritisch | Excel-Zugriff schlägt auf anderen Rechnern und im `.nupkg`-Betrieb fehl (`FileNotFoundException`). | Erst hartkodierter Pfad (`C:\Users\Pyrom\...`), danach fehlendes `InArgument` für Paket-Ausführung. | Konfigurierbare Argumente (`in_CamundaBaseUrl`, `in_ExcelPfad`, `in_SheetName`, `in_WorkerId`, `in_MaxVersuche`, `out_VerarbeiteteAuftragsnummer`, `out_Status`) ergänzt; automatische relative Fallback-Auflösung (`..\Buchhaltung_STANDWERK.xlsx` → `Buchhaltung_STANDWERK.xlsx`) für Studio-Start erhalten. | `Main.xaml` |
| **4** | Kritisch | Daten würden in ein neues Blatt `Tabelle1` statt unter die Überschriften geschrieben. | `SheetName="Tabelle1"` statt `Tabellenblatt1`. | `SheetName` auf `[in_SheetName]` (Standard `"Tabellenblatt1"`) umgestellt. | `Main.xaml` |
| **5** | Hoch | Anforderungen aus Fachkonzept D.3 nicht erfüllt: kein 3x Retry, keine Bestätigungsprüfung, keine Failure-Meldung an Camunda. | `AppendRange_1` lief einmalig ohne `TryCatch`, ohne Verifikation und ohne `/external-task/{id}/failure`. | `InterruptibleWhile`-Retry-Schleife (bis `in_MaxVersuche = 3`, 2 s Pause), Read-Back-Verifikation per `uea:ReadRange` (prüft `Auftragsnummer` in letzter Zeile) sowie `POST /external-task/{id}/failure` (`retries = 0`) bei endgültigem Fehler ergänzt. | `Main.xaml` |
| **6** | Hoch | Mögliche `NullReferenceException` beim Auslesen einzelner Prozessvariablen & fehlende HTTP-Statusprüfung. | Fehlende `Nothing`-Prüfungen und `ContinueOnError="True"`. | Alle 5 Variablenzuweisungen null-sicher; HTTP-Statusprüfung (2xx) nach `fetchAndLock` und `complete`; sichere JSON-Erstellung per `JObject`. | `Main.xaml` |
| **7** | Niedrig | 9 Workflow-Analyzer-Warnungen & generische Projektbeschreibung (`"Leerer Prozess"`). | Standard-Aktivitätsnamen, `dtBuchhaltung` statt `dt_Buchhaltung`, Standard-Beschreibung. | Alle Aktivitätsnamen sprechend benannt, `dt_Buchhaltung` umbenannt, Beschreibungen in `project.json` und `project.uiproj` gepflegt. | `Main.xaml`, `project.json`, `project.uiproj` |

---

## 3. Live-Testprotokoll (20.12.2026)

**Testumgebung:** Windows · UiPath CLI / Robot `26.0.194-cloud.23306` (`UiPath.Excel.Activities 3.8.1`, `UiPath.System.Activities 26.12.0`, `UiPath.WebAPI.Activities 2.5.3`) · Camunda Platform 7 Run `7.23.0` (Eclipse Temurin JDK `21.0.13.1`, Deployment `01_auftrag-bot2-test` mit 14 Dateien).

| Testfall | Gegenstand | Erwartung | Ergebnis |
| :--- | :--- | :--- | :--- |
| **`TF-00`** | **Build, Analyse & Paketierung (`uip rpa pack`)** | XAML-Validierung, Workflow Analyzer ohne Namens-/Strukturfehler, `.nupkg`-Erzeugung | **Bestanden** (`RPA_Bot2_Buchhaltung.1.0.2.nupkg` in 12 s erzeugt, `"Success": true`) |
| **`TF-01`** | **Happy Path E2E (`Process_Auftrag` → `Bot_Buchhaltung`)** | Vollständiger Durchlauf inkl. Subprozess `Standplanung` (`AT-2026-14285`, `MesseTest GmbH`, `38500` EUR), Bot schreibt & verifiziert Zeile in `Tabellenblatt1`, meldet `buchhaltungErfasst = true`, Prozess `COMPLETED` | **Bestanden** (`out_Status = "ERFASST"`, alle 7 Spalten in `Buchhaltung_STANDWERK.xlsx` exakt geschrieben, Camunda `COMPLETED`, `0` Incidents) |
| **`TF-02`** | **Leerlauf (kein offener Task)** | Bot erkennt leere Taskliste `[]`, schreibt nichts in Excel und beendet fehlerfrei | **Bestanden** (`out_Status = "KEIN_TASK"`, Exit-Code `0`) |
| **`TF-03`** | **Fehlerfall (gesperrte Excel-Datei → 3x Retry + Incident)** | Exklusiv gesperrte `Buchhaltung_STANDWERK.xlsx` bei Auftrag `AT-2026-51783`; Bot führt 3 Versuche mit 2 s Abstand durch und meldet `failure` (`retries = 0`) an Camunda | **Bestanden** (3x `Warn`-Logs `Versuch 1/3..3/3`, Camunda-Incident `failedExternalTask` an `Bot_Buchhaltung` mit Klartext-Fehlermeldung erzeugt) |
| **`TF-04`** | **Recovery nach Entsperrung** | Nach Freigabe der Excel-Datei und Reset von `retries = 1` verarbeitet der Bot `AT-2026-51783` erfolgreich | **Bestanden** (`out_Status = "ERFASST"`, Camunda `COMPLETED`, `0` Incidents) |

---

## 4. Abgleich mit Anforderungen (Google Drive & BPMN)

| Anforderung (Quelle) | Soll | Ist (`RPA_Bot2_Buchhaltung`) | Status |
| :--- | :--- | :--- | :---: |
| **External Task Topic** (`Auftrag_Bestellung.bpmn`) | `auftrag-erfassen` nach Auftragsbestätigung | `fetchAndLock` & `complete` auf `auftrag-erfassen`, setzt `buchhaltungErfasst = true` | Erfüllt |
| **Zielsystem & Tabelle** (`Auftrag_Bestellung.bpmn`, `FK-05`) | Eintrag in `Buchhaltung_STANDWERK.xlsx` inkl. Zeile für Anzahlungsrechnung | Schreibt in `rpa/Buchhaltung_STANDWERK.xlsx` (`Tabellenblatt1`), setzt `Anzahlungsrechnung_Status = "angelegt"` | Erfüllt |
| **Bestätigungsprüfung** (`FK-01`, Abschnitt D.3) | Speichern und Bestätigung prüfen | Read-Back via `uea:ReadRange` prüft, ob `Auftragsnummer` in der letzten Zeile gespeichert wurde | Erfüllt |
| **Fehlerbehandlung / 3x Retry** (`FK-01`, Abschnitt D.3) | Bei Fehler bis zu 3-mal wiederholen, dann als fehlgeschlagen melden | 3 Versuche (2 s Pause), danach `POST /external-task/{id}/failure` (`retries = 0` → Incident im Cockpit) | Erfüllt |
| **Spaltenabgleich** (`FK-01` D.3 vs. `Buchhaltung_STANDWERK.xlsx`) | `FK-01` (04.12.) nennt: Auftragsnummer, Kundenname, Angebotssumme, Messetermin, Standgröße | Excel (`FK-05`, 17.12.) & Bot nutzen 7 Spalten: `Auftragsnummer`, `Kundenname`, `Ansprechpartner`, `Messe`, `Auftragswert_EUR`, `Anzahlungsrechnung_Status`, `Erfassungsdatum` | Hinweis (bewusste Weiterentwicklung; bei Bedarf `Messetermin`/`Standgröße` ergänzbar) |
