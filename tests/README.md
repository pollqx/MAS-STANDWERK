# Ende-zu-Ende-Tests & Testprotokolle (STANDWERK)

**Projekt:** STANDWERK (Gruppe 05) – Modul Modellierung von Anwendungssystemen  
**Verantwortlich (Testaufbau & Wertschöpfung `AP-87` / `AP-107`):** David Marcel Mayer · **Stand:** 02.01.2027

Dieses Dokument ist das zentrale **Living Document** für den Ordner `tests/` und dokumentiert die automatisierten sowie manuellen Ende-zu-Ende-Tests der ausführbaren Camunda-Workflows inklusive gefundener und behobener Fehler.

---

## 1. Übersicht der Testsuiten im Ordner `tests/`

| Prozess | Arbeitspaket | Testskript / Artefakt | Status |
| :--- | :--- | :--- | :--- |
| **02 – Wertschöpfung** (*Messestand umsetzen*) | `AP-87`, `AP-107` | `wertschoepfung_e2e_test.js` | **Bestanden (02.01.2027)** – Deployment, Pool/Lanes-Struktur, verschärfte Startformular- & Backend-Datumsvalidierung, Bot-1-CSV-Kompatibilität, Happy Path, **alle 4 Fehlerschleifen** (inkl. Wareneingang-Nachlieferung), Pflicht-Haken & beide JavaScript-E-Mail-Tasks live gegen Camunda 7.23.0 Run + Playwright-UI verifiziert |
| **01 – Auftrag** | `AP-86` | *(folgt durch Christoph Hollmann)* | Offen |
| **03 – Service** | `AP-92` | *(folgt in Sprint 6 durch Anahita Karimi)* | Offen |
| **04 – Recruiting** | `AP-93` | *(folgt in Sprint 6 durch Candela Romina Orellana)* | Offen |

---

## 2. Ende-zu-Ende-Test: `02_wertschoepfung` (`AP-87` / `AP-107`)

### 2.1 Testumgebung & Start des automatisierten Tests

* **Engine:** Camunda Platform 7 Run `7.23.0` mit **OpenJDK 21 LTS** / **Eclipse Temurin JDK 21 LTS** (GraalJS-Engine aktiv)
* **Laufzeit für Testskript:** Node.js 18+ (getestet mit Node 22; nutzt ausschließlich Standard-APIs, keine `npm`-Pakete erforderlich)

Sobald Camunda 7 Run lokal auf `http://localhost:8080` läuft, lässt sich der komplette Ende-zu-Ende-Test mit einem Befehl ausführen:

```bash
node tests/wertschoepfung_e2e_test.js
```

*(Hinweis: Das Skript deployt alle 20 Dateien aus `workflows/02_wertschoepfung/` selbstständig über die REST-API, prüft BPMN-Struktur, Formular-Validierungsregeln, Backend-Datumsprüfung, Bot-1-CSV-Kompatibilität sowie bei jedem der 17 User Tasks das verknüpfte Formular und die `candidateGroups` und übernimmt für den Testlauf die beiden External-Task-Topics `github-standakte` und `rpa-standdaten`.)*

---

### 2.2 Abgedeckte Testfälle & Prüfergebnisse (Protokoll vom 02.01.2027)

