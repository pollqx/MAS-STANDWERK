# Recruiting: Personal rekrutieren – Übersicht & Testanleitung

**Projekt:** STANDWERK (Gruppe 05) · **Prozess:** `04_recruiting`  
**Verantwortlich:** Candela Romina Orellana · **Stand:** 17.12.2026 · **Version Tag:** 1.1.0

Diese Anleitung beschreibt, welche Dateien zum Recruiting-Prozess gehören, wie er lokal in Camunda Run deployt wird und wie alle Formulare Schritt für Schritt getestet werden können (auch für den Test durch die Partnergruppe).

---

## 1. Dateien

| Ordner | Datei | Inhalt |
| :--- | :--- | :--- |
| `bpmn/` | `Recruiting_Hauptprozess_STANDWERK.bpmn` | Hauptprozess **„Personal rekrutieren“** (Process ID `Personal_rekrutieren`) |
| `bpmn/` | `Recruiting_Subprozess_BewerbungPruefen.bpmn` | Subprozess **„Bewerbung prüfen“** (Process ID `Bewerbung_pruefen`), aufgerufen per Call Activity (Multi-Instance je Bewerbung); nicht direkt in der Tasklist startbar |
| `forms/` | `recruiting_start.form` | Startformular „Personalanforderung stellen“ |
| `forms/` | `recruiting_ut01_…` bis `recruiting_ut05_…` | User-Task-Formulare Hauptprozess |
| `forms/` | `recruiting_ut06_…` bis `recruiting_ut09_…` | User-Task-Formulare Subprozess |
| `scripts/` | `mock_external_tasks.js` | Mock-Worker für die External Service Tasks (RPA-/E-Mail-Bots) |
| `scripts/` | `testhelfer_bewerbungen.js` | Ersetzt im Test den Personio-REST-Aufruf und startet den Subprozess mit einer Test-Bewerbung |

**Formulare und User Tasks**

| Nr. | User Task (ID) | Formular | Gruppe |
| :--- | :--- | :--- | :--- |
| Start | `StartEvent_Personalanforderung` | `recruiting_start.form` | Abteilungsleitung |
| ut01 | `Task_AnforderungPruefen` | `recruiting_ut01_anforderung_pruefen.form` | `personalabteilung` |
| ut02 | `Task_StellenanzeigeErstellen` | `recruiting_ut02_stellenanzeige_erstellen.form` | `personalabteilung` |
| ut03 | `Task_Entscheidung` | `recruiting_ut03_einstellung_entscheiden.form` | `fachabteilung`, `personalabteilung` |
| ut04 | `Task_VertragErstellen` | `recruiting_ut04_arbeitsvertrag_erstellen.form` | `personalabteilung` |
| ut05 | `Task_RueckmeldungErfassen` | `recruiting_ut05_rueckmeldung_erfassen.form` | `personalabteilung` |
| ut06 | `Task_BewerbungSichten` (Subprozess) | `recruiting_ut06_bewerbung_sichten.form` | `personalabteilung` |
| ut07 | `Task_Einladen` (Subprozess) | `recruiting_ut07_bewerber_einladen.form` | `fachabteilung` |
| ut08 | `Task_Gespraech` (Subprozess) | `recruiting_ut08_vorstellungsgespraech_fuehren.form` | `fachabteilung` |
| ut09 | `Task_Bewertung` (Subprozess) | `recruiting_ut09_bewertung_dokumentieren.form` | `fachabteilung` |

* Alle Formulare sind Camunda Forms (`.form`), eingebunden per `camunda:formRef` mit **Binding `latest`**. Form-ID = Dateiname.
* Jedes Formular hat oben einen kurzen Erklärungstext (**Anforderung 4.4**), jeder User Task und das Startereignis eine `Documentation` (Reiter **Description** in der Tasklist, **Anforderung 4.1**).
* Daten aus vorherigen Schritten werden oben im Formular **schreibgeschützt** angezeigt.

