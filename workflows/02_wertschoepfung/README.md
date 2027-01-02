# Wertschöpfung: Messestand umsetzen – Änderungsübersicht & QS-Testleitfaden

**Projekt:** STANDWERK (Gruppe 05) · **Prozess:** `02_wertschoepfung`  
**Verantwortlich:** David Marcel Mayer · **QS-Prüfung:** Candela Romina Orellana · **Stand:** 02.01.2027 (`versionTag="1.1.0"`)

Dieses Dokument fasst die aktuellen Anpassungen im Prozess `02_wertschoepfung` (Peer-Review-Fixes **AP-107** / Team 12, Review-Vorgaben zu **Anforderung 4.1 / 4.4** sowie **AP-75: Subprozess, Variablenmapping und E-Mail-Tasks**) zusammen und beschreibt den Ablauf für den QS-Test in Camunda Run.

---

## 0. Update 02.01.2027 – Einarbeitung Peer-Review-Feedback Team 12 (`AP-107`)

Alle fünf `02_wertschoepfung` bzw. **RPA-Bot 1** betreffenden Punkte aus `Bewertungsbogen_3C_Gruppe05.pdf` wurden auf dem Branch `feature/AP-107-wertschoepfung-peerreview-fixes` behoben (`camunda:versionTag="1.1.0"` in beiden BPMNs):

| Nr. | Befund Team 12 | Geänderte Datei(en) | Umsetzung |
| :---: | :--- | :--- | :--- |
| **1** | **Wareneingang „nicht ok“ ohne Folge** | `bpmn/Wertschoepfung_Hauptprozess_STANDWERK.bpmn`, `forms/wertschoepfung_ut06_wareneingang.form`, `forms/wertschoepfung_ut05_beschaffen.form` | Neue Gateways `Gateway_BeschaffungMerge` und `Gateway_WareneingangSplit` (*„Wareneingang ok?“*): `${wareneingangOk == true}` → `Gateway_LagerMerge`; Default/`false` → Rücklauf (**`Nein (Nachlieferung)`**) zu `Task_KomponentenBeschaffen`. In `ut06`: `defaultValue: false` (bewusst **nicht** `required`) + neues Feld `wareneingangBeanstandung`; in `ut05`: schreibgeschützte Anzeige `wareneingangBeanstandung` + `disallowPassedDates: true` auf `lieferdatumGeplant`. |
| **2** | **Subprozess ohne Lanes** | `bpmn/Wertschoepfung_Subprozess_MedientechnikVorbereiten.bpmn` | `<bpmn:collaboration>`-Pool *„STANDWERK – Medientechnik vorkonfigurieren und testen“* und 2 Lanes ergänzt: **`Technikteam`** (`StartEvent_SubStart` bis `Task_FehlerBeheben`) sowie **`System / Automatisierung`** (`Task_GitHubStandakte`, `EndEvent_SubEnde`). `camunda:isStartableInTasklist="false"` bleibt unverändert aktiv. |
| **3** | **Lücken im Startformular (Datum, E-Mail, Telefon)** | `forms/wertschoepfung_start.form`, `bpmn/Wertschoepfung_Hauptprozess_STANDWERK.bpmn` | • **`telefon`:** `minLength: 7`, `maxLength: 20`, Pattern `^\+?[0-9][0-9 ]{5,18}[0-9]$` (weist z. B. `"1"` ab).<br>• **`email`:** `validationType: "email"` ersetzt durch strenges Pattern `^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$` (weist z. B. `"c.o@hg"` ohne TLD ab).<br>• **Datum (`aufbaubeginn`, `messebeginn`):** `disallowPassedDates: true` sperrt Vergangenheitsdaten in `form-js`; bedingter Text-Hinweis `Field_Start_DateOrderWarning` erscheint bei `aufbaubeginn > messebeginn`. Zusätzlich prüft ein synchroner JavaScript-Start-Listener an `StartEvent_AuftragBestaetigt` serverseitig beide Regeln und bricht fehlerhafte Starts mit `ProcessEngineException` ohne Instanzanlage/Incident ab. |
| **4** | **Pflicht-Haken in Erledigungs-User-Tasks fehlen** | `forms/wertschoepfung_ut09_aufbau.form`, `forms/wertschoepfung_ut13_kommissionieren.form`, `forms/wertschoepfung_ut14_medien_aufspielen.form` | `inbetriebnahmeAbgeschlossen` (`ut09`), `testaufbauBereit` (`ut13`) und `medienAufgespielt` (`ut14`) auf `defaultValue: false` und `validate.required: true` umgestellt (inkl. Hinweis). Entscheidungs-Checkboxen (`ut02`, `ut04`, `ut06`, `ut10`, `ut16`) bleiben bewusst **optional**, damit alle 4 Korrekturschleifen auslösbar bleiben. |
| **5** | **Bot 1 überspringt Login bei Kaltstart (`Timeout="8"`)** | `rpa/wertschoepfung_bot1_prozessstart/Main.xaml` | `NCheckState_1` (Login-Prüfung): `Timeout` von `8` auf `30` s erhöht; `NClick_LoginSubmit`: `DelayAfter` von `0.5` auf `1.0` s; `NClick_StartProcessNav`: `Timeout` von `20` auf `30` s (Details in [`rpa/wertschoepfung_bot1_prozessstart/README.md`](../../rpa/wertschoepfung_bot1_prozessstart/README.md)). |

