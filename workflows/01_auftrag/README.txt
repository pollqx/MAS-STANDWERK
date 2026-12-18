# STANDWERK – Setup & Startanleitung (Camunda Platform Run)

Diese Anleitung beschreibt, wie du die **Auftrag / Bestellung**-Workflows (`Auftrag_Bestellung.bpmn` inkl. Subprozess `Standplanung.bpmn`) und alle zugehörigen Formulare aus diesem Repository in **Camunda Platform Run** einrichtest und startest.

---

## 1. Projektstruktur im Repository

* `bpmn/` – Ausführbare BPMN-Prozesse (`Auftrag_Bestellung.bpmn`, `Standplanung.bpmn`)
* `forms/` – Alle zugehörigen Camunda-Formulare (`.form`)
* `skripts/` – Angepasste `start.bat` für Camunda Platform Run

---

## 2. Voraussetzungen

* **Windows**
* **Java JDK 17**
* **Camunda Platform Run 7.23.0** (heruntergeladen und entpackt unter `C:\Users\Pyrom\Downloads\camunda-bpm-run-7.23.0\camunda-bpm-run-7.23.0` bzw. deinem eigenen Entpack-Ordner)

---

## 3. Einrichtung Schritt für Schritt

### Schritt 1: Standard-`start.bat` mit der Datei aus GitHub überschreiben
1. Nimm die Datei **`start.bat`** aus dem GitHub-Ordner **`skripts/`**.
2. Kopiere die start.bat aus Github in deinen Camunda-Hauptordner und **überschreibe** damit die dort vorhandene Standard-`start.bat`:
   ```text
  camunda-bpm-run-7.23.0\camunda-bpm-run-7.23.0\start.bat