---

## 2. Lokales Setup & Deployment

Voraussetzungen: Camunda 7 Run **7.23** (mit Java 17), Node.js 18+ für die Skripte. Allgemeines Setup siehe [`docs/setup-camunda-run.md`](../../docs/setup-camunda-run.md).

1. Die **2 `.bpmn`- und 10 `.form`-Dateien** in einen Ordner `configuration/resources/Recruiting/` von Camunda Run kopieren.  
   *(Da `Binding: latest` verwendet wird, ist auch ein Deployment über den Camunda Modeler möglich – dann aber alle Formulare mit deployen.)*
2. Camunda Run neu starten (`./shutdown.sh`, dann `./start.sh`) → Auto-Deployment.
3. In Cockpit prüfen: Unter *Processes* erscheinen **„Personal rekrutieren“** und **„Bewerbung prüfen“**.
4. Tasklist (`http://localhost:8080/camunda/app/tasklist`, Login `demo` / `demo`): Filter **All tasks** verwenden (oder `demo` in die Gruppen `personalabteilung` und `fachabteilung` aufnehmen). Jeden Task vor dem Ausfüllen über **Claim** übernehmen.
5. In einem zweiten Terminal den Mock-Worker starten (bleibt offen):
   ```bash
   node workflows/04_recruiting/scripts/mock_external_tasks.js
   ```

---

## 3. Schritt-für-Schritt-Test (kompletter Ablauf)

### Phase 1: Personalanforderung (Start, ut01, ut02)

1. **Startformular:** *Start process* → **„Personal rekrutieren“**.
   * *Negativtest (optional):* E-Mail `test`, Abteilungsleitung `Max1` oder Qualifikationen mit weniger als 20 Zeichen → Absenden wird blockiert. „Einsatz ab“ in der Vergangenheit ist nicht wählbar.
   * *Testdaten:* Stelle `Medientechniker (m/w/d)` · Bereich `Medientechnik` · Einsatz ab `01.02.2027` · Anstellungsart `befristet` → Feld **Einsatz bis** erscheint: `31.03.2027` · Qualifikationen `LED-Wände, Mediensteuerung, Führerschein B` · Begründung `Zusätzlicher Bedarf für drei Messeprojekte im Frühjahr 2027` · Abteilungsleitung `Max Mustermann` · E-Mail `max.mustermann@standwerk.de` → **Start**.
2. **ut01 – Anforderung prüfen:**
   * *Prüfen:* Alle Daten aus dem Startformular sind schreibgeschützt sichtbar; Reiter *Description* zeigt die Aufgabenbeschreibung.
   * Haken **„Personalanforderung genehmigt“** setzen → das Feld *Prüfnotiz* verschwindet (nur bei Ablehnung Pflicht).
   * Kostenstelle `KST-420-MEDIENTECHNIK-2027` → **Complete**.
   * *(Alternativer Pfad: Haken nicht setzen + Prüfnotiz → Mock sendet Ablehnung → Ende „Anforderung abgelehnt“.)*
3. **ut02 – Stellenanzeige erstellen:**
   * Titel `Medientechniker (m/w/d) für die Messesaison 2027` · Anzeigentext `STANDWERK plant und baut Messestände mit vernetzter Medientechnik. Für die Messesaison 2027 suchen wir Verstärkung.` · Arbeitsort `Berlin` · Bewerbungsfrist: **heutiges Datum** → **Complete**.
   * Der Mock-Worker schließt „Stellenanzeige veröffentlichen“ ab. Der Timer **„Bewerbungsfrist abgelaufen“** löst sofort aus, weil die Frist heute ist (bei einem zukünftigen Datum wartet die Instanz bis zu diesem Tag).
   * Danach ruft der REST-Task **„Bewerbungen aus Personio abrufen“** die Bewerbungen ab. Ohne Personio-Zugang (Normalfall im Test) liefert er **2 Demo-Bewerbungen**: Jonas Weber und Lea Schmidt (siehe Abschnitt 4).

