# Service: Servicemeldung bearbeiten

STANDWERK · Gruppe 05 · Verantwortlich: Anahita Karimi · Version 1.4 · Stand 18.12.2026

---

## 1. Worum geht es?

STANDWERK baut Messestände und stattet sie mit Medientechnik aus (Bildschirme, Licht, Audio, Lead-Terminals). Während einer Messe meldet sich ein Aussteller mit einem Anliegen zu seinem Stand. Der Prozess **„Servicemeldung bearbeiten“** nimmt diese Meldung auf. Der Service-Desk prüft sie und legt eine Priorität fest. Danach verzweigt der Prozess in einen von drei Wegen:

| Art der Meldung | Was passiert |
|---|---|
| **Technische Störung** | Der Subprozess **„Störung beheben“** startet. Das Technikteam wird per Slack alarmiert, macht eine Ferndiagnose und behebt die Störung entweder aus der Ferne oder mit einem Techniker vor Ort. Der Kunde bestätigt die Behebung. Ist das Problem nicht gelöst, beginnt die Diagnose erneut. |
| **Rückfrage** | Das Kundenmanagement beantwortet die Frage. Die Antwort wird automatisch als E-Mail erstellt. |
| **Reklamation** | Das Kundenmanagement bewertet die Reklamation. Ist sie berechtigt, trägt der RPA-Bot **„Gutschrift erfassen“** die Gutschrift in die Buchhaltungstabelle ein. Ist sie nicht berechtigt, wird die Ablehnung begründet. |

Zum Schluss erhält der Kunde in allen drei Fällen eine Abschlussmeldung per E-Mail.

---

## 2. Dateien

| Datei / Ordner | Inhalt |
|---|---|
| `workflows/03_service/bpmn/Service_Hauptprozess_STANDWERK.bpmn` | Hauptprozess „Servicemeldung bearbeiten“ (Prozess-ID `Process_Service`) |
| `workflows/03_service/bpmn/Service_Subprozess_StoerungBeheben.bpmn` | Subprozess „Störung beheben“ (Prozess-ID `Process_StoerungBeheben`), aufgerufen per Call Activity |
| `workflows/03_service/forms/service_start.form` | Startformular |
| `workflows/03_service/forms/service_ut01_meldung_pruefen.form` bis `service_ut04_ablehnung_begruenden.form` | Formulare der User Tasks im **Hauptprozess** (ut01–ut04) |
| `workflows/03_service/forms/service_ut05_ferndiagnose.form` bis `service_ut10_bestaetigen.form` | Formulare der User Tasks im **Subprozess** (ut05–ut10) |
| `rpa/RPA_GutschriftErfassen/` | Vollständiges UiPath-Projekt des RPA-Bots „Gutschrift erfassen“ (`Main.xaml`, `project.json` usw.) |
| `rpa/Buchhaltungstabelle_bot3.xlsx` | Buchhaltungstabelle, in die der Bot schreibt (Testdaten, fiktiv) |

Die Script-Tasks (Slack-Webhook, E-Mails) sind direkt im BPMN hinterlegt (Inline-JavaScript), daher bleibt `workflows/03_service/scripts/` leer. Mockups und Testnachweise (Screenshots) liegen im Google Drive unter *06_Fachkonzept Modelle / Service*.

Die Formulare sind Camunda Forms. Jedes zeigt oben einen kurzen Bearbeitungshinweis, darunter die Falldaten (nur lesbar) und die Eingabefelder. Jede User Task hat außerdem eine Beschreibung, die in der Tasklist im Reiter **Description** erscheint.

---

## 3. Voraussetzungen

| Software | Version | Wofür |
|---|---|---|
| Java | **21** | Camunda Run |
| Camunda Run | 7.23.0 (Standardkonfiguration, H2-Datenbank) | Prozess ausführen |
| Camunda Modeler | 5.x, Ausführungsplattform Camunda 7.23 | nur für Deployment-Variante B |
| UiPath Studio | Community Edition, **nur Windows** | RPA-Bot |
| Microsoft Excel | beliebig | Buchhaltungstabelle für den Bot |

Die Script-Tasks nutzen die in Camunda Run enthaltene JavaScript-Engine. Weitere Bibliotheken sind nicht nötig.