---

## 1. Übersicht früherer Änderungen (Update 14.12.2026)

### A. Subprozess von Generic Forms auf Camunda Forms (`.form`) umgestellt
Im Subprozess `Wertschoepfung_Subprozess_MedientechnikVorbereiten.bpmn` wurden alle **5 eingebetteten Generic Forms (`<camunda:formData>`) entfernt** und durch **5 eigene Camunda-Form-Dateien (`.form`)** ersetzt (`camunda:formRef` mit `Binding: deployment`):

| Subprozess-Task | Neue `.form`-Datei | Was ist neu im Formular? |
| :--- | :--- | :--- |
| `Task_HardwareKommissionieren` | `forms/wertschoepfung_ut13_kommissionieren.form` | Formular-Beschreibung oben (4.4), schreibgeschützte Auftrags-, Stücklisten-, Lagerplatz- & Komponentendaten, Pflichtfeld `seriennummernListe` |
| `Task_MedienAufspielen` | `forms/wertschoepfung_ut14_medien_aufspielen.form` | Formular-Beschreibung oben (4.4), schreibgeschützte Komponenten-, Seriennummern- & Medienkonzeptdaten, Pflichtfeld `softwareVersion` |
| `Task_KomponentenVernetzen` | `forms/wertschoepfung_ut15_vernetzen.form` | Formular-Beschreibung oben (4.4), schreibgeschützte Stand-, Komponenten-, Software- & Konzeptdaten, Pflichtfeld `netzwerkProfil` |
| `Task_Funktionstest` | `forms/wertschoepfung_ut16_funktionstest.form` | Formular-Beschreibung oben (4.4), schreibgeschützte Konfigurationsdaten + letzte Korrekturmaßnahme (für Schleife), ISO-Datumsfeld `versandbereitAm` |
| `Task_FehlerBeheben` | `forms/wertschoepfung_ut17_fehler_beheben.form` | Formular-Beschreibung oben (4.4), schreibgeschütztes Fehlerprotokoll aus `ut16`, Pflichtfeld `korrekturMassnahme` |

* Die `<bpmn:documentation>`-Einträge aller **17 User Tasks** (12 im Hauptprozess + 5 im Subprozess) sind vollständig erhalten (sichtbar in der Tasklist unter **Description**, Anforderung 4.1).

### B. Variablenübergabe an der Call Activity & Subprozess-Startbarkeit (AP-75)
* **Nicht direkt in der Tasklist startbar:** Im Subprozess `Process_MedientechnikVorbereiten` ist `camunda:isStartableInTasklist="false"` gesetzt, damit unter *Start process* nur der Hauptprozess auftaucht (wichtig, weil dem Subprozess sonst die Pflichtvariablen fehlen und der RPA-Bot beim Starten keine Auswahlverwechslung hat).
* **Vollständiges Datenmapping an `CallActivity_MedientechnikVorbereiten`:**
  * **Eingabe (`<camunda:in>`):** `businessKey` sowie `auftragsnummer`, `kundenname`, `messename`, `standnummer`, `stuecklisteReferenz` (aus `ut01`), `detailkonzeptNotizen` (aus `ut01`), `lagerplatzProjekt` (aus `ut07`), `hauptkomponente`, `digitalSignage`, `lichtsteuerung`, `audioSystem`, `leadTerminal`, `sonderanforderungen`.
  * **Ausgabe (`<camunda:out>`):** `pruefprotokollId`, `seriennummernListe` (aus `ut13`), `softwareVersion` (aus `ut14`), `netzwerkProfil` (aus `ut15`), `versandbereitAm` (aus `ut16`) und `funktionstestBestanden` (aus `ut16`).
