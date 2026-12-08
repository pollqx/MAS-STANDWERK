# Service: Servicemeldung bearbeiten (STANDWERK, Gruppe 05)

Verantwortlich: Anahita Karimi · Stand: 08.12.2026 

## Dateien

| Datei | Inhalt | Prozess-ID |
|---|---|---|
| `Service_Hauptprozess_STANDWERK.bpmn` | Hauptprozess „Servicemeldung bearbeiten“ mit Startformular | `Process_Service` |
| `Service_Subprozess_StoerungBeheben.bpmn` | Subprozess „Störung beheben“, aufgerufen per Call Activity | `Process_StoerungBeheben` |

Beide Dateien müssen deployt sein. Der Hauptprozess ruft den Subprozess über die Call Activity „Störung beheben“ mit Binding `latest` auf.

## Voraussetzungen

- Camunda Run 7.23.0 mit der Team-Konfiguration (siehe Setup-Anleitung AP-59)
- **Java 21** (oder 17). Mit neueren Java-Versionen wie 25 startet Camunda zwar, die JavaScript-Tasks brechen aber mit „Could not initialize class …GraalJSScriptEngine“ ab. Unter macOS vor dem Start: `export JAVA_HOME=$(/usr/libexec/java_home -v 21)`
- Camunda Modeler 5.x mit Ausführungsplattform Camunda 7.23
- Keine zusätzlichen Bibliotheken: Die JavaScript-Tasks nutzen die in Camunda Run enthaltene JavaScript-Engine (GraalJS) und den HTTP-Client von Java.

## Slack-Anbindung einrichten (optional)

Die Webhook-URL steht absichtlich **nicht** im Modell. Slack sperrt Webhooks automatisch, sobald sie in einem GitHub-Repository auftauchen. Die URL wird stattdessen als Umgebungsvariable gesetzt, bevor Camunda Run startet:

```bat
:: Windows (Eingabeaufforderung, im Camunda-Run-Ordner)
set STANDWERK_SLACK_WEBHOOK=https://hooks.slack.com/services/...
start.bat
```

```bash
# macOS / Linux
export STANDWERK_SLACK_WEBHOOK=https://hooks.slack.com/services/...
./start.sh
```

Ohne diese Variable läuft der Prozess trotzdem fehlerfrei. Die Variable `slackStatus` zeigt dann „nicht gesendet: Umgebungsvariable STANDWERK_SLACK_WEBHOOK fehlt“, und die Nachricht steht im Log von Camunda Run.

## Deployen

1. Camunda Run starten und warten, bis `http://localhost:8080/camunda` erreichbar ist (Login `demo` / `demo`).
2. Im Camunda Modeler zuerst `Service_Subprozess_StoerungBeheben.bpmn` öffnen und deployen (Rakete unten links, Endpoint `http://localhost:8080/engine-rest`).
3. Danach `Service_Hauptprozess_STANDWERK.bpmn` deployen.
4. Im Cockpit unter **Processes** prüfen, ob beide Prozesse in Version 1.1 erscheinen.

## Testen in der Tasklist

Prozess starten über Tasklist → **Start process** → „Servicemeldung bearbeiten“. Testdaten für das Startformular:

| Feld | Wert |
|---|---|
| Kunde (Firma) | Nordic Tech GmbH |
| Auftragsnummer | AT-2026-00123 (genau 13 Zeichen) |
| Messe | IFA Berlin 2026 |
| Hallen- und Standnummer | Halle 4.2, Stand B14 |
| Art der Meldung | je nach Testfall (siehe unten) |
| Betroffene Komponente | Bildschirm / Digital Signage |
| Beschreibung | Hauptscreen der 4×2 m LED-Wall zeigt seit 09:15 Uhr kein Signal mehr. |
| Festgestellt am | 04.09.2026 |
| Ansprechpartner / Telefon / E-Mail | Lena Lindqvist / +49 170 1234567 / l.lindqvist@nordictech.com |

Die User Tasks sind den Gruppen `servicedesk`, `kundenmanagement` und `technik` zugeordnet. Der Benutzer `demo` sieht sie im Filter **All tasks** und kann sie mit **Claim** übernehmen.