**Java 21 prüfen:** In der Eingabeaufforderung bzw. PowerShell `java -version` eingeben. Es muss `21` erscheinen. Fehlt Java, unter Windows z. B. mit `winget install EclipseAdoptium.Temurin.21.JDK` installieren und danach **ein neues Fenster öffnen**, sonst wird Java noch nicht gefunden.

---

## 4. Starten und deployen

Die Formulare sind mit Binding `deployment` verknüpft. Sie müssen deshalb **im selben Deployment** wie ihr BPMN liegen. Werden nur die BPMN-Dateien deployt, erscheint in der Tasklist „form failure“ bzw. „form not found“.

### 4.1 Variante A (empfohlen): über den Ordner `resources`

1. Beide `.bpmn`-Dateien und **alle 11 `.form`-Dateien** (aus `workflows/03_service/bpmn` und `workflows/03_service/forms`) in den Ordner `camunda-bpm-run-7.23.0/configuration/resources` kopieren (direkt hinein, kein Unterordner).
2. Camunda Run starten bzw. neu starten (siehe 4.3). Beim Start wird alles automatisch in einem Deployment deployt.
3. **Kontrolle im Log:** Die Zeile `Auto-Deploying resources: [...]` muss die Dateinamen enthalten. Steht dort `[]`, liegen die Dateien im falschen Ordner.

### 4.2 Variante B: über den Camunda Modeler

Zuerst den Subprozess, dann den Hauptprozess deployen (REST-Endpoint `http://localhost:8080/engine-rest`). Dabei unter **Include additional files** die zugehörigen `.form`-Dateien mit auswählen: beim Subprozess `service_ut05` bis `service_ut10`, beim Hauptprozess `service_start` und `service_ut01` bis `service_ut04`.

### 4.3 Camunda Run starten

Im Ordner `camunda-bpm-run-7.23.0`:

```bash
# macOS / Linux – mit diesen Parametern läuft Camunda im Vordergrund und das Log ist sichtbar
./start.sh --webapps --rest
```

```powershell
# Windows (PowerShell). Enthält der Pfad Leerzeichen, Anführungszeichen setzen:
cd "C:\Pfad mit Leerzeichen\camunda-bpm-run-7.23.0"
.\start.bat
```

Warten, bis im Log `Started CamundaBpmRun` steht. Dann im Browser öffnen:

**http://localhost:8080/camunda/app/** · Anmeldung: `demo` / `demo`

Das Fenster muss offen bleiben, denn dort erscheinen auch die E-Mails und die Slack-Meldung. Beenden: unter macOS **control + C**, danach `./shutdown.sh`; unter Windows **Strg + C** und die Frage „Batchvorgang abbrechen?“ mit `J` bestätigen.

**Hinweis macOS:** `./start.sh` ohne Parameter startet Camunda im Hintergrund. Das Log ist dann nicht zu sehen, und ein späterer Start meldet „already in operation“ (siehe Abschnitt 8).

**Kontrolle:** Unter Cockpit → **Processes** stehen „Servicemeldung bearbeiten“ und „Störung beheben“.

---

## 5. RPA-Bot „Gutschrift erfassen“ einrichten

### 5.1 Funktionsweise

Der Schritt „Gutschrift in Buchhaltung erfassen“ ist ein External Task mit dem Topic `rpa-gutschrift`. Der UiPath-Bot arbeitet ihn in vier Schritten ab:

1. **Aufgabe abholen:** HTTP POST an `/engine-rest/external-task/fetchAndLock` (Worker `uipath-bot`, Sperre 60 Sekunden). Dabei werden `auftragsnummer`, `gutschriftBetrag` und `gutschriftBegruendung` gelesen. Gibt es keine offene Aufgabe, meldet der Bot „Keine Gutschrift offen“ und endet.
2. **Gutschriftnummer erzeugen:** `GS-` + Datum und Uhrzeit, z. B. `GS-20261216-235850`.
3. **In Excel eintragen:** Der Bot öffnet `Buchhaltungstabelle_bot3.xlsx`, Blatt `Tabelle1`, sucht die Zeile mit der Auftragsnummer und schreibt Gutschrift (Spalte D), Grund (E) und Gutschriftnummer (F). Danach speichert er die Datei.
4. **Abschluss melden:** HTTP POST an `/engine-rest/external-task/{id}/complete` mit der Variable `gutschriftNummer`. Der Prozess läuft weiter zur Abschlussmeldung.

### 5.2 Einrichten