* **Datumsformat vereinheitlicht:** `versandbereitAm` wird in `ut16` als Camunda-Form-`datetime` (`subtype: "date"`, ISO-String `YYYY-MM-DD`) gespeichert und passt direkt zur schreibgeschützten Anzeige in `ut08_transport.form`.

### C. E-Mail-Tasks auf BPMN Send Tasks mit JavaScript umgestellt (AP-75)
Die beiden E-Mail-Schritte im Hauptprozess wurden von leeren External-Task-Platzhaltern auf echte **`<bpmn:sendTask>`-Elemente** (Briefumschlag-Symbol passend zu den Message Flows an den Kunden-Pool, `asyncBefore="true"`) mit eingebettetem JavaScript umgestellt – analog zum Service-Prozess:
1. **`Task_KundeAufbaufensterInfo` (*Kunden über Versandbereitschaft und Aufbaufenster informieren*):** Liest nach Rückkehr aus dem Subprozess u. a. `email`, `ansprechpartner`, `auftragsnummer`, `messename`, `standnummer`, `pruefprotokollId`, `versandbereitAm` und `aufbaubeginn`, baut die vollständige Kundenmail zusammen, speichert sie in den Prozessvariablen **`mailAufbaufensterEmpfaenger`**, **`mailAufbaufensterBetreff`** und **`mailAufbaufensterText`** und gibt sie im Camunda-Server-Log aus.
2. **`Task_ProtokollSenden` (*Leistungsprotokoll an Kunden senden und Team informieren*):** Erstellt nach `ut12` und Bestandserfassung das Übergabeprotokoll für den Kunden (`email`) inkl. Kopie ans Projektteam (`projektteam@standwerk.de`) mit `uebergabeDatum`, `pruefprotokollId`, `seriennummernListe`, `softwareVersion`, `netzwerkProfil`, `montageteamLeitung` und `protokollBemerkung`. Gespeichert unter **`mailUebergabeEmpfaenger`**, **`mailUebergabeTeamKopie`**, **`mailUebergabeBetreff`** und **`mailUebergabeText`** sowie im Server-Log.

*(Vorteil: Für die E-Mail-Tasks muss kein Mock-Skript mehr laufen; `scripts/mock_external_tasks.js` deckt im manuellen Test nur noch `github-standakte` und `rpa-standdaten` ab.)*

### D. Startformular-Hinweistext präzisiert
In `forms/wertschoepfung_start.form` benennt der Kopftext oben kurz und verständlich den **Zweck des Formulars** sowie die **erforderlichen Angaben**.

---

## 2. Vorbereitung & Deployment für den Test (wichtig!)

1. **Benutzergruppen in Camunda Admin prüfen:**
   Der Benutzer `demo` sollte Mitglied der Gruppen **`technische_planung`** und **`technik`** sein (alternativ in der Tasklist den Filter *All tasks* verwenden).
2. **Mock-Worker für GitHub-REST & RPA-Bot 2 starten** *(damit der Prozess im manuellen Test nicht an `github-standakte` und `rpa-standdaten` wartet; die beiden E-Mail-Tasks laufen direkt in Camunda Run)*:
   ```bash
   node workflows/02_wertschoepfung/scripts/mock_external_tasks.js
   ```
   *(Benötigt Node.js 18+; Camunda Run läuft parallel auf `http://localhost:8080`.)*
3. **Gemeinsames Deployment aller 20 Dateien (`Binding: deployment`!):**
   Da Haupt- und Subprozess `formRefBinding="deployment"` verwenden, müssen **alle zusammengehörigen Dateien in einem einzigen Deployment** hochgeladen werden:
   * Im Camunda Modeler `bpmn/Wertschoepfung_Hauptprozess_STANDWERK.bpmn` öffnen → **Deploy (Rakete)** klicken.
   * Unter **Include additional files** auswählen:
     * `bpmn/Wertschoepfung_Subprozess_MedientechnikVorbereiten.bpmn`
     * `forms/wertschoepfung_start.form`
     * **Alle 17 User-Task-Formulare:** `forms/wertschoepfung_ut01_...` bis **`forms/wertschoepfung_ut17_...`** *(insbesondere `ut13`–`ut17` nicht vergessen!)*.
   * *(Alternativ: Alle 2 `.bpmn`- und 18 `.form`-Dateien in `configuration/resources/` von Camunda Run kopieren und Camunda Run neu starten.)*