| Testfall-ID | Geprüfter Ablauf / Pfad | Geprüfte Komponenten & Kriterien | Ergebnis |
| :--- | :--- | :--- | :--- |
| **`TF-00`** | **Gesamt-Deployment, Sichtbarkeit & BPMN-Struktur** | Gemeinsames Deployment aller **20 Dateien** (`versionTag="1.1.0"`, `formRefBinding="deployment"`); `Process_Wertschoepfung` (`startableInTasklist = true`, `Gateway_BeschaffungMerge` & `Gateway_WareneingangSplit` vorhanden) und `Process_MedientechnikVorbereiten` (`startableInTasklist = false`, `<bpmn:collaboration>`-Pool & Lanes `Lane_Sub_Technikteam` / `Lane_Sub_System` vorhanden) | **Bestanden** |
| **`TF-01`** | **Happy Path (Direktpfad von Start bis Übergabe)** | Start mit `AT-2026-00123` → `ut01` → `ut02` (Freigabe `true`) → `ut04` (Lager `true`) → `ut07` → Call Activity (`13` Eingabevariablen + Business Key im Subprozess verifiziert) → `ut13`–`ut16` → `github-standakte` (`PP-2026-4812`) → Rückgabe aller `6` `<camunda:out>`-Variablen → parallele Ausführung von **1. E-Mail-SendTask** (`mailAufbaufenster*`) und `ut08` → `ut09` → `ut10` (Abnahme `true`) → `ut12` → `rpa-standdaten` → **2. E-Mail-SendTask** (`mailUebergabe*` inkl. Team-CC) → Prozessstatus `COMPLETED`, `0` Incidents | **Bestanden** |
| **`TF-02`** | **Ausnahme- & Schleifenpfad (alle 4 Schleifen + Beschaffung)** | Start mit `AT-2026-00999` → **Schleife 1:** `ut02` (`false`) → `ut03` → `ut02` (`true`) → **Schleife 2 (neu, `AP-107`):** `ut04` (`false`) → `ut05` → `ut06` (`wareneingangOk = false`, Beanstandung dokumentiert) → **Rücklauf zu `ut05`** (Beanstandung erhalten!) → `ut05` (Nachlieferung) → `ut06` (`true`) → `ut07` → **Schleife 3 (Subprozess):** `ut16` (`false`) → `ut17` → `ut16` (`true`) → **Schleife 4 (Vor-Ort-Abnahme):** `ut10` (`false`) → `ut11` → `ut10` (`true`) → `ut12` → Abschluss `COMPLETED`, `0` Incidents | **Bestanden** |
| **`TF-03`** | **Startformular-, Backend-Datums- & Pflicht-Haken-Regeln** | `auftragsnummer` (`^AT-[0-9]{4}-[0-9]{5}$`), `telefon` (`minLength: 7`, weist `"1"`, `"12345"`, `"       "`, `"abc"` ab), `email` (strenges Pattern, weist `"c.o@hg"`, `"c.o@hg."`, `"c.o@hg.a"`, `"test"` ab), `disallowPassedDates: true` & `Field_Start_DateOrderWarning`; **Live-Engine-Test Start-Listener:** `2027-09-10 > 2027-09-04` → HTTP 500 (*Aufbaubeginn*), `2020-01-01` → HTTP 500 (*Vergangenheit*), `2027-09-04 == 2027-09-04` → erlaubt (0 Rest-Instanzen); Pflicht-Haken `ut09`/`ut13`/`ut14` (`required: true`, `defaultValue: false`), Entscheidungs-Checkboxen `ut02`/`ut04`/`ut06`/`ut10`/`ut16` nicht `required`; `ut05` enthält readonly `wareneingangBeanstandung` + `disallowPassedDates: true` | **Bestanden** |
| **`TF-04`** | **Kompatibilität RPA-Bot-1-CSV-Eingabedaten** | Alle 10 Datensätze (`AT-2026-00101`–`00110`) aus `rpa/wertschoepfung_bot1_eingabedaten.csv` gegen die verschärften Regex-, Längen- und Datumsregeln (`>= heute`, `aufbaubeginn <= messebeginn`) geprüft | **Bestanden** |
| **`TF-UI`** | **Live-Browser-Test (Playwright gegen Camunda 7.23.0 Tasklist & Cockpit)** | Login mit exakten Bot-1-Selektoren (`0,05 s`); *Start process* zeigt nur *„Messestand umsetzen“*; live im `form-js`-Startformular: `telefon="1"` & `email="c.o@hg"` sperren *Start*, `2020-01-01` wird durch `disallowPassedDates` geleert & gesperrt, `2027-09-10 > 2027-09-04` blendet Warnhinweis ein & Backend lehnt Start mit `ProcessEngineException` ab; valider CSV-Zeile-1-Start klappt; `ut06` ohne Haken + Beanstandung springt zu `ut05` (schreibgeschützt sichtbar) → `ut06` mit Haken → `ut07`; **`ut13`, `ut14`, `ut09` blockieren Abschluss ohne Haken (`Field is required.`)** und schließen mit Haken sauber ab; Cockpit-Diagramme beider Prozesse visuell geprüft (`0` Incidents) | **Bestanden** |

---

### 2.3 Gefundene und behobene Fehler