1. Die Datei `rpa/Buchhaltungstabelle_bot3.xlsx` bleibt, wo sie ist, und muss geschlossen sein. Spalten- und Blattnamen nicht ändern.
2. Den Ordner `rpa/RPA_GutschriftErfassen` in UiPath Studio öffnen: **Lokales Projekt öffnen** → `project.json`. Fehlende Pakete lädt Studio beim ersten Öffnen automatisch (u. a. `UiPath.WebAPI.Activities`, `UiPath.Excel.Activities`).
3. Am Bot muss nichts angepasst werden. Der Excel-Pfad ist als Argument `in_ExcelPfad` mit dem Standardwert `"..\Buchhaltungstabelle_bot3.xlsx"` hinterlegt. UiPath startet im Projektordner, `..\` ist also der Ordner `rpa/`.

Camunda Run muss auf **demselben Rechner** laufen, da der Bot `http://localhost:8080` anspricht.

### 5.3 Bot starten

Wenn ein Prozess bei „Gutschrift in Buchhaltung erfassen“ wartet (siehe Testfall 4): In UiPath Studio **F5** drücken. Im Tab **Ausgabe** erscheint `Gutschrift GS-… für AT-… erfasst`.

---

## 6. Testen

### 6.1 Vorgehen in der Tasklist

1. Tasklist → **Start process** → „Servicemeldung bearbeiten“.
2. Die Aufgaben erscheinen im Filter **All tasks**. Jede Aufgabe zuerst mit **Claim** übernehmen und dann mit **Complete** abschließen.
3. Die Aufgaben gehören zu den Gruppen `servicedesk`, `kundenmanagement` und `technik`. Der Benutzer `demo` kann alle bearbeiten.

**Wo man die Ergebnisse sieht**
- **Prozessvariablen:** Cockpit → Prozess → Instanz anklicken → Reiter **Variables** (bei beendeten Instanzen unter **History**).
- **E-Mails und Slack-Nachricht:** im Log von Camunda Run. Die Zeilen beginnen mit `STANDWERK.Service`.

### 6.2 Testdaten für das Startformular

| Feld | Wert |
|---|---|
| Kunde (Firma) | Nordic Tech GmbH |
| Auftragsnummer | **AT-2026-00123** (steht in der Buchhaltungstabelle, wichtig für Testfall 4) |
| Messe | IFA Berlin |
| Hallen- und Standnummer | H 4.2, B14 |
| Art der Meldung | je nach Testfall |
| Betroffene Komponente | Bildschirm / Digital Signage |
| Beschreibung | LED-Wall bleibt seit 10 Uhr schwarz, Neustart hilft nicht. |
| Festgestellt am | heutiges Datum |
| Ansprechpartner | Lena Berg |
| Telefon | +49 170 1234567 |
| E-Mail | lena.berg@nordictech.example |

### 6.3 Testfälle

#### Testfall 0: Eingabeprüfung im Startformular

| Eingabe | Erwartetes Ergebnis |
|---|---|
| E-Mail `lena` | Fehlermeldung, Start nicht möglich |
| Auftragsnummer `AT-26-1` | Fehlermeldung (Format `AT-JJJJ-NNNNN`) |
| Telefon `abc` | Fehlermeldung |
| Pflichtfeld leer | Fehlermeldung |

#### Testfall 1: Technische Störung mit Schleife (Subprozess)

1. Art der Meldung **Technische Störung** → **Meldung prüfen und priorisieren**: Priorität **Hoch**.
2. **Ferndiagnose durchführen**: Diagnose eintragen, „Fernbehebung möglich“ **nicht** anhaken.
3. **Techniker-Einsatz planen**: Techniker und Datum eintragen.
4. **Störung vor Ort beheben**: Checkliste abhaken.
5. **Behebung dokumentieren**: Ursache, Maßnahme und Dauer eintragen, z. B. `45`.
6. **Behebung mit Kunden bestätigen**: Haken **nicht** setzen.
7. Es erscheint wieder **Ferndiagnose durchführen**, die vorherige Diagnose ist vorausgefüllt. Jetzt „Fernbehebung möglich“ anhaken → **Störung aus der Ferne beheben** → dokumentieren → bestätigen, diesmal **mit** Haken.

