# Ende-zu-Ende-Tests & Testprotokolle (STANDWERK)

**Projekt:** STANDWERK (Gruppe 05) – Modul Modellierung von Anwendungssystemen  
**Verantwortlich (Testaufbau & Wertschöpfung `AP-87`):** David Marcel Mayer · **Stand:** 16.12.2026

Dieses Dokument ist das zentrale **Living Document** für den Ordner `tests/` und dokumentiert die automatisierten sowie manuellen Ende-zu-Ende-Tests der ausführbaren Camunda-Workflows inklusive gefundener und behobener Fehler.

---

## 1. Übersicht der Testsuiten im Ordner `tests/`

| Prozess | Arbeitspaket | Testskript / Artefakt | Status |
| :--- | :--- | :--- | :--- |
| **02 – Wertschöpfung** (*Messestand umsetzen*) | `AP-87` | `wertschoepfung_e2e_test.js` | **Bestanden (16.12.2026)** – Deployment, Startformular-Validierung, Happy Path, alle 3 Fehlerschleifen, Beschaffungspfad, Subprozess-Mapping & beide JavaScript-E-Mail-Tasks live gegen Camunda 7.23 Run verifiziert |
| **01 – Auftrag** | `AP-86` | *(folgt durch Christoph Hollmann)* | Offen |
| **03 – Service** | `AP-92` | *(folgt in Sprint 6 durch Anahita Karimi)* | Offen |
| **04 – Recruiting** | `AP-93` | *(folgt in Sprint 6 durch Candela Romina Orellana)* | Offen |

---

## 2. Ende-zu-Ende-Test: `02_wertschoepfung` (`AP-87`)

### 2.1 Testumgebung & Start des automatisierten Tests

* **Engine:** Camunda Platform 7 Run `7.23.0` mit **Eclipse Temurin JDK 21 LTS** (GraalJS-Engine aktiv)
* **Laufzeit für Testskript:** Node.js 18+ (nutzt ausschließlich Standard-APIs, keine `npm`-Pakete erforderlich)

Sobald Camunda 7 Run lokal auf `http://localhost:8080` läuft, lässt sich der komplette Ende-zu-Ende-Test mit einem Befehl ausführen:

```bash
node tests/wertschoepfung_e2e_test.js
```

*(Hinweis: Das Skript deployt alle 20 Dateien aus `workflows/02_wertschoepfung/` selbstständig über die REST-API, prüft bei jedem der 17 User Tasks das verknüpfte Formular sowie die `candidateGroups` und übernimmt für den Testlauf auch die beiden verbleibenden External-Task-Topics `github-standakte` und `rpa-standdaten`.)*

---

### 2.2 Abgedeckte Testfälle & Prüfergebnisse (Protokoll vom 16.12.2026)

| Testfall-ID | Geprüfter Ablauf / Pfad | Geprüfte Komponenten & Kriterien | Ergebnis |
| :--- | :--- | :--- | :--- |
| **`TF-00`** | **Gesamt-Deployment & Sichtbarkeit** | Gemeinsames Deployment aller **20 Dateien** (Hauptprozess, Subprozess, Startformular + `ut01`–`ut17`) mit `formRefBinding="deployment"`; Prüfung `Process_Wertschoepfung` (`startableInTasklist = true`) und `Process_MedientechnikVorbereiten` (`startableInTasklist = false`) | **Bestanden** |
| **`TF-01`** | **Happy Path (Direktpfad von Start bis Übergabe)** | Start mit `AT-2026-00123` → `ut01` → `ut02` (Freigabe `true`) → `ut04` (Lager `true`) → `ut07` → Call Activity (`13` Eingabevariablen + Business Key im Subprozess verifiziert) → `ut13`–`ut16` → `github-standakte` (`PP-2026-4812`) → Rückgabe aller `6` `<camunda:out>`-Variablen → parallele Ausführung von **1. E-Mail-SendTask** (`mailAufbaufenster*`) und `ut08` → `ut09` → `ut10` (Abnahme `true`) → `ut12` → `rpa-standdaten` → **2. E-Mail-SendTask** (`mailUebergabe*` inkl. Team-CC) → Prozessstatus `COMPLETED`, `0` Incidents | **Bestanden** |
| **`TF-02`** | **Ausnahme- & Schleifenpfad (alle 3 Schleifen + Beschaffung)** | Start mit `AT-2026-00999` → **Schleife 1:** `ut02` (`kundenfreigabeErteilt = false`) → `ut03` (Konzeptanpassung) → `ut02` (`true`) → **Beschaffungspfad:** `ut04` (`materialVollstaendig = false`) → `ut05` → `ut06` → `ut07` → **Schleife 2 (Subprozess):** `ut16` (`funktionstestBestanden = false`) → `ut17` (Fehlerbehebung) → `ut16` (`true`) → **Schleife 3 (Vor-Ort-Abnahme):** `ut10` (`abnahmeMaengelfrei = false`) → `ut11` (Mängelbehebung) → `ut10` (`true`) → `ut12` → Abschluss `COMPLETED`, `0` Incidents | **Bestanden** |
| **`TF-03`** | **Startformular-Validierung (Positiv- & Negativfälle)** | Abruf von `/deployed-start-form` direkt aus der Engine; Prüfung von `validate.pattern` bei `auftragsnummer` (`AT-2026-00123` gültig; `123` und `abc` abgewiesen), `validate.pattern` bei `telefon` (`+49 170 1234567` gültig; `abc` abgewiesen) sowie `validationType: "email"` | **Bestanden** |

---

### 2.3 Gefundene und behobene Fehler

| Nr. | Fundstelle | Fehlerbeschreibung & Ursache | Behebung | Status |
| :--- | :--- | :--- | :--- | :--- |
| **F-01** | `forms/wertschoepfung_start.form` (Zeile 23 & 220) | Ungültige Eingaben bei `auftragsnummer` (z. B. `123`, `abc`) und `telefon` (z. B. `abc`) wurden nicht blockiert, da im JSON-Schema `"regularExpressionPattern"` statt des in Camunda Forms (`form-js`) gültigen Schlüssels `"pattern"` stand (gemeldet im QS-Review durch Candela Orellana). | In beiden Feldern `"regularExpressionPattern"` durch `"pattern"` ersetzt (`feature/AP-62-startform-pattern-fix`) und per Form-Preview sowie `TF-03` verifiziert. | **Behoben** |
| **F-02** | `bpmn/Wertschoepfung_Subprozess_MedientechnikVorbereiten.bpmn` | Subprozess erschien in der Camunda Tasklist separat unter *Start process*, obwohl er Pflichtvariablen aus der Call Activity des Hauptprozesses benötigt. | Attribut `camunda:isStartableInTasklist="false"` am Subprozess ergänzt (`feature/AP-75-subprozess-email-tasks`) und in `TF-00` verifiziert. | **Behoben** |
| **F-03** | `bpmn/Wertschoepfung_Hauptprozess_STANDWERK.bpmn` | Die beiden E-Mail-Schritte (`Task_KundeAufbaufensterInfo`, `Task_ProtokollSenden`) blockierten ohne laufenden Dummy-Mock den Prozessablauf und erzeugten noch keinen sichtbaren E-Mail-Inhalt. | Auf asynchrone BPMN-`Send Tasks` (`asyncBefore="true"`) mit JavaScript-Listener umgestellt (`feature/AP-75-subprozess-email-tasks`); E-Mails werden in GraalJS generiert, ins Server-Log geschrieben und als `mailAufbaufenster*` / `mailUebergabe*` im Cockpit gespeichert. | **Behoben** |