| Nr. | Fundstelle | Fehlerbeschreibung & Ursache | Behebung | Status |
| :--- | :--- | :--- | :--- | :--- |
| **F-01** | `forms/wertschoepfung_start.form` (Zeile 23 & 220) | Ungültige Eingaben bei `auftragsnummer` (z. B. `123`, `abc`) und `telefon` (z. B. `abc`) wurden nicht blockiert, da im JSON-Schema `"regularExpressionPattern"` statt des in Camunda Forms (`form-js`) gültigen Schlüssels `"pattern"` stand (gemeldet im QS-Review durch Candela Orellana). | In beiden Feldern `"regularExpressionPattern"` durch `"pattern"` ersetzt (`feature/AP-62-startform-pattern-fix`) und per Form-Preview sowie `TF-03` verifiziert. | **Behoben & verifiziert** |
| **F-02** | `bpmn/Wertschoepfung_Subprozess_MedientechnikVorbereiten.bpmn` | Subprozess erschien in der Camunda Tasklist separat unter *Start process*, obwohl er Pflichtvariablen aus der Call Activity des Hauptprozesses benötigt. | Attribut `camunda:isStartableInTasklist="false"` am Subprozess ergänzt (`feature/AP-75-subprozess-email-tasks`) und in `TF-00` / `TF-UI` verifiziert. | **Behoben & verifiziert** |
| **F-03** | `bpmn/Wertschoepfung_Hauptprozess_STANDWERK.bpmn` | Die beiden E-Mail-Schritte (`Task_KundeAufbaufensterInfo`, `Task_ProtokollSenden`) blockierten ohne laufenden Dummy-Mock den Prozessablauf und erzeugten noch keinen sichtbaren E-Mail-Inhalt. | Auf asynchrone BPMN-`Send Tasks` (`asyncBefore="true"`) mit JavaScript-Listener umgestellt (`feature/AP-75-subprozess-email-tasks`); E-Mails werden in GraalJS generiert, ins Server-Log geschrieben und als `mailAufbaufenster*` / `mailUebergabe*` im Cockpit gespeichert. | **Behoben & verifiziert** |
| **F-04** | `bpmn/Wertschoepfung_Hauptprozess_STANDWERK.bpmn`, `forms/wertschoepfung_ut06_wareneingang.form`, `forms/wertschoepfung_ut05_beschaffen.form` | **Peer-Review Team 12 (`AP-107`):** Wareneingang „nicht ok“ hatte keine Folge; der Prozess lief immer direkt weiter zu `Task_MaterialReservieren`. | `Gateway_BeschaffungMerge` und `Gateway_WareneingangSplit` ergänzt (`wareneingangOk == true` vs. Default `Nein (Nachlieferung)` zurück zu `Task_KomponentenBeschaffen`), Beanstandungsfeld in `ut06` / readonly in `ut05` ergänzt (`feature/AP-107-wertschoepfung-peerreview-fixes`). Verifiziert in `TF-02` & `TF-UI`. | **Behoben & verifiziert** |
| **F-05** | `bpmn/Wertschoepfung_Subprozess_MedientechnikVorbereiten.bpmn` | **Peer-Review Team 12 (`AP-107`):** Subprozess war ohne Pool und Lanes modelliert. | `<bpmn:collaboration>`-Pool und 2 Lanes (`Lane_Sub_Technikteam`, `Lane_Sub_System`) ergänzt (`feature/AP-107-wertschoepfung-peerreview-fixes`). Verifiziert in `TF-00` & Cockpit-Screenshot. | **Behoben & verifiziert** |
| **F-06** | `forms/wertschoepfung_start.form`, `bpmn/Wertschoepfung_Hauptprozess_STANDWERK.bpmn` | **Peer-Review Team 12 (`AP-107`):** Startformular ließ Vergangenheitsdaten, `aufbaubeginn > messebeginn`, E-Mail ohne TLD (`c.o@hg`) und Telefon `"1"` durch. | `telefon` (`minLength: 7` + Pattern), `email` (strenges TLD-Pattern), `disallowPassedDates: true`, Warnhinweis `Field_Start_DateOrderWarning` sowie synchroner StartEvent-JS-Listener ergänzt (`feature/AP-107-wertschoepfung-peerreview-fixes`). Verifiziert in `TF-03`, `TF-04` & `TF-UI`. | **Behoben & verifiziert** |
| **F-07** | `forms/wertschoepfung_ut09_aufbau.form`, `forms/wertschoepfung_ut13_kommissionieren.form`, `forms/wertschoepfung_ut14_medien_aufspielen.form` | **Peer-Review Team 12 (`AP-107`):** Erledigungs-Tasks ließen sich ohne gesetzte Bestätigungs-Checkbox abschließen (zudem `defaultValue: true`). | Checkboxen `inbetriebnahmeAbgeschlossen`, `testaufbauBereit` und `medienAufgespielt` auf `defaultValue: false` und `validate.required: true` gesetzt (`feature/AP-107-wertschoepfung-peerreview-fixes`). Verifiziert in `TF-03` & `TF-UI`. | **Behoben & verifiziert** |