**Erwartetes Ergebnis**
- Im Log steht die Slack-Nachricht. Ohne Webhook erscheint `Slack: nicht gesendet: …`, das ist normal (siehe 7.2).
- Im Log steht die Abschlussmeldung mit Ursache, Maßnahme und „Dauer der Störung: 45 Minuten“.
- In den Variablen des Hauptprozesses stehen `ursache`, `massnahme`, `dauerMinuten`, `diagnose` und `mailAbschlussText`.

#### Testfall 2: Rückfrage

1. Art der Meldung **Rückfrage** → Meldung prüfen → **Rückfrage beantworten**: Antworttext mit mindestens 20 Zeichen eintragen.

**Erwartetes Ergebnis:** Im Log stehen zwei E-Mails: die Antwort (Betreff „Ihre Rückfrage zu Auftrag …“, mit dem Antworttext) und die Abschlussmeldung („Ihre Rückfrage wurde beantwortet …“).

#### Testfall 3: Reklamation abgelehnt

1. Art der Meldung **Reklamation** → Meldung prüfen → **Reklamation bewerten**: Haken **nicht** setzen.
2. **Ablehnung begründen**: Begründung mit mindestens 20 Zeichen eintragen.

**Erwartetes Ergebnis:** Die Abschlussmeldung im Log enthält „… können sie aber leider nicht anerkennen“ und die eingegebene Begründung wörtlich.

#### Testfall 4: Reklamation berechtigt (RPA-Bot)

1. Art der Meldung **Reklamation**, Auftragsnummer **AT-2026-00123** → Meldung prüfen → **Reklamation bewerten**: Haken setzen, Gutschrift `450`, Begründung `2 Stunden Ausfall der LED-Wall`.
2. Der Prozess wartet jetzt im Schritt **„Gutschrift in Buchhaltung erfassen“**. Im Cockpit steht dort ein blauer Punkt mit der Zahl 1.
3. Excel schließen und den Bot in UiPath Studio mit **F5** starten (siehe 5.3). Ohne UiPath den Schritt von Hand abschließen, siehe 7.1.

**Erwartetes Ergebnis (mit Bot)**
- In `Buchhaltungstabelle_bot3.xlsx` stehen in der Zeile von AT-2026-00123: Gutschrift **450 €**, die Begründung und eine Gutschriftnummer `GS-JJJJMMTT-hhmmss`.
- Im Cockpit ist die Instanz nicht mehr bei „Gutschrift in Buchhaltung erfassen“.
- Die Abschlussmeldung im Log enthält „Gutschrift: 450 EUR (Gutschrift-Nr. GS-…)“ und die Begründung.

**Zusatztest:** Bot ein zweites Mal starten, ohne dass ein Prozess wartet. In der UiPath-Ausgabe steht „Keine Gutschrift offen“, Excel bleibt unverändert.

---

## 7. Ohne RPA-Bot und ohne Slack testen

### 7.1 Gutschrift-Schritt von Hand abschließen

Ohne UiPath (z. B. auf einem Mac) lässt sich der External Task `rpa-gutschrift` auch von Hand abschließen. Die Excel-Tabelle wird dabei nicht befüllt.

**Windows (PowerShell):**

```powershell
$base = "http://localhost:8080/engine-rest"
$body = '{"workerId":"test","maxTasks":1,"topics":[{"topicName":"rpa-gutschrift","lockDuration":60000}]}'
$task = Invoke-RestMethod -Method Post -Uri "$base/external-task/fetchAndLock" -ContentType "application/json" -Body $body
$done = '{"workerId":"test","variables":{"gutschriftNummer":{"value":"GS-TEST-001","type":"String"}}}'
Invoke-RestMethod -Method Post -Uri "$base/external-task/$($task[0].id)/complete" -ContentType "application/json" -Body $done
```

**macOS / Linux (Terminal):**

```bash
# 1. Aufgabe abholen – in der Ausgabe den Wert hinter "id" kopieren
curl -s -X POST http://localhost:8080/engine-rest/external-task/fetchAndLock \
  -H "Content-Type: application/json" \
  -d '{"workerId":"test","maxTasks":1,"topics":[{"topicName":"rpa-gutschrift","lockDuration":60000}]}'

# 2. Aufgabe abschließen – <ID> durch den kopierten Wert ersetzen
curl -s -X POST http://localhost:8080/engine-rest/external-task/<ID>/complete \
  -H "Content-Type: application/json" \
  -d '{"workerId":"test","variables":{"gutschriftNummer":{"value":"GS-TEST-001","type":"String"}}}'
```

### 7.2 Slack-Alarm (optional)