### Phase 2: Subprozess „Bewerbung prüfen“ (ut06–ut09)

4. Die Call Activity startet den Subprozess **einmal pro Bewerbung** (Multi-Instance, nacheinander). Zuerst erscheint **Jonas Weber** in der Tasklist (Datenübergabe per `camunda:in`; Tasklist ggf. neu laden).
5. **ut06 – Bewerbung sichten:** Bewerbung, Name, Stelle, Bereich, Lebenslauf-Link, E-Mail und Qualifikationen sind schreibgeschützt sichtbar. Haken **„Bewerber geeignet“** setzen, Kommentar `Fünf Jahre Erfahrung als Veranstaltungstechniker.` → **Complete**.  
   *(Ohne Haken: Mock sendet Absage, Subprozess endet „Bewerbung abgelehnt“.)*
6. **ut07 – Bewerber einladen:** Gesprächstermin (zukünftiges Datum) · Uhrzeit `10:00` (Format HH:MM wird geprüft) · Gesprächsform `vor Ort` · Gesprächspartner `Tom Becker` → **Complete**.
7. **ut08 – Vorstellungsgespräch führen:** Termin, Uhrzeit und Gesprächsform aus ut07 sind sichtbar. Haken **„Gespräch hat stattgefunden“**, Notizen `Sicher im Umgang mit Mediensteuerung, reisebereit.` → **Complete**.
8. **ut09 – Bewertung dokumentieren:** Gesprächsnotizen aus ut08 sichtbar; „Bewerber geeignet“ ist aus ut06 vorbelegt. Bewertung `4` · Begründung `Fachlich stark, passt gut ins Technikteam.` → **Complete**.  
   → `geeignet` und `bewertung` werden per `camunda:out` an den Hauptprozess zurückgegeben.
8b. Danach erscheint **Lea Schmidt**: In **ut06** Haken „Bewerber geeignet“ **nicht** setzen, Kommentar `Qualifikation passt nicht.` → **Complete** → Mock sendet Absage, Subprozess endet.

### Phase 3: Entscheidung & Vertrag (ut03–ut05)

9. **ut03 – Über Einstellung entscheiden:** Die Bewertung `4` aus dem Subprozess ist schreibgeschützt sichtbar. Haken **„Geeigneten Bewerber ausgewählt“** → Feld *Ausgewählter Bewerber* erscheint: `Jonas Weber` · Begründung `Beste fachliche Bewertung, ab Februar verfügbar.` → **Complete**.  
   *(Ohne Haken: Mock meldet Nichtbesetzung → Ende „Stelle nicht besetzt“.)*
10. **ut04 – Arbeitsvertrag erstellen:** Eintrittsdatum `01.02.2027` · Bruttogehalt `3600` · Wochenstunden `40` · Antwort bis: **zukünftiges Datum** (startet den Timer „Antwortfrist abgelaufen“) → **Complete**.  
    *(Timer-Test: Antwort bis = **heutiges Datum** → der Timer löst sofort aus, „Rückmeldung erfassen“ wird abgebrochen und „Über Einstellung entscheiden“ erscheint erneut. Getestet am 17.12.2026.)*
11. **ut05 – Rückmeldung erfassen:** Bewerber, Eintrittsdatum und Antwortfrist sind sichtbar. Haken **„Vertrag angenommen“**, Rückmeldung am: heutiges Datum → **Complete**.  
    *(Ohne Haken: zurück zu ut03 – nächster Bewerber.)*
12. **Testende ohne Bot:** Die Instanz wartet an **„Mitarbeiter im Personalsystem anlegen“**. Dieser Task wird bewusst nicht gemockt, weil ihn der UiPath-Bot `Recruiting_Bot_MitarbeiterAnlegen` übernimmt (siehe Abschnitt 5). Mit Bot läuft der Prozess weiter über Slack (Demo-Modus) und „Besetzung bestätigen“ (Mock) bis zum Ende **„Stelle besetzt“**.

