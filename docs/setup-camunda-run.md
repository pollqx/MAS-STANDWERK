# Lokales Setup: Camunda 7 Run (MAS-WS26-STANDWERK)

**Projekt:** STANDWERK (Gruppe 05) – Modul Modellierung von Anwendungssystemen  
**Arbeitspaket:** AP-59 (Einrichtung, Konfiguration, Start & Deployment)  
**Stand:** 09.12.2026 | **Verantwortlich:** David Marcel Mayer

Diese Anleitung beschreibt die verbindliche lokale Einrichtung von **Camunda Platform 7 Run**. Alle Teammitglieder nutzen exakt dieselbe Engine- und Modeler-Version, damit Deployments und Tests einheitlich funktionieren.

## Inhaltsverzeichnis
1. [Verbindliche Software-Versionen (alle Systeme)](#1-verbindliche-software-versionen-alle-systeme)
2. [Einrichtung nach Betriebssystem (Wähle dein System)](#2-einrichtung-nach-betriebssystem)
   - [2.1 Windows](#21-windows)
   - [2.2 macOS](#22-macos)
   - [2.3 Linux](#23-linux)
3. [Engine-Konfiguration (`configuration/default.yml`)](#3-engine-konfiguration-alle-systeme)
4. [Anmeldung & STANDWERK-Benutzergruppen](#4-anmeldung--standwerk-benutzergruppen-alle-systeme)
5. [Deployment von Prozessen & Formularen](#5-deployment-von-prozessen--formularen-alle-systeme)
6. [Allgemeine Fehlerbehebung](#6-allgemeine-fehlerbehebung-alle-systeme)

---

## 1. Verbindliche Software-Versionen (alle Systeme)

| Komponente | Verbindliche Version | Wichtiger Hinweis |
| :--- | :--- | :--- |
| **Java JDK** | **JDK 17 LTS** oder **JDK 21 LTS** (z. B. Eclipse Temurin) | **Kein Java 25 verwenden!** Camunda 7 Run CE ist nicht mit Java 25 kompatibel. |
| **Camunda Platform Run** | **7.23.0** (`camunda-bpm-run-7.23.0`) | Nicht mit Camunda 8 Run (`c8run`) verwechseln. |
| **Camunda Modeler** | **5.52.0** | Zielplattform: *Camunda 7*, Version `7.23.0`. |
| **Optional (Tests)** | Node.js 18+ | Für lokale Mock-Skripte (External Service Tasks / REST-Tests). |

---

## 2. Einrichtung nach Betriebssystem

> **Hinweis:** Bearbeite **nur** den Abschnitt für dein eigenes Betriebssystem und springe danach direkt zu [Abschnitt 3](#3-engine-konfiguration-alle-systeme).

---

### 2.1 Windows

#### Schritt 1: Java-Version prüfen & ggf. JDK 21 installieren
1. `Win + R` drücken, `cmd` eingeben und mit **Enter** bestätigen.
2. Version prüfen:
   ```bat
   java -version
   ```
3. **Auswertung:**
   - Steht dort `17.x` oder `21.x`: Weiter mit Schritt 2.
   - Fehlt Java oder ist eine zu neue Version (z. B. **Java 25**) installiert: Über [adoptium.net](https://adoptium.net) **Eclipse Temurin JDK 21 (LTS)** für **Windows (x64, `.msi`)** laden und installieren.
   - *Falls Java 25 für andere Kurse Standard bleiben soll:* Im Installer bei *Add to PATH* und *Set JAVA_HOME* das rote Kreuz wählen und stattdessen unten Schritt 3 ausführen. Ansonsten beide Optionen aktiviert lassen.

#### Schritt 2: Camunda 7 Run herunterladen & entpacken
1. Das Archiv **`camunda-bpm-run-7.23.0.zip`** herunterladen (über Moodle oder die Camunda-7-Downloadseite).
2. In einen kurzen Ordnerpfad **ohne Leerzeichen und ohne Umlaute** entpacken, z. B.:
   ```text
   C:\tools\camunda-bpm-run-7.23.0
   ```

#### Schritt 3: Java 21 gezielt für Camunda setzen *(nur bei mehreren Java-Versionen)*
Falls `java -version` systemweit noch eine andere Version (z. B. Java 25) anzeigt:
1. Im Camunda-Ordner Rechtsklick auf **`start.bat`** → **Bearbeiten**.
2. Direkt unter `@echo off` diese zwei Zeilen einfügen (genauen Ordnernamen unter `C:\Program Files\Eclipse Adoptium\` prüfen):
   ```bat
   set "JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-21.0.x-hotspot"
   set "PATH=%JAVA_HOME%\bin;%PATH%"
   ```
3. Datei speichern.

#### Schritt 4: Konfigurieren, Starten & Stoppen
1. Vor dem ersten Start kurz `configuration\default.yml` gemäß [Abschnitt 3](#3-engine-konfiguration-alle-systeme) prüfen.
2. **`start.bat` niemals per Doppelklick starten** (sonst schließt sich das Fenster bei Fehlern sofort). Stattdessen:
   - Im Windows-Explorer in den Ordner `C:\tools\camunda-bpm-run-7.23.0` wechseln.
   - Oben in die Adresszeile klicken, `cmd` eintippen und **Enter** drücken.
   - Starten mit:
     ```bat
     start.bat
     ```
     *(In PowerShell stattdessen `.\start.bat` verwenden.)*
3. 10–30 Sekunden warten, bis im Fenster steht:
   ```text
   Tomcat started on port(s): 8080 (http)
   Started CamundaBpmRun in ... seconds
   ```
4. **Terminal-Fenster offen lassen!** Zum Stoppen im Fenster `Strg + C` drücken.

#### Windows-Diagnose (Port-Check)
Prüfen, ob Port `8080` aktiv lauscht (in einem zweiten `cmd`-Fenster):
```bat
netstat -ano | findstr :8080
```
Erscheint eine Zeile mit `ABHÖREN` / `LISTENING`, läuft der Server.

---

### 2.2 macOS

#### Schritt 1: Java-Version prüfen & ggf. JDK 21 installieren
1. Über Spotlight (`Cmd + Leertaste`) die App **Terminal** öffnen.
2. Version prüfen:
   ```bash
   java -version
   ```
3. **Auswertung:**
   - Steht dort `17.x` oder `21.x`: Weiter mit Schritt 2.
   - Fehlt Java oder ist eine zu neue Version (z. B. **Java 25**) installiert: Über [adoptium.net](https://adoptium.net) **Eclipse Temurin JDK 21 (LTS)** als `.pkg`-Installer laden und installieren.
   - **Wichtig zur CPU-Architektur:** Auf Macs mit **M1 / M2 / M3 / M4** zwingend **aarch64 (ARM64)** wählen, auf älteren Intel-Macs **x64**.

#### Schritt 2: Camunda 7 Run herunterladen & entpacken
1. Das Archiv **`camunda-bpm-run-7.23.0.tar.gz`** herunterladen.
2. Im Terminal in einen Pfad **ohne Leerzeichen und Umlaute** entpacken:
   ```bash
   mkdir -p ~/tools/camunda-bpm-run-7.23.0
   tar -xzf ~/Downloads/camunda-bpm-run-7.23.0.tar.gz -C ~/tools/camunda-bpm-run-7.23.0
   ```
   *(Falls der Download-Ordner ein anderes Unterverzeichnis erzeugt, ggf. `cd ~/tools/...` entsprechend anpassen.)*

#### Schritt 3: Java 21 gezielt für Camunda setzen *(nur bei mehreren Java-Versionen)*
Falls `java -version` systemweit nicht auf 17 oder 21 zeigt:
1. Die Datei `start.sh` im Camunda-Ordner in einem Editor öffnen (z. B. TextEdit oder VS Code).
2. Direkt unter der ersten Zeile (`#!/bin/bash` bzw. `#!/bin/sh`) ergänzen:
   ```bash
   export JAVA_HOME=$(/usr/libexec/java_home -v 21)
   export PATH="$JAVA_HOME/bin:$PATH"
   ```
3. Datei speichern.

#### Schritt 4: Konfigurieren, Starten & Stoppen
1. Vor dem ersten Start kurz `configuration/default.yml` gemäß [Abschnitt 3](#3-engine-konfiguration-alle-systeme) prüfen.
2. Im Terminal in den Ordner wechseln, Skript einmalig ausführbar machen und starten:
   ```bash
   cd ~/tools/camunda-bpm-run-7.23.0
   chmod +x start.sh
   ./start.sh
   ```
3. 10–30 Sekunden warten, bis im Terminal erscheint:
   ```text
   Tomcat started on port(s): 8080 (http)
   Started CamundaBpmRun in ... seconds
   ```
4. **Terminal-Fenster offen lassen!** Zum Stoppen `Ctrl + C` drücken.

#### macOS-Besonderheiten (Gatekeeper & Port-Check)
- **macOS blockiert den Start („nicht verifizierter Entwickler“):** Unter *Systemeinstellungen → Datenschutz & Sicherheit* auf **Dennoch öffnen** klicken oder im Terminal die Quarantäne-Markierung für den Ordner entfernen:
  ```bash
  xattr -dr com.apple.quarantine ~/tools/camunda-bpm-run-7.23.0
  ```
- **Prüfen, ob Port `8080` aktiv ist:**
  ```bash
  lsof -i :8080
  ```

---

### 2.3 Linux

#### Schritt 1: Java-Version prüfen & ggf. JDK 21 installieren
1. Terminal öffnen und Version prüfen:
   ```bash
   java -version
   ```
2. **Auswertung:**
   - Steht dort `17.x` oder `21.x`: Weiter mit Schritt 2.
   - Fehlt Java oder ist eine andere Version aktiv: JDK 21 über den Paketmanager installieren (Beispiel Ubuntu/Debian):
     ```bash
     sudo apt update && sudo apt install -y openjdk-21-jdk
     ```
     *(Alternativ **Eclipse Temurin JDK 21 LTS** über [adoptium.net](https://adoptium.net) laden.)*

#### Schritt 2: Camunda 7 Run herunterladen & entpacken
1. Das Archiv **`camunda-bpm-run-7.23.0.tar.gz`** herunterladen.
2. In einen Pfad **ohne Leerzeichen und Umlaute** entpacken:
   ```bash
   mkdir -p ~/tools/camunda-bpm-run-7.23.0
   tar -xzf ~/Downloads/camunda-bpm-run-7.23.0.tar.gz -C ~/tools/camunda-bpm-run-7.23.0
   ```

#### Schritt 3: Java 21 gezielt für Camunda setzen *(nur bei mehreren Java-Versionen)*
Falls `java -version` systemweit noch auf eine andere Version (z. B. Java 25) zeigt:
1. Pfad zu Java 21 anzeigen lassen:
   ```bash
   update-alternatives --list java
   ```
2. Die Datei `start.sh` im Camunda-Ordner öffnen und direkt unter `#!/bin/bash` (bzw. `#!/bin/sh`) ergänzen (Pfad ggf. aus Schritt 1 anpassen):
   ```bash
   export JAVA_HOME="/usr/lib/jvm/java-21-openjdk-amd64"
   export PATH="$JAVA_HOME/bin:$PATH"
   ```
3. Datei speichern.

#### Schritt 4: Konfigurieren, Starten & Stoppen
1. Vor dem ersten Start kurz `configuration/default.yml` gemäß [Abschnitt 3](#3-engine-konfiguration-alle-systeme) prüfen.
2. Im Terminal in den Ordner wechseln, Skript ausführbar machen und starten:
   ```bash
   cd ~/tools/camunda-bpm-run-7.23.0
   chmod +x start.sh
   ./start.sh
   ```
3. 10–30 Sekunden warten, bis im Terminal erscheint:
   ```text
   Tomcat started on port(s): 8080 (http)
   Started CamundaBpmRun in ... seconds
   ```
4. **Terminal-Fenster offen lassen!** Zum Stoppen `Strg + C` drücken.

#### Linux-Diagnose (Port-Check)
Prüfen, ob Port `8080` aktiv lauscht:
```bash
ss -tulpn | grep :8080
```

---

## 3. Engine-Konfiguration (alle Systeme)

Die zentrale Konfigurationsdatei liegt im entpackten Camunda-Ordner unter `configuration/default.yml`. Prüfen, dass Port, Admin-Zugang und CORS wie folgt konfiguriert sind (**nur Leerzeichen zur Einrückung nutzen, keine Tab-Zeichen**):

```yaml
server:
  port: 8080

camunda.bpm:
  admin-user:
    id: demo
    password: demo
    firstName: Demo
    lastName: STANDWERK
  run:
    cors:
      enabled: true
      allowed-origins: "*"
```

- **Datenbank:** Standardmäßig wird die lokale H2-Datenbank (`camunda-h2-default`) verwendet – keine separate Datenbank nötig.
- **Port-Konflikt:** Falls Port `8080` bereits belegt ist, `server.port` z. B. auf `8081` ändern, Engine neu starten und im Browser sowie im Modeler Port `8081` verwenden.

---

## 4. Anmeldung & STANDWERK-Benutzergruppen (alle Systeme)

1. Im Browser exakt diese Adresse öffnen (**mit `http://` und Doppelpunkt**):
   - **Webapps (Cockpit, Tasklist, Admin):** `http://localhost:8080/camunda`
   - **REST-API:** `http://localhost:8080/engine-rest`
2. Mit **`demo` / `demo`** anmelden.
3. **Einmalige Gruppen-Einrichtung (oder Filter *All tasks* im Partnertest):**
   - **Tipp für den schnellen Partnertest:** In der Tasklist links den Filter **All tasks** wählen – dann sind alle Aufgaben ohne vorherige Gruppenanlage sichtbar (jeden Task vor dem Ausfüllen über **Claim** übernehmen).
   - **Vollständige Gruppen-Einrichtung:** Oben rechts über das App-Menü in **Admin** wechseln → **Groups** → **Create new group**. Folgende exakte Gruppen-IDs anlegen und jeweils den Benutzer **`demo`** über *Users → Add user* hinzufügen:
     - `vertrieb` und `technischePlanung` (`01_auftrag`)
     - `technische_planung` und `technik` (`02_wertschoepfung`)
     - `service_desk`, `kundenmanagement` und `technik` (`03_service`)
     - `personalabteilung` und `fachabteilung` (`04_recruiting`)

---

## 5. Deployment von Prozessen & Formularen (alle Systeme)

### Variante A: Direkt über den Camunda Modeler (Entwicklung & Test)
1. Gewünschte Hauptprozess-Datei (z. B. `Wertschoepfung_Hauptprozess_STANDWERK.bpmn`) im **Camunda Modeler 5.52.0** öffnen.
2. Unten links auf das **Raketen-Symbol (Deploy current diagram)** klicken.
3. Parameter setzen:
   - **Deployment Name:** `<prozess>-sprint4` (z. B. `wertschoepfung-sprint4`)
   - **REST Endpoint:** `http://localhost:8080/engine-rest`
   - **Authentication:** `None`
   - **Include additional files (Pflicht!):**
     - Alle zugehörigen `.form`-Dateien (Start- und User-Task-Formulare) mit auswählen.
     - Zugehörige Subprozess-`.bpmn` (z. B. `Wertschoepfung_Subprozess_MedientechnikVorbereiten.bpmn`) mit auswählen.
4. Auf **Deploy** klicken. Nach grüner Bestätigung ist der Prozess im **Cockpit** sichtbar und in der **Tasklist** über **Start process** startbar.

### Variante B: Auto-Deployment über Ordner (QS-Prüfung & Präsentation)
1. Alle finalen `.bpmn`- und `.form`-Dateien aus GitHub in den Ordner `configuration/resources/` im Camunda-Run-Verzeichnis kopieren.
2. Camunda Run neu starten – alle Dateien werden automatisch deployed.

---

## 6. Allgemeine Fehlerbehebung (alle Systeme)

| Problem | Ursache | Lösung |
| :--- | :--- | :--- |
| `localhost:8080` nicht erreichbar | Server beim Start abgebrochen, Terminal geschlossen oder Browser leitet auf `https://` um | Terminal-Log auf `Started CamundaBpmRun` prüfen; im Inkognito-Fenster exakt `http://127.0.0.1:8080/camunda` testen; OS-Port-Check aus Abschnitt 2 ausführen. |
| `Port 8080 was already in use` | Ein anderes Programm nutzt Port 8080 | In `configuration/default.yml` auf `server.port: 8081` wechseln und neu starten. |
| Startfehler trotz Java-Installation | Zu neue Java-Version (z. B. Java 25) aktiv | In den oberen Logzeilen prüfen, ob wirklich `Java 17` oder `Java 21` genutzt wird; sonst `JAVA_HOME` im Startskript gemäß Abschnitt 2 setzen. |
| `YAMLException` / `ScannerException` | Falsche Einrückung oder Tab-Zeichen in `default.yml` | Einrückungen in `configuration/default.yml` ausschließlich mit Leerzeichen korrigieren. |
| `Form not found` in der Tasklist | `.form`-Dateien wurden beim Deploy vergessen | Beim Deployment alle `.form`-Dateien über *Include additional files* mit anhängen (`Binding: deployment`). |
| Prozess erscheint nicht in der Tasklist | `Executable` im BPMN nicht gesetzt | Im Modeler auf den Pool/Prozess klicken und das Häkchen bei **Executable** setzen. |
