# Ablage- und Versionsregeln für Workflows (GitHub & Drive)

**Projekt:** STANDWERK (Gruppe 05) – Modul Modellierung von Anwendungssystemen  
**Arbeitspaket:** AP-60 (GitHub-Struktur, Dateinamen, finale Versionen)  
**Stand:** 09.12.2026 | **Verantwortlich:** David Marcel Mayer

Diese Richtlinie ergänzt das Dokumentmanagement (DOK-01) um verbindliche Regeln für alle ausführbaren Workflow-Artefakte im GitHub-Repository `MAS-WS26-STANDWERK`.

---

## 1. Abgrenzung Google Drive vs. GitHub

| Ablageort | Inhalt | Namensregel |
| :--- | :--- | :--- |
| **Google Drive** | Projektmanagement, Protokolle, Statusreports, Fachkonzept (DOCX/PDF), Mockups, Präsentationen | `[Dokumenttyp]_STANDWERK_vX.Y_TT.MM.JJJJ` (gemäß DOK-01) |
| **GitHub** | Single Source of Truth für alle **ausführbaren** Dateien (`.bpmn`, `.form`, `.js`-REST-Tasks, UiPath-RPA, Test-Skripte, technische Setup-Doku) | **Ohne** Versionsnummer und **ohne** Datum im Dateinamen (offizielle Ausnahme zu DOK-01) |

> **Begründung:** Git speichert die vollständige Versionshistorie automatisch. Stabile Dateinamen verhindern kaputte Referenzen bei Formular-Bindings, Call Activities und Auto-Deployments in Camunda Run.

---

## 2. Verbindliche GitHub-Ordnerstruktur

```text
MAS-WS26-STANDWERK/
├── docs/
│   ├── setup-camunda-run.md              # Lokale Setup-Anleitung (AP-59)
│   └── workflow-conventions.md           # Diese Richtlinie (AP-60)
├── workflows/
│   ├── 01_auftrag/                       # Verantwortlich: Christoph Hollmann
│   │   ├── bpmn/                         # Haupt- und Subprozess (.bpmn)
│   │   ├── forms/                        # Start- und User-Task-Formulare (.form)
│   │   └── scripts/                      # REST-Tasks (z. B. Google Maps) & Mocks
│   ├── 02_wertschoepfung/                # Verantwortlich: David Marcel Mayer
│   │   ├── bpmn/
│   │   ├── forms/
│   │   └── scripts/                      # REST-Task (GitHub-API) & Mocks
│   ├── 03_service/                       # Verantwortlich: Anahita Karimi
│   │   ├── bpmn/
│   │   ├── forms/
│   │   └── scripts/                      # REST-Task (Slack-Webhook) & Mocks
│   └── 04_recruiting/                    # Verantwortlich: Candela Romina Orellana
│       ├── bpmn/
│       ├── forms/
│       └── scripts/                      # REST-Tasks (Personio, Slack) & Mocks
├── rpa/                                  # UiPath-Projekte & Testdatentabelle (Aufgabe 3B)
├── tests/                                # Testfälle, Testprotokolle, Test-Payloads
├── .gitignore                            # Schließt IDE- und lokale Temp-Dateien aus
└── README.md                             # Projektüberblick & Links zur Doku
```

---

## 3. Dateinamen & technische IDs

### Allgemeine Regeln
- **Keine Leerzeichen**, **keine Umlaute** (`ae`, `oe`, `ue`, `ss`), **keine Sonderzeichen** außer Unterstrich (`_`).
- **Keine Versions- oder Statuszusätze** im Dateinamen (verboten: `_v2`, `_neu`, `_final`, `_ENTWURF`, `_kopie`).

### Namensmuster je Artefakt

