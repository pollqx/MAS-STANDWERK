# RPA-Bot 2: Auftrag in Buchhaltung erfassen (`RPA_Bot2_Buchhaltung`)

Dieser UiPath-Bot ruft offene External Tasks vom Topic `auftrag-erfassen` aus Camunda Platform Run ab, trägt die Auftragsdaten in die Excel-Datei `Buchhaltung_STANDWERK.xlsx` ein und meldet den Task in Camunda als abgeschlossen zurück (`buchhaltungErfasst = true`).

---

## 1. Voraussetzungen

* **Windows** mit installiertem **UiPath Studio** (Kompatibilität: *Windows*)
* Laufendes **Camunda Platform Run 7.23** mit aktivierter **REST-API** (`start.bat --rest` auf `http://localhost:8080`)
* Installierte Prozesse und Formulare (`Auftrag_Bestellung.bpmn`, `Standplanung.bpmn`, zugehörige `.form`-Dateien) in Camunda

---

## 2. Repository herunterladen und in UiPath öffnen

Da der komplette UiPath-Projektordner unverändert im GitHub-Repository liegt:

1. Repository klonen oder als ZIP herunterladen und entpacken.
2. **UiPath Studio** öffnen.
3. Auf **Öffnen → Projekt öffnen** klicken.
4. In den geklonten Ordner **`RPA_Bot2_Buchhaltung`** navigieren und die Datei **`project.json`** auswählen.
5. **Main.xaml** öffnen.

---

## 3. Pakete / Abhängigkeiten prüfen

Beim Öffnen stellt UiPath die Abhängigkeiten normalerweise automatisch wieder her. Prüfe links unter **Abhängigkeiten (Windows)**, ob folgende Pakete vorhanden sind:

* `UiPath.System.Activities`
* `UiPath.WebAPI.Activities`
* `UiPath.Excel.Activities`

Falls eines fehlt: Oben auf **Pakete verwalten → Alle Pakete** gehen, nach dem Namen suchen, **Installieren** und unten rechts auf **Speichern** klicken.

---

## 4. Excel-Datei prüfen

Die Datei **`Buchhaltung_STANDWERK.xlsx`** liegt im Ordner **`rpa/`** (eine Ebene über `RPA_Bot2_Buchhaltung`, relativer Pfad `..\Buchhaltung_STANDWERK.xlsx`). Alternativ erkennt der Bot die Datei auch direkt im Projektordner `RPA_Bot2_Buchhaltung\`:

* **Tabellenblattname:** `Tabellenblatt1`
* **Spaltenüberschriften in Zeile 1 (Reihenfolge beachten):**
  1. `Auftragsnummer`
  2. `Kundenname`
  3. `Ansprechpartner`
  4. `Messe`
  5. `Auftragswert_EUR`
  6. `Anzahlungsrechnung_Status`
  7. `Erfassungsdatum`

> **Wichtig:** Schließe die Excel-Datei vor dem Ausführen des Bots, da sie sonst durch Excel gesperrt ist.

---

## 5. Bot ausführen (Schritt-für-Schritt)

1. **Camunda Run mit REST-API starten:**
   ```cmd
   start.bat --rest
   ```
2. **Prozess `Auftrag / Bestellung` in der Camunda Tasklist durchlaufen**, bis die Prozessinstanz am External Task `Auftrag in Buchhaltung erfassen (RPA-Bot)` (Topic `auftrag-erfassen`) steht.
3. **In UiPath Studio `Main.xaml` ausführen** (*Ausführen / Debuggen*).
4. **Ergebnis prüfen:**
   * Im UiPath-Ausgabeprotokoll erscheint `Auftrag AT-... in Buchhaltung erfasst (...)`.
   * In `rpa/Buchhaltung_STANDWERK.xlsx` (Blatt `Tabellenblatt1`) wurde eine neue Zeile mit den Auftragsdaten angehängt.
   * Im Camunda Cockpit ist die Prozessinstanz bis zum Endereignis `Auftrag erfasst` durchgelaufen (`buchhaltungErfasst = true`).