### Testfall 1: Technische Störung (Subprozess)
1. Meldung prüfen und priorisieren → Priorität „Hoch“
2. Der Subprozess startet und alarmiert Slack (Variable `slackStatus`).
3. Ferndiagnose → „Fernbehebung möglich“ **nicht** anhaken → Techniker-Einsatz planen → Störung vor Ort beheben
4. Behebung dokumentieren → Behebung mit Kunden bestätigen, Haken **nicht** setzen → zurück zur Ferndiagnose (Schleife testen)
5. Zweiter Durchlauf mit „Fernbehebung möglich“ angehakt → Störung aus der Ferne beheben → dokumentieren → bestätigen mit Haken
6. Im Cockpit stehen `massnahme`, `ursache`, `dauerMinuten` wieder im Hauptprozess und `mailAbschlussText` ist erstellt.

### Testfall 2: Rückfrage
Meldung prüfen → Rückfrage beantworten → `mailAntwortText` und `mailAbschlussText` im Cockpit prüfen.

### Testfall 3: Reklamation abgelehnt
Meldung prüfen → Reklamation bewerten ohne Haken → Ablehnung begründen → Abschlussmeldung enthält die Begründung.

### Testfall 4: Reklamation berechtigt (RPA-Bot)
Meldung prüfen → Reklamation bewerten mit Haken und Betrag → der Prozess wartet beim External Task `rpa-gutschrift`, bis der UiPath-Bot die Aufgabe abholt.

Ohne Bot lässt sich der Schritt zum Testen per REST abschließen. macOS / Linux (zweites Terminal-Fenster, Camunda läuft im ersten):

```bash
# 1. Aufgabe abholen und die "id" aus der Antwort kopieren
curl -s -X POST http://localhost:8080/engine-rest/external-task/fetchAndLock -H "Content-Type: application/json" -d '{"workerId":"test","maxTasks":1,"topics":[{"topicName":"rpa-gutschrift","lockDuration":600000}]}'
# 2. Aufgabe abschließen (ID einsetzen, innerhalb von 10 Minuten)
curl -s -X POST http://localhost:8080/engine-rest/external-task/HIER_DIE_ID/complete -H "Content-Type: application/json" -d '{"workerId":"test","variables":{"gutschriftNummer":{"value":"GS-2026-0042","type":"String"}}}'
```

Windows PowerShell:

```powershell
$base = "http://localhost:8080/engine-rest"
$body = '{"workerId":"test","maxTasks":1,"topics":[{"topicName":"rpa-gutschrift","lockDuration":60000}]}'
$task = Invoke-RestMethod -Method Post -Uri "$base/external-task/fetchAndLock" -ContentType "application/json" -Body $body
$done = '{"workerId":"test","variables":{"gutschriftNummer":{"value":"GS-TEST-001","type":"String"}}}'
Invoke-RestMethod -Method Post -Uri "$base/external-task/$($task[0].id)/complete" -ContentType "application/json" -Body $done
```

## Testergebnis 08.12.2026 (Camunda Run 7.23.0, Java 21.0.13, macOS)

| Testfall | Ergebnis |
|---|---|
| 1 Technische Störung inkl. Schleife „Problem gelöst? Nein“ | bestanden, Abschlussmeldung mit Ursache, Maßnahme, Dauer |
| 2 Rückfrage | bestanden, Antwort-E-Mail und Abschlussmeldung erstellt |
| 3 Reklamation abgelehnt | bestanden, Abschlussmeldung mit Begründung |
| 4 Reklamation berechtigt (External Task rpa-gutschrift per REST abgeschlossen) | bestanden, Abschlussmeldung mit Gutschrift-Nr. |

Erste Ausführung mit Java 25 scheiterte am Slack-Task („Could not initialize class …GraalJSScriptEngine“), mit Java 21 fehlerfrei. Prüfung der erzeugten E-Mails ohne Terminal: `http://localhost:8080/engine-rest/history/variable-instance?variableName=mailAbschlussText`

