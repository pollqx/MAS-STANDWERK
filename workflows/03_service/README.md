# Service: Servicemeldung bearbeiten

**Projekt:** STANDWERK (Gruppe 05) · **Prozess:** `03_service`
**Verantwortlich:** Anahita Karimi · **Version Tag:** 1.0.0 · **Stand:** 14.12.2026

---

## 1. Worum geht es?

STANDWERK baut Messestände und stattet sie mit Medientechnik aus (Bildschirme, Licht, Audio, Lead-Terminals). Während einer Messe meldet sich ein Aussteller mit einem Anliegen zu seinem Stand. Der Prozess **„Servicemeldung bearbeiten“** nimmt diese Meldung auf. Der Service-Desk prüft sie und legt eine Priorität fest. Danach verzweigt der Prozess in einen von drei Wegen:

| Art der Meldung | Was passiert |
|---|---|
| **Technische Störung** | Der Subprozess **„Störung beheben“** startet. Das Technikteam wird per Slack alarmiert, macht eine Ferndiagnose und behebt die Störung entweder aus der Ferne oder mit einem Techniker vor Ort. Der Kunde bestätigt die Behebung. Ist das Problem nicht gelöst, beginnt die Diagnose erneut. |
| **Rückfrage** | Das Kundenmanagement beantwortet die Frage. Die Antwort wird automatisch als E-Mail erstellt. |
| **Reklamation** | Das Kundenmanagement bewertet die Reklamation. Ist sie berechtigt, trägt ein RPA-Bot die Gutschrift in die Buchhaltung ein. Ist sie nicht berechtigt, wird die Ablehnung begründet. |

Zum Schluss erhält der Kunde in allen drei Fällen eine Abschlussmeldung per E-Mail.

---

## 2. Dateien

| Datei | Inhalt |
|---|---|
| `bpmn/Service_Hauptprozess_STANDWERK.bpmn` | Hauptprozess „Servicemeldung bearbeiten“ (`Process_Service`) |
| `bpmn/Service_Subprozess_StoerungBeheben.bpmn` | Subprozess „Störung beheben“ (`Process_StoerungBeheben`), aufgerufen per Call Activity |
| `forms/service_start.form` | Startformular |
| `forms/service_ut01_meldung_pruefen.form` … `forms/service_ut04_ablehnung_begruenden.form` | User-Task-Formulare des **Hauptprozesses** |
| `forms/service_ut05_ferndiagnose.form` … `forms/service_ut10_bestaetigen.form` | User-Task-Formulare des **Subprozesses** |

Alle Formulare sind Camunda Forms. Jedes zeigt oben einen kurzen Bearbeitungshinweis (Anforderung 4.4), darunter die Falldaten (schreibgeschützt) und die Eingabefelder. Jede User Task hat außerdem eine Beschreibung, die in der Tasklist im Reiter **Description** erscheint (Anforderung 4.1).

| User Task | Prozess | Formular | Gruppe |
|---|---|---|---|
| Meldung prüfen und priorisieren | Haupt | `service_ut01_meldung_pruefen` | `service_desk` |
| Rückfrage beantworten | Haupt | `service_ut02_rueckfrage_beantworten` | `kundenmanagement` |
| Reklamation bewerten | Haupt | `service_ut03_reklamation_bewerten` | `kundenmanagement` |
| Ablehnung begründen | Haupt | `service_ut04_ablehnung_begruenden` | `kundenmanagement` |
| Ferndiagnose durchführen | Sub | `service_ut05_ferndiagnose` | `technik` |
| Störung aus der Ferne beheben | Sub | `service_ut06_fernbehebung` | `technik` |
| Techniker-Einsatz planen | Sub | `service_ut07_einsatz_planen` | `technik` |
| Störung vor Ort beheben | Sub | `service_ut08_vor_ort_beheben` | `technik` |
| Behebung dokumentieren | Sub | `service_ut09_dokumentieren` | `technik` |
| Behebung mit Kunden bestätigen | Sub | `service_ut10_bestaetigen` | `technik` |

---

## 3. Vorbereitung

Einrichtung, Start und Benutzergruppen von Camunda Run sind in **[docs/setup-camunda-run.md](../../docs/setup-camunda-run.md)** beschrieben. Für diesen Prozess wichtig:

- **Java 21 (oder 17).** Mit neueren Java-Versionen wie 25 startet Camunda zwar, die JavaScript-Tasks brechen aber mit „Could not initialize class …GraalJSScriptEngine“ ab.
- **Gruppen** `service_desk`, `kundenmanagement` und `technik` mit dem Benutzer `demo` anlegen (Setup-Anleitung, Abschnitt 4). Alternativ in der Tasklist den Filter **All tasks** verwenden.
- Weitere Bibliotheken sind nicht nötig. Die Script-Tasks nutzen die in Camunda Run enthaltene JavaScript-Engine.

---

## 4. Deployment

