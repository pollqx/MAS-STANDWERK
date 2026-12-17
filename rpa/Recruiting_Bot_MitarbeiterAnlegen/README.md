# RPA-Bot „Mitarbeiter anlegen“ (STANDWERK, Team05)

Prozess **Personal rekrutieren** (`Personal_rekrutieren`), Service-Task **„Mitarbeiter im Personalsystem anlegen“** (External Task).
Hat der Bewerber den Vertrag angenommen, legt der Bot den neuen Mitarbeiter im Personalsystem von STANDWERK an.
Das Personalsystem ist eine lokale **Simulation** (Web-Anwendung).

## Voraussetzungen

* UiPath Studio (Windows, Projekt-Typ „Windows“, VB.NET), Pakete werden beim Öffnen automatisch geladen:
  `UiPath.System.Activities 24.10.3`, `UiPath.UIAutomation.Activities 24.10.0`
* Google Chrome mit UiPath-Erweiterung; in den Erweiterungs-Details muss **„Zugriff auf Datei-URLs zulassen“** aktiv sein
  (die simulierte Web-Anwendung wird als lokale Datei geöffnet).
* Camunda 7 Run läuft und der Prozess `Personal_rekrutieren` ist deployt.
* Argument `in_CamundaUrl` (Standard `http://localhost:8080/engine-rest`): Läuft Camunda auf einem anderen Rechner,
  hier dessen IP-Adresse eintragen, z. B. `http://192.168.0.23:8080/engine-rest`.
* Der Mock-Worker `scripts/mock_external_tasks.js` darf für dieses Topic **nicht** gleichzeitig laufen, sonst schließt er die Aufgabe vor dem Bot ab.

## Funktionsweise (Main.xaml)

1. **Camunda: External Task abholen (fetchAndLock)** – Invoke Code (VB.NET, HttpClient):
   `POST /external-task/fetchAndLock` mit Topic `mitarbeiterAnlegen`, `maxTasks = 1`, `lockDuration = 300000`.
   Ergebnis: `taskId`, `processInstanceId` und die benötigten Prozessvariablen im Dictionary `variablen`.
2. **Offene Aufgabe vorhanden?** – gibt es keine Aufgabe, schreibt der Bot eine Log-Meldung und endet.
3. **Personalsystem öffnen (Simulation)** – Open Browser (Chrome) mit `Ressourcen\Personalsystem_Simulation.html`.
4. Felder mit **Type Into** / **Set Text** (Selektor über die HTML-ID) ausfüllen:
   * Prozessvariable `ausgewaehlterBewerber` → Feld `name`
   * Prozessvariable `stellenbezeichnung` → Feld `stelle`
   * Prozessvariable `bereich` → Feld `bereich`
   * Prozessvariable `anstellungsart` → Feld `anstellungsart`
   * Prozessvariable `eintrittsdatum` → Feld `eintrittsdatum`
   * Prozessvariable `einsatzEnde` → Feld `befristetBis (leer bei Festanstellung)`
   * Prozessvariable `gehalt` → Feld `gehalt`
   * Prozessvariable `wochenstunden` → Feld `wochenstunden`
5. **Klick „Mitarbeiter speichern“** und **Personalnummer auslesen (Get Text)** (Element `#personalnummer`).
6. **Camunda: External Task abschließen (complete)** – `POST /external-task/{id}/complete` mit den Variablen:
   * `personalnummer` – Personalnummer aus dem Personalsystem, z. B. SW-1001
7. **Fehlerbehandlung (Try Catch)** – bei einem Fehler: Log-Meldung (Error) und `POST /external-task/{id}/failure`
   mit `retries = 0` → im Camunda Cockpit erscheint ein Incident.

## Dateien

| Datei | Zweck |
|---|---|
| `project.json` | UiPath-Projektdatei (Abhängigkeiten, Einstiegspunkt) |
| `Main.xaml` | Ablauf des Bots |
| `Ressourcen/Personalsystem_Simulation.html` | Simuliertes Personalsystem mit Eingabemaske „Neuen Mitarbeiter anlegen“. Speichert die Einträge im Browser (localStorage) und zeigt sie unten als Liste. |

## Test

1. Prozessinstanz von `Personal_rekrutieren` starten und bis zum Service-Task **„Mitarbeiter im Personalsystem anlegen“** durchlaufen lassen.
2. Im Cockpit prüfen: Instanz wartet am Task (External Task mit Topic `mitarbeiterAnlegen`).
3. In UiPath Studio **Debug** oder **Ausführen** (bzw. Bot im UiPath Assistant starten).
4. Erwartet: Chrome öffnet sich, die Felder werden gefüllt, der Mitarbeiter steht in der „Mitarbeiterliste“; im Cockpit ist die Instanz weitergelaufen und die Variable `personalnummer` gesetzt.