## Technische Umsetzung

| Element | Typ | Umsetzung |
|---|---|---|
| Startformular | Generated Form | 14 Felder, Typen string, enum, date, boolean, long, Pflichtfelder und Längen laut Konzeption C.3 |
| 10 User Tasks | Generated Forms | Beschreibungstext je Task; Falldaten als Nur-Lese-Felder (Anforderung 4.4), danach die Eingabefelder |
| Technikteam alarmieren | JavaScript-Task, REST | HTTP POST an Slack Incoming Webhook, Block-Kit-Nachricht, Ergebnis in `slackStatus` |
| Antwort per E-Mail senden | JavaScript-Task, E-Mail | erstellt Empfänger, Betreff und Text (`mailAntwort*`) und schreibt die E-Mail ins Log |
| Abschlussmeldung an Kunden senden | JavaScript-Task, E-Mail | Text abhängig von `meldungsart` (`mailAbschluss*`) |
| Gutschrift in Buchhaltung erfassen | External Task `rpa-gutschrift` | UiPath-Bot; Eingabe `auftragsnummer`, `kundenname`, `gutschriftBetrag`, `gutschriftBegruendung`; Rückgabe `gutschriftNummer` |
| Störung beheben | Call Activity | In: `kundenname`, `auftragsnummer`, `messename`, `standnummer`, `komponente`, `beschreibung`, `prioritaet`, `ansprechpartner`, `telefon`, Business Key. Out: `massnahme`, `dauerMinuten`, `ursache`, `diagnose` |

Die Script-Tasks sind asynchron (`asyncBefore`). Ein Fehler erscheint deshalb als Incident im Cockpit und bricht nicht das Absenden eines Formulars ab.

### Gateways und Bedingungen

| Gateway | Ausgang | Bedingung |
|---|---|---|
| Art der Meldung? | Technische Störung / Rückfrage / Reklamation | `${meldungsart == 'stoerung'}` / `'rueckfrage'` / `'reklamation'` |
| Reklamation berechtigt? | Ja / Nein | `${reklamationBerechtigt}` / `${!reklamationBerechtigt}` |
| Fernbehebung möglich? | Ja / Nein | `${fernbehebungMoeglich}` / `${!fernbehebungMoeglich}` |
| Problem gelöst? | Ja / Nein (zurück zur Ferndiagnose) | `${problemGeloest}` / `${!problemGeloest}` |

## Änderungen gegenüber der Konzeption (v1.0)

- Auftragsnummer: Länge von 8 auf 13 Zeichen korrigiert, damit sie zum Format AT-JJJJ-NNNNN aus C.3 passt.
- „Meldung prüfen“: Satz „Korrigieren Sie bei Bedarf die Art der Meldung“ entfernt (passend zu Maske 01), die Meldungsart wird nur angezeigt.
- Neue Felder: `gutschriftBegruendung` (Reklamation bewerten, für den RPA-Bot laut D.3), `ersatzteil` (Einsatz planen), `ursache` (Behebung dokumentieren, laut B.3), drei Checklisten-Haken bei „Störung vor Ort beheben“ (Maske 08).
- Service Tasks „Technikteam alarmieren“, „Antwort senden“ und „Abschlussmeldung senden“ sind jetzt JavaScript-Tasks (Anforderung 4.3).

## Bekannte Grenzen

- **Muster der Auftragsnummer:** Die Camunda-Generated-Forms prüfen nur die Länge (13 Zeichen), nicht das Muster `^AT-[0-9]{4}-[0-9]{5}$`. Das Muster prüft der Service-Desk in „Meldung prüfen“.
- **„Festgestellt am“ nicht in der Zukunft:** lässt sich im Generated Form nicht prüfen.
- **E-Mail-Versand:** Die E-Mails werden vollständig erstellt und protokolliert, aber nicht über einen Mailserver verschickt. Für echten Versand braucht Camunda Run eine Mail-Erweiterung und SMTP-Zugangsdaten. Das muss das Team einheitlich für alle vier Prozesse entscheiden.