---

## 4. Bekannte Einschränkungen (Stand 14.12.2026)

* **REST-Tasks:** „Bewerbungen aus Personio abrufen“ und „Team per Slack informieren“ sind JavaScript-Script-Tasks mit `java.net.http.HttpClient` (wie im Service-Prozess; der `http-connector` ist in Camunda Run nicht enthalten). Zugangsdaten stehen **nicht** im Repository, sondern in Umgebungsvariablen des Rechners, auf dem Camunda Run läuft: `STANDWERK_PERSONIO_TOKEN` und `STANDWERK_SLACK_WEBHOOK`. Ohne diese Variablen liefert Personio 2 Demo-Bewerbungen (Variable `bewerbungenQuelle`), und Slack schreibt nur eine Warnung ins Log (Variable `slackStatus`). Der Prozess läuft in beiden Fällen weiter.
* **Testhelfer:** `scripts/testhelfer_bewerbungen.js` wird seit 17.12. nicht mehr benötigt (der Personio-Task liefert Demo-Daten).
* **RPA-Bots:** „Stellenanzeige veröffentlichen“, „Mitarbeiter anlegen“ usw. werden im Test vom Mock-Worker ersetzt.
* **Tasklist-Meldung:** Nach manchen *Complete* erscheint unten rechts „An error happened while submitting the task form“, obwohl der Task korrekt abgeschlossen wird (in Cockpit prüfbar). Liste ggf. neu laden.
* **„Einsatz bis“ vor „Einsatz ab“:** Das Startformular zeigt einen Hinweis, blockiert das Absenden aber nicht (Camunda Forms erlaubt keine feldübergreifende Validierung).
* **Datumsfelder** werden als ISO-String `YYYY-MM-DD` gespeichert; die Timer lesen dieses Format direkt.

---

## 5. RPA-Bots (UiPath)

| Bot | Ordner | Topic (External Task) | Aufgabe |
| :--- | :--- | :--- | :--- |
| Stellenanzeige veröffentlichen | `rpa/Recruiting_Bot_Stellenanzeige/` | `stellenanzeigeVeroeffentlichen` | Füllt das Formular der lokalen Jobportal-Simulation (`Ressourcen/JobPortal_LinkedIn_Simulation.html`) aus und gibt `stellenanzeigeId` und `stellenanzeigeVeroeffentlichtAm` zurück |
| Mitarbeiter anlegen | `rpa/Recruiting_Bot_MitarbeiterAnlegen/` | `mitarbeiterAnlegen` | Legt den neuen Mitarbeiter in der lokalen Personalsystem-Simulation (`Ressourcen/Personalsystem_Simulation.html`) an und gibt die `personalnummer` zurück |

* Voraussetzungen: Windows mit UiPath Studio, Google Chrome mit UiPath-Erweiterung (Option **„Zugriff auf Datei-URLs zulassen“** aktivieren), Camunda Run unter `http://localhost:8080/engine-rest` (Argument `in_CamundaUrl`, bei anderem Rechner anpassen).
* Pfade sind relativ zum Projektordner, es gibt keine festen Benutzerpfade.
* Ablauf: `fetchAndLock` (1 Task) → kein Task: Log-Meldung und Ende → Browser-Formular ausfüllen → Ergebnis lesen → `complete`. Bei einem Fehler meldet der Bot `failure` mit 0 Retries → Incident im Cockpit.
* **Wichtig beim Test von „Stellenanzeige veröffentlichen“:** Den Mock-Worker vorher beenden (Strg+C), sonst übernimmt der Mock diesen Task.
* Details: `README.md` im jeweiligen Bot-Ordner.
* **Status 17.12.2026:** Topics und Rückgabevariablen mit dem BPMN abgeglichen; der Bot-Code wurde gegen eine REST-Simulation geprüft. Ein Lauf in UiPath Studio auf Windows steht noch aus.