| Artefakt | Muster | Beispiel |
| :--- | :--- | :--- |
| **Hauptprozess** | `<Prozess>_Hauptprozess_STANDWERK.bpmn` | `Wertschoepfung_Hauptprozess_STANDWERK.bpmn` |
| **Subprozess** | `<Prozess>_Subprozess_<Name>.bpmn` | `Wertschoepfung_Subprozess_MedientechnikVorbereiten.bpmn` |
| **Startformular** | `<prozess>_start.form` | `wertschoepfung_start.form` |
| **User-Task-Formular** | `<prozess>_ut<NN>_<kurzname>.form` | `wertschoepfung_ut01_detailplanung.form` |
| **Service-/REST-Skript** | `<prozess>_<topic>.js` | `wertschoepfung_github_standakte.js` |

### Technische IDs & Variablen im Modeler
- **Process ID** (z. B. `Process_Wertschoepfung`) und **Form ID** (z. B. `wertschoepfung_start`) enthalten keine Umlaute und dürfen nach dem ersten Merge in `main` **nicht mehr umbenannt** werden.
- **Prozessvariablen** folgen einheitlich `camelCase` ohne Umlaute (z. B. `auftragsnummer`, `kundenfreigabeErteilt`, `materialVollstaendig`) und stimmen exakt mit den Formular-Keys überein.

---

## 4. Git-Workflow, Branches & Merge-Rechte

- **`main` (geschützter Hauptzweig):** Enthält ausschließlich lauffähige, lokal in Camunda Run getestete Stände. **Kein direktes Pushen auf `main`.**
- **Feature-Branches:** Jedes Arbeitspaket wird auf einem eigenen Branch umgesetzt:
  - Muster: `feature/AP-<Nr>-<kurzbeschreibung>` (z. B. `feature/AP-62-wertschoepfung-forms`)
- **Commit-Messages:** Immer mit AP-Nummer am Anfang:
  - Beispiel: `AP-66: Default-Flows und Form-Bindings im Hauptprozess ergaenzt`
- **Prüfablauf & wer in `main` merged (Vier-Augen-Prinzip):**
  1. Verantwortliche Person pusht ihren Feature-Branch, erstellt einen **Pull Request (PR)** gegen `main` und schiebt die Trello-Karte auf `ReadyForTesting`.
  2. Qualitätsverantwortliche (**Candela Orellana**) oder ein zweites Teammitglied zieht den Branch lokal, testet das Deployment in Camunda Run (`Testing`) und gibt den PR frei.
  3. Den Merge in `main` führen **Dokumentation/Medien (David Mayer)** oder **Projektkoordination (Christoph Hollmann)** nach erfolgter Freigabe durch → Trello-Karte wandert auf `Done`.

---

## 5. Kennzeichnung finaler Versionen

Finale Stände (z. B. Sprint-Abnahmen und Endabgabe) werden **nicht** durch Dateikopien, sondern eindeutig über drei Ebenen versioniert:

1. **BPMN `Version Tag` (im Camunda Modeler):**
   Im Properties Panel des Prozesses unter *General → Version Tag* wird Semantic Versioning gepflegt:
   - `0.x.0` = Arbeitsstand / Entwurf
   - `1.0.0` = Sprint-4-Meilenstein (Hauptprozesse & Formulare lauffähig)
   - `2.0.0` = Finale Abgabe Aufgabe 3 (08.01.2027, inkl. Subprozesse, REST, RPA & Tests)
2. **Git-Tags & GitHub Releases:**
   Sobald ein Meilenstein vollständig auf `main` getestet ist, wird ein annotierter Git-Tag gesetzt und als GitHub Release veröffentlicht:
   ```bash
   git checkout main && git pull
   git tag -a v1.0.0 -m "Sprint 4: Lauffaehige Hauptprozesse und Formulare"
   git push origin v1.0.0
   ```
3. **Camunda-interne Versionierung:**
   Da die `Process ID` stabil bleibt, vergibt Camunda bei jedem neuen Deployment automatisch fortlaufende interne Versionsnummern (`Version 1`, `Version 2`, …).