Die Webhook-URL steht absichtlich **nicht** im Modell, weil Slack Webhooks sperrt, sobald sie in einem Git-Repository auftauchen. **Zum Testen ist Slack nicht nötig.** Ohne Webhook läuft der Prozess normal weiter, im Log steht eine Warnung mit der Nachricht, die gesendet worden wäre, und die Variable `slackStatus` zeigt „nicht gesendet: Umgebungsvariable STANDWERK_SLACK_WEBHOOK fehlt“.

Wer Slack testen möchte, setzt die Variable **im selben Fenster direkt vor** dem Start von Camunda Run. Läuft Camunda bereits, zuerst beenden, da die Variable nur beim Start gelesen wird. Die Webhook-URL erhält man auf Anfrage von Anahita Karimi (Test-Workspace „Standwerk Test“, Kanal `#technik`).

```bash
# macOS / Linux
export STANDWERK_SLACK_WEBHOOK=https://hooks.slack.com/services/...
./start.sh --webapps --rest
```

```powershell
# Windows (PowerShell)
$env:STANDWERK_SLACK_WEBHOOK="https://hooks.slack.com/services/..."
.\start.bat
```

```bat
:: Windows (Eingabeaufforderung / cmd)
set STANDWERK_SLACK_WEBHOOK=https://hooks.slack.com/services/...
start.bat
```

**Prüfen (macOS):** `echo $STANDWERK_SLACK_WEBHOOK | cut -c1-30` zeigt den Anfang der Adresse, ohne sie ganz preiszugeben.

**Erwartetes Ergebnis:** Nach „Meldung prüfen“ bei einer technischen Störung erscheint in `#technik` die Nachricht „Neue Störung – Priorität …“ mit Kunde, Auftrag, Messe/Stand, Komponente, Beschreibung und Kontakt. Im Log steht `Slack: gesendet (HTTP 200)`.

---

## 8. Probleme und Lösungen

| Problem | Ursache | Lösung |
|---|---|---|
| Tasklist zeigt „form failure“ oder „form not found“ | Formulare nicht im selben Deployment wie das BPMN | `.form`-Dateien mit deployen, Variante A oder B (siehe 4) |
| Log zeigt `Auto-Deploying resources: []` | Dateien liegen nicht direkt in `configuration/resources` oder Camunda wurde nicht neu gestartet | Ordner prüfen, Camunda mit Strg + C beenden und neu starten |
| Log: `Port 8080 was already in use` | Ein anderes Programm läuft auf Port 8080 | macOS/Linux: `lsof -nP -iTCP:8080 -sTCP:LISTEN`, dann `kill <PID>`. Windows: `netstat -ano \| findstr :8080`, dann `taskkill /PID <PID> /F`. Danach neu starten. |
| `A Camunda Run instance is already in operation` | Camunda läuft noch, z. B. im Hintergrund nach `./start.sh` ohne Parameter | `./shutdown.sh` ausführen. Hilft das nicht, die Datei `internal/run.pid` löschen. Danach neu starten. |
| Keine Slack-Nachricht, Log zeigt „Umgebungsvariable … fehlt“ | Variable nicht gesetzt oder Camunda nicht neu gestartet | Camunda beenden, Variable im selben Fenster setzen, neu starten (siehe 7.2) |
| Prozess hängt bei „Gutschrift in Buchhaltung erfassen“ | Wartet auf den RPA-Bot | Bot starten (5.3) oder Schritt von Hand abschließen (7.1) |
| UiPath: „Ordner … ist nicht vorhanden“ oder Datei nicht gefunden | `Buchhaltungstabelle_bot3.xlsx` liegt nicht eine Ebene über dem Projektordner | Datei neben den Ordner `RPA_GutschriftErfassen` legen (siehe 5.2) |
| UiPath: Read Range mit Fehler `0x800AC472` | Excel ist blockiert, meist weil die Datei aus dem Internet heruntergeladen wurde (Geschützte Ansicht) oder Excel noch läuft | Rechtsklick auf die Datei → Eigenschaften → „Zulassen“ anhaken; Excel im Task-Manager beenden; 60 Sekunden warten und Bot neu starten |
| Bot meldet „Keine Gutschrift offen“, obwohl ein Prozess wartet | Aufgabe ist noch von einem vorherigen Lauf gesperrt | 60 Sekunden warten und erneut starten |
| Incident im Cockpit bei einem Script-Task | Fehler im Skript (Script-Tasks laufen asynchron) | Fehlermeldung unter **Incidents** ansehen, nach der Korrektur **Retry** klicken |