Die Formulare sind mit `Binding: deployment` verknüpft. Haupt- und Subprozess werden daher zusammen mit **allen 11 Formularen in einem Deployment** hochgeladen:

1. Im Camunda Modeler `bpmn/Service_Hauptprozess_STANDWERK.bpmn` öffnen und unten links auf die **Rakete** klicken.
2. **REST Endpoint:** `http://localhost:8080/engine-rest` · **Authentication:** `None`
3. Unter **Include additional files** auswählen:
   - `bpmn/Service_Subprozess_StoerungBeheben.bpmn`
   - `forms/service_start.form`
   - alle 10 User-Task-Formulare `forms/service_ut01_…` bis `forms/service_ut10_…`
4. Auf **Deploy** klicken. Danach stehen unter Cockpit → **Processes** die Prozesse „Servicemeldung bearbeiten“ und „Störung beheben“.

*Alternativ:* Beide `.bpmn`- und alle 11 `.form`-Dateien nach `configuration/resources/` im Camunda-Run-Ordner kopieren und Camunda Run neu starten.

---

## 5. Testen

### 5.1 Vorgehen

1. In der Tasklist (`http://localhost:8080/camunda`, Login `demo` / `demo`) auf **Start process** → „Servicemeldung bearbeiten“ klicken.
2. Links den Filter **All tasks** wählen. Jede Aufgabe zuerst mit **Claim** übernehmen und dann mit **Complete** abschließen.

**Wo man die Ergebnisse sieht**
- **Prozessvariablen:** Cockpit → Prozess → Instanz anklicken → Reiter **Variables** (bei beendeten Instanzen unter **History**).
- **E-Mails und Slack-Nachricht:** im Terminal bzw. Log von Camunda Run. Die Zeilen enthalten `STANDWERK.Service`.

### 5.2 Testdaten für das Startformular

| Feld | Wert |
|---|---|
| Kunde (Firma) | Nordic Tech GmbH |
| Auftragsnummer | AT-2026-00123 |
| Messe | IFA Berlin 2026 |
| Hallen- und Standnummer | Halle 4.2, Stand B14 |
| Art der Meldung | je nach Testfall |
| Betroffene Komponente | Bildschirm / Digital Signage |
| Beschreibung | Hauptscreen der 4×2 m LED-Wall zeigt seit 09:15 Uhr kein Signal mehr. |
| Festgestellt am | 04.09.2026 |
| Ansprechpartner | Lena Lindqvist |
| Telefon | +49 170 1234567 |
| E-Mail | l.lindqvist@nordictech.com |

### 5.3 Testfälle

#### Testfall 0: Eingabeprüfung im Startformular

| Eingabe | Erwartetes Ergebnis |
|---|---|
| E-Mail `test` | Fehlermeldung, Start nicht möglich |
| Auftragsnummer `AT-26-1` | Fehlermeldung (Format `AT-JJJJ-NNNNN`) |
| Telefon `abc` | Fehlermeldung |
| Pflichtfeld leer | Fehlermeldung |

#### Testfall 1: Technische Störung mit Schleife (Subprozess)

1. Art der Meldung **Technische Störung** → **ut01 Meldung prüfen**: Priorität **Hoch**.
2. **ut05 Ferndiagnose**: Diagnose eintragen, „Fernbehebung möglich“ **nicht** anhaken.
3. **ut07 Einsatz planen**: Techniker und Datum eintragen.
4. **ut08 Vor Ort beheben**: Checkliste abhaken.
5. **ut09 Dokumentieren**: Ursache, Maßnahme und Dauer eintragen, z. B. `45`.
6. **ut10 Bestätigen**: Haken **nicht** setzen.
7. Es erscheint wieder **ut05 Ferndiagnose**, die vorherige Diagnose ist vorausgefüllt. Jetzt „Fernbehebung möglich“ anhaken → **ut06 Fernbehebung** → **ut09** → **ut10**, diesmal **mit** Haken.

**Erwartetes Ergebnis**
- Im Log steht die Slack-Nachricht. Ohne Webhook erscheint `Slack: nicht gesendet: …`, das ist normal (siehe 6.2).
- Im Log steht die Abschlussmeldung mit Ursache, Maßnahme und „Dauer der Störung: 45 Minuten“.
- In den Variablen des Hauptprozesses stehen `ursache`, `massnahme`, `dauerMinuten`, `diagnose` und `mailAbschlussText`.

#### Testfall 2: Rückfrage

Art der Meldung **Rückfrage** → **ut01** → **ut02 Rückfrage beantworten**: Antworttext mit mindestens 20 Zeichen eintragen.

**Erwartetes Ergebnis:** Im Log stehen zwei E-Mails: die Antwort (Betreff „Ihre Rückfrage zu Auftrag …“, mit dem Antworttext) und die Abschlussmeldung („Ihre Rückfrage wurde beantwortet …“).

#### Testfall 3: Reklamation abgelehnt