---

## 3. Prüfschwerpunkte für Candela (Worauf besonders zu achten ist)

* [ ] **Startformular (`wertschoepfung_start.form`):** Oben steht der präzisierte Hinweistext (Zweck + benötigte Angaben). Formatprüfungen greifen bei **Auftragsnummer** (`^AT-[0-9]{4}-[0-9]{5}$`), **Telefon** (`^[0-9 +]+$`) und **E-Mail**.
* [ ] **Alle 5 neuen Subprozess-Formulare (`ut13` bis `ut17`):**
  * Oben im Formular ist jeweils ein kurzer, verständlicher Erklärungstext sichtbar (**Anforderung 4.4**).
  * Im Reiter **Description** der Tasklist ist jeweils die Aufgabenbeschreibung sichtbar (**Anforderung 4.1**).
  * Alle übergebenen Auftrags-, Stücklisten-, Lager- und Technikdaten werden oben **schreibgeschützt** angezeigt (insbesondere beim Übergang `ut07 → ut13`).
* [ ] **Rückgabe Subprozess → Hauptprozess (`ut16 → ut08` / `ut12`) & E-Mail-Tasks (AP-75):**
  * Unter *Start process* erscheint nur noch **„Messestand umsetzen“** (der Subprozess ist dort ausgeblendet).
  * `versandbereitAm`, `pruefprotokollId` und `seriennummernListe` erscheinen nach Abschluss des Subprozesses sauber lesbar in `ut08`–`ut12`.
  * Beide E-Mail-Tasks laufen automatisch durch und legen Empfänger, Betreff und Text sichtbar im Cockpit unter *Variables* (`mailAufbaufenster*` und `mailUebergabe*`) sowie im Camunda-Terminal-Log ab.

---

## 4. Schritt-für-Schritt-Testanleitung (Kompletter Ablauf von Start bis Ende)

> **Vorab:** Camunda Run (`http://localhost:8080/camunda`, Login `demo` / `demo`) **und** in einem zweiten Terminal `node workflows/02_wertschoepfung/scripts/mock_external_tasks.js` laufen lassen. In der Tasklist links den Filter **All tasks** wählen und jeden Task vor dem Ausfüllen über **Claim** übernehmen.

### Phase 1: Prozessstart & Planung (Hauptprozess `start`, `ut01`–`ut07`)

1. **Prozess starten (`wertschoepfung_start`):** Oben rechts auf **Start process** → **„Messestand umsetzen“** wählen:
   * *Negativtests (`AP-107`):*
     * Auftragsnummer `123`, Telefon **`1`** (zu kurz!) oder `abc`, E-Mail **`c.o@hg`** (fehlende TLD!) oder `test` eingeben → *Start* bleibt blockiert.
     * Vergangenes Datum z. B. `01.01.2020` eingeben → wird durch `disallowPassedDates` geleert, *Start* bleibt blockiert.
     * `aufbaubeginn` = `10.09.2027`, `messebeginn` = `04.09.2027` → Warnhinweis `Field_Start_DateOrderWarning` erscheint; Klick auf *Start* wird serverseitig vom StartEvent-Listener abgewiesen (`ProcessEngineException`, 0 Instanzen angelegt).
   * *Gültige Testdaten eingeben:*
     * **Auftragsnummer:** `AT-2026-00123` | **Kunde:** `Nordic Tech GmbH` | **Messe:** `IFA Berlin 2027`
     * **Veranstaltungsort:** `Messedamm 22, 14055 Berlin` | **Hallen-/Standnummer:** `Halle 4.2, Stand B14` | **Standfläche:** `48`
     * **Bestätigter Aufbaubeginn:** `01.09.2027` | **Messebeginn:** `04.09.2027` | **Projektleitung:** `David Mayer`
     * **Schwerpunkt Medientechnik:** `Komplettpaket` | Haken setzen bei **Digital Signage** und **Vernetzte Lichtsteuerung**
     * **Sonderanforderungen:** `4x2m LED-Wall bündig in Rückwand integriert`
     * **Ansprechpartner:** `Lena Lindqvist` | **Telefon:** `+49 170 1234567` | **E-Mail:** `l.lindqvist@nordictech.com`
   * Auf **Start** klicken.
