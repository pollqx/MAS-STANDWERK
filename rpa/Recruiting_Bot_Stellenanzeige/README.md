# RPA-Bot „Stellenanzeige veröffentlichen“ (STANDWERK, Team05)

Prozess **Personal rekrutieren** (`Personal_rekrutieren`), Service-Task **„Stellenanzeige veröffentlichen“** (External Task).
Der Bot überträgt die in „Stellenanzeige erstellen“ freigegebene Anzeige in das Jobportal und veröffentlicht sie.
Da für das Projekt kein echtes LinkedIn-Unternehmenskonto genutzt wird, veröffentlicht der Bot in einer lokalen **LinkedIn-Simulation**.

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
   `POST /external-task/fetchAndLock` mit Topic `stellenanzeigeVeroeffentlichen`, `maxTasks = 1`, `lockDuration = 300000`.
   Ergebnis: `taskId`, `processInstanceId` und die benötigten Prozessvariablen im Dictionary `variablen`.
2. **Offene Aufgabe vorhanden?** – gibt es keine Aufgabe, schreibt der Bot eine Log-Meldung und endet.
3. **Jobportal öffnen (LinkedIn-Simulation)** – Open Browser (Chrome) mit `Ressourcen\JobPortal_LinkedIn_Simulation.html`.
4. Felder mit **Type Into** / **Set Text** (Selektor über die HTML-ID) ausfüllen:
   * Prozessvariable `anzeigeTitel` → Feld `anzeigeTitel`
   * Prozessvariable `stellenbezeichnung` → Feld `stelle`
   * Prozessvariable `bereich` → Feld `bereich`
   * Prozessvariable `anstellungsart` → Feld `anstellungsart`
   * Prozessvariable `arbeitsort` → Feld `arbeitsort`
   * Prozessvariable `einsatzBeginn` → Feld `einsatzBeginn`
   * Prozessvariable `bewerbungsfrist` → Feld `bewerbungsfrist`
   * Prozessvariable `anzeigeText` → Feld `anzeigeText (Set Text)`
   * Prozessvariable `qualifikationen` → Feld `qualifikationen (Set Text)`
5. **Klick „Anzeige veröffentlichen“** und **Anzeige-ID auslesen (Get Text)** (Element `#anzeigeId`).
6. **Camunda: External Task abschließen (complete)** – `POST /external-task/{id}/complete` mit den Variablen:
   * `stellenanzeigeId` – Anzeige-ID aus dem Jobportal, z. B. JOB-20261215-4821
   * `stellenanzeigeVeroeffentlichtAm` – Zeitpunkt der Veröffentlichung (yyyy-MM-dd HH:mm)
7. **Fehlerbehandlung (Try Catch)** – bei einem Fehler: Log-Meldung (Error) und `POST /external-task/{id}/failure`
   mit `retries = 0` → im Camunda Cockpit erscheint ein Incident.

## Dateien

| Datei | Zweck |
|---|---|
| `project.json` | UiPath-Projektdatei (Abhängigkeiten, Einstiegspunkt) |
| `Main.xaml` | Ablauf des Bots |
| `Ressourcen/JobPortal_LinkedIn_Simulation.html` | Simuliertes Jobportal (LinkedIn) mit Eingabemaske für Stellenanzeigen. Speichert die Einträge im Browser (localStorage) und zeigt sie unten als Liste. |

## Test

1. Prozessinstanz von `Personal_rekrutieren` starten und bis zum Service-Task **„Stellenanzeige veröffentlichen“** durchlaufen lassen.
2. Im Cockpit prüfen: Instanz wartet am Task (External Task mit Topic `stellenanzeigeVeroeffentlichen`).
3. In UiPath Studio **Debug** oder **Ausführen** (bzw. Bot im UiPath Assistant starten).
4. Erwartet: Chrome öffnet sich, die Felder werden gefüllt, die Anzeige steht in der Liste „Veröffentlichte Anzeigen“; im Cockpit ist die Instanz weitergelaufen und die Variablen `stellenanzeigeId`, `stellenanzeigeVeroeffentlichtAm` gesetzt.