Art der Meldung **Reklamation** → **ut01** → **ut03 Reklamation bewerten**: Haken **nicht** setzen → **ut04 Ablehnung begründen**: Begründung mit mindestens 20 Zeichen eintragen.

**Erwartetes Ergebnis:** Die Abschlussmeldung im Log enthält „… können sie aber leider nicht anerkennen“ und die eingegebene Begründung wörtlich.

#### Testfall 4: Reklamation berechtigt (RPA-Bot)

1. Art der Meldung **Reklamation** → **ut01** → **ut03 Reklamation bewerten**: Haken setzen, Gutschrift z. B. `150` und eine Begründung eintragen.
2. Der Prozess wartet jetzt im Schritt **„Gutschrift in Buchhaltung erfassen“** auf den RPA-Bot. Ohne Bot schließt man den Schritt von Hand ab, siehe 6.1.

**Erwartetes Ergebnis:** Die Abschlussmeldung im Log enthält „Gutschrift: 150 EUR (Gutschrift-Nr. GS-TEST-001)“ und die Begründung.

---

## 6. Ohne RPA-Bot und ohne Slack testen

### 6.1 Gutschrift-Schritt von Hand abschließen

Der Schritt „Gutschrift in Buchhaltung erfassen“ ist ein External Task mit dem Topic `rpa-gutschrift`. Normalerweise holt ihn der UiPath-Bot ab. Ohne Bot geht es so:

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

### 6.2 Slack-Alarm (optional)

Die Webhook-URL steht absichtlich **nicht** im Modell, weil Slack Webhooks sperrt, sobald sie in einem Git-Repository auftauchen. **Zum Testen ist Slack nicht nötig.** Ohne Webhook läuft der Prozess normal weiter, im Log steht eine Warnung mit der Nachricht, die gesendet worden wäre, und die Variable `slackStatus` zeigt „nicht gesendet: Umgebungsvariable STANDWERK_SLACK_WEBHOOK fehlt“.

Wer Slack testen möchte, setzt die Variable **vor** dem Start von Camunda Run:

```bash
# macOS / Linux
export STANDWERK_SLACK_WEBHOOK=https://hooks.slack.com/services/...
./start.sh
```

```bat
:: Windows
set STANDWERK_SLACK_WEBHOOK=https://hooks.slack.com/services/...
start.bat
```

---

## 7. Probleme und Lösungen

Allgemeine Startprobleme: siehe [Setup-Anleitung, Abschnitt 6](../../docs/setup-camunda-run.md#6-allgemeine-fehlerbehebung-alle-systeme).

| Problem | Ursache | Lösung |
|---|---|---|
| Browser zeigt „Whitelabel Error Page … 404“ | Ein anderes Programm belegt Port 8080, Camunda Run ist gar nicht gestartet | Im Log nach `Port 8080 was already in use` suchen. Das andere Programm beenden (macOS/Linux: `lsof -nP -iTCP:8080 -sTCP:LISTEN`, dann `kill <PID>`; Windows: `netstat -ano \| findstr :8080`, dann `taskkill /PID <PID> /F`) oder Port 8081 verwenden (Setup-Anleitung, Abschnitt 3). |
| `A Camunda Run instance is already in operation` | Merkdatei eines abgebrochenen Starts | Datei `internal/run.pid` im Camunda-Ordner löschen und neu starten |
| Aufgabe öffnet sich mit „form not found“ | Formular nicht im selben Deployment | Neu deployen und alle `.form`-Dateien mit auswählen (siehe 4) |
| Prozess hängt bei „Gutschrift in Buchhaltung erfassen“ | Wartet auf den RPA-Bot | Schritt von Hand abschließen (siehe 6.1) |
| Incident bei einem Script-Task | Fehler im Skript, z. B. falsche Java-Version (siehe 3) | Fehlermeldung im Cockpit unter **Incidents** ansehen. Nach der Korrektur **Retry** klicken. |

---

## 8. Technik (Kurzüberblick)

Ausführliche Beschreibung von Skripten, E-Mail-Texten und Variablen: siehe Entwicklerdokumentation.

### Service- und Script-Tasks

| Task | Typ | Funktion |
|---|---|---|
| Technikteam alarmieren | JavaScript, REST | HTTP POST an einen Slack Incoming Webhook. Ergebnis in `slackStatus`. |
| Antwort per E-Mail senden | JavaScript | Erstellt Empfänger, Betreff und Text (`mailAntwort*`) und schreibt die E-Mail ins Log |
| Abschlussmeldung an Kunden senden | JavaScript | Text je nach `meldungsart` (`mailAbschluss*`), Ausgabe ins Log |
| Gutschrift in Buchhaltung erfassen | External Task `rpa-gutschrift` | UiPath-Bot. Eingabe: `auftragsnummer`, `kundenname`, `gutschriftBetrag`, `gutschriftBegruendung`. Rückgabe: `gutschriftNummer`. |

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
- **Datumsfelder** (`festgestelltAm`, `einsatzDatum`) werden als ISO-Text `JJJJ-MM-TT` gespeichert.