2. **`ut01` – Ausführungs- und Detailplanung erstellen** *(Gruppe `technische_planung`)*:
   * **Stücklisten-Referenz / Plan-ID:** `SL-2026-00123`
   * **Hinweise zum Medien- und Stromkonzept:** `32A-Drehstromanschluss, eigenes Stand-VLAN` → **Complete**.
3. **`ut02` – Medieninhalte prüfen und Kundenfreigabe einholen** *(mit Schleifentest zu `ut03`)*:
   * *1. Durchlauf (Änderungswunsch):* Haken **„Kundenfreigabe erteilt“ NICHT setzen**, unter *Änderungswünsche* `Startvideo in 4K nachfordern` eintragen → **Complete**.
   * **`ut03` – Ausführungs- und Medienkonzept anpassen:** Änderungswunsch ist schreibgeschützt sichtbar; unter *Durchgeführte Anpassungen* `4K-Video erhalten und im Medienplan ergänzt` eintragen → **Complete**.
   * *2. Durchlauf `ut02`:* Anpassung aus `ut03` ist schreibgeschützt sichtbar; beide Haken (**Medieninhalte vollständig** & **Kundenfreigabe erteilt**) setzen → **Complete**.
4. **`ut04` – Lagerbestand prüfen** *(Gruppe `technik`, optional mit Beschaffungs- & Nachlieferungsschleife `ut05`/`ut06`)*:
   * *Variante A (Direktpfad):* Haken **„Alle Komponenten auf Lager“** gesetzt lassen → **Complete** *(springt direkt zu Schritt 5)*.
   * *Variante B (Beschaffung + Wareneingang-Schleife `AP-107` testen):* Haken entfernen, `2x LED-Cabinet 500x500` eintragen → **Complete** → in **`ut05` (Komponenten beschaffen)** Lieferant `AV-Rent Berlin` und Lieferdatum `20.08.2027` eintragen → **Complete** → in **`ut06` (Wareneingang prüfen)** Haken **NICHT** setzen (`defaultValue: false`), unter *Festgestellte Mängel / Fehlmenge* `1x LED-Cabinet fehlt, Transportschaden` eintragen → **Complete** → Prozess läuft zurück zu **`ut05`** (Beanstandung ist schreibgeschützt sichtbar!) → Nachlieferung mit Lieferdatum `24.08.2027` eintragen → **Complete** → in **`ut06`** Haken setzen → **Complete**.
5. **`ut07` – Material für Projekt reservieren** *(Gruppe `technik`)*:
   * **Bereitstellungs- / Lagerplatz:** `Lagerzone B, Stellplatz 12` → **Complete**.

---

### Phase 2: Vorinstallation im Subprozess (`ut13`–`ut17` – Hauptschwerpunkt!)

Der Hauptprozess startet jetzt automatisch über die Call Activity den Subprozess **„Medientechnik vorkonfigurieren und testen“** (Lanes `Technikteam` & `System / Automatisierung`):

6. **`ut13` – Hardware kommissionieren und Testaufbau errichten** *(neues `.form`, Pflicht-Haken `AP-107`)*:
   * *Prüfen:* Oben stehen Hinweistext (4.4), Reiter *Description* (4.1) sowie schreibgeschützt `AT-2026-00123`, `SL-2026-00123` und `Lagerzone B, Stellplatz 12`.
   * *Negativtest:* **Seriennummern:** `DS-4K-8821, DS-4K-8822, DMX-CTRL-104` eingeben, Haken *Testaufbau vollständig errichtet* (`defaultValue: false`) **nicht** setzen → **Complete** wird mit `Field is required.` blockiert.
   * Haken *Testaufbau vollständig errichtet* setzen → **Complete**.
7. **`ut14` – Medieninhalte und Software auf Komponenten aufspielen** *(neues `.form`, Pflicht-Haken `AP-107`)*:
   * *Prüfen:* Seriennummern aus `ut13` und Medienkonzept aus `ut01` sind schreibgeschützt sichtbar.
   * **Software- / Firmware-Version:** `StandOS v4.2 / SignagePlayer 2.8`; ohne Haken *Freigegebene Kundeninhalte aufgespielt* (`defaultValue: false`) blockiert **Complete** (`Field is required.`) → Haken setzen → **Complete**.