---

## 9. Technik (Kurzüberblick)

Ausführliche Beschreibung von Skripten, E-Mail-Texten und Variablen: siehe Entwicklerdokumentation.

### Service- und Script-Tasks

| Task | Typ | Funktion |
|---|---|---|
| Technikteam alarmieren | JavaScript, REST | HTTP POST an einen Slack Incoming Webhook. Ergebnis in `slackStatus`. |
| Antwort per E-Mail senden | JavaScript | Erstellt Empfänger, Betreff und Text (`mailAntwort*`) und schreibt die E-Mail ins Log |
| Abschlussmeldung an Kunden senden | JavaScript | Text je nach `meldungsart` (`mailAbschluss*`), Ausgabe ins Log |
| Gutschrift in Buchhaltung erfassen | External Task `rpa-gutschrift`, UiPath-Bot | Eingabe: `auftragsnummer`, `gutschriftBetrag`, `gutschriftBegruendung`. Rückgabe: `gutschriftNummer`. |

Die Script-Tasks sind asynchron (`asyncBefore`). Ein Fehler erscheint daher als Incident und bricht nicht das Absenden eines Formulars ab.

### Gateways

| Gateway | Ausgang | Bedingung |
|---|---|---|
| Art der Meldung? | Störung / Rückfrage / Reklamation | `${meldungsart == 'stoerung'}` / `'rueckfrage'` / `'reklamation'` |
| Reklamation berechtigt? | Ja / Nein | `${reklamationBerechtigt}` / `${!reklamationBerechtigt}` |
| Fernbehebung möglich? | Ja / Nein | `${fernbehebungMoeglich}` / `${!fernbehebungMoeglich}` |
| Problem gelöst? | Ja / Nein (zurück zur Ferndiagnose) | `${problemGeloest}` / `${!problemGeloest}` |

### Call Activity „Störung beheben“

- **Aufruf:** `Process_StoerungBeheben`, Binding `latest`, Business Key wird übergeben
- **Eingabe:** `kundenname`, `auftragsnummer`, `messename`, `standnummer`, `komponente`, `beschreibung`, `prioritaet`, `ansprechpartner`, `telefon`
- **Ausgabe:** `massnahme`, `dauerMinuten`, `ursache`, `diagnose`

### Bekannte Grenzen

- **E-Mails werden nicht wirklich verschickt.** Sie werden vollständig erstellt und ins Log geschrieben. Für echten Versand bräuchte Camunda Run eine Mail-Erweiterung und SMTP-Zugangsdaten.
- **„Festgestellt am“** kann nicht auf „nicht in der Zukunft“ geprüft werden. Camunda Forms bieten diese Prüfung nicht an.
- **Datumsfelder** (`festgestelltAm`, `einsatzDatum`) werden als Text im Format `JJJJ-MM-TT` gespeichert.
- **Der Bot läuft nur unter Windows** und nur auf dem Rechner, auf dem auch Camunda Run läuft (`localhost`).
- Ist die Auftragsnummer nicht in der Buchhaltungstabelle, meldet der Bot den Schritt trotzdem als erledigt, schreibt aber nichts in Excel.

---

## Versionen

| Version | Datum | Änderung |
|---|---|---|
| 1.4 | 18.12.2026 | Excel-Pfad im Bot als relatives Argument `in_ExcelPfad`, Tabelle heißt `Buchhaltungstabelle_bot3.xlsx`, kein Anpassen des Bots mehr nötig |
| 1.3 | 17.12.2026 | RPA-Bot „Gutschrift erfassen“ fertig (UiPath-Projekt + Buchhaltungstabelle); Deployment über `configuration/resources`; Java-21-Hinweise für Windows; Testfall 4 mit Bot; Slack-Anbindung erfolgreich getestet (Start-Befehle für macOS, PowerShell und cmd); neue Einträge unter „Probleme und Lösungen“ |
| 1.2 | 14.12.2026 | Umstellung auf Camunda Forms mit Bearbeitungshinweisen; Prüfung von Auftragsnummer, E-Mail und Telefon im Startformular |
| 1.1 | 08.12.2026 | Script-Tasks für Slack und E-Mail, Andockstelle für den RPA-Bot, neue Felder |