8. **`ut15` – Komponenten vernetzen und Licht-/Audioszenen konfigurieren** *(neues `.form`)*:
   * *Prüfen:* Software-Version aus `ut14` ist schreibgeschützt sichtbar.
   * **Netzwerk- und Szenenprofil:** `VLAN-Stand-10 / Szene Messe-Tag` → **Complete**.
9. **`ut16` & `ut17` – Integrierten Funktionstest durchführen** *(neues `.form`, inkl. Fehlerschleife)*:
   * *1. Durchlauf `ut16` (Fehlerfall):* Haken **„Funktionstest bestanden“ NICHT setzen**, unter *Fehlerbeschreibung* `DMX-Controller verliert nach 10 Min. Verbindung` eintragen → **Complete**.
   * **`ut17` – Konfigurationsfehler beheben** *(neues `.form`)*: Fehlerbeschreibung aus `ut16` ist schreibgeschützt sichtbar; unter *Durchgeführte Korrekturmaßnahme* `Patchkabel getauscht und DMX-Firmware aktualisiert` eintragen → **Complete**.
   * *2. Durchlauf `ut16` (Erfolgsfall):* Korrekturmaßnahme aus `ut17` ist jetzt schreibgeschützt sichtbar; Haken **„Funktionstest bestanden“ setzen** und **Versandbereit am:** `28.08.2027` wählen → **Complete**.
10. *Automatischer Übergang:* Der Mock-Worker schließt `github-standakte` ab (erzeugt `pruefprotokollId`, z. B. `PP-2026-4812`). Direkt nach Rückkehr in den Hauptprozess läuft parallel zu `ut08` automatisch der erste E-Mail-Send-Task (`Task_KundeAufbaufensterInfo`) durch → im Camunda-Log und im Cockpit unter *Variables* sind `mailAufbaufensterEmpfaenger`, `mailAufbaufensterBetreff` und `mailAufbaufensterText` mit den Werten aus dem Subprozess gefüllt.

---

### Phase 3: Transport, Aufbau, Abnahme & Abschluss (Hauptprozess `ut08`–`ut12`)

11. **`ut08` – Transport und Personaleinsatz disponieren** *(Gruppe `technische_planung`)*:
    * *Prüfen:* **Versandbereit am** (`2027-08-28`) und **Prüfprotokoll-ID** (`PP-2026-...`) aus dem Subprozess sind schreibgeschützt sichtbar.
    * **Leitung Montageteam:** `Markus Weber` | **Fahrzeug / Spedition:** `B-SW 4020 (7,5t LKW)` → **Complete**.
12. **`ut09` – Messestand aufbauen und vor Ort in Betrieb nehmen** *(Gruppe `technik`, Pflicht-Haken `AP-107`)*:
    * *Prüfen:* Teamleitung, Fahrzeug und Seriennummern aus `ut13` sind schreibgeschützt sichtbar.
    * Ohne Haken *Aufbau und Inbetriebnahme abgeschlossen* (`defaultValue: false`) blockiert **Complete** (`Field is required.`) → Haken setzen, optional Notiz `Stand um 16:30 Uhr betriebsbereit` → **Complete**.
13. **`ut10` – Gemeinsame technische Abnahme mit Kunden durchführen** *(optional mit Mängelschleife `ut11`)*:
    * *Optionaler Schleifentest:* Haken **NICHT** setzen, Mangel `LED-Modul unten links flackert` eintragen → **Complete** → in **`ut11` (Mängel vor Ort beheben)** `Receiving-Card neu gesteckt, Bild stabil` eintragen → **Complete**.
    * *Abnahme bestätigen (`ut10`):* Haken **„Messestand mängelfrei abgenommen“ setzen** → **Complete**.
14. **`ut12` – Leistungs- und Übergabeprotokoll erstellen** *(Gruppe `technische_planung`)*:
    * *Prüfen:* Prüfprotokoll-ID und Seriennummern sind schreibgeschützt sichtbar.
    * **Abnahme- und Übergabedatum:** `03.09.2027`, optional Bemerkung `Übergabe inkl. Einweisung erfolgt` → **Complete**.
15. **Prozessende prüfen:** Der Mock-Worker schließt `rpa-standdaten` ab, anschließend erstellt der zweite E-Mail-Send-Task (`Task_ProtokollSenden`) automatisch das Übergabeprotokoll (`mailUebergabe*` im Cockpit / History & Ausgabe im Server-Log). Die Prozessinstanz erreicht das End-Event **„Messestand erfolgreich übergeben“** (im Cockpit unter *History* abgeschlossen).

