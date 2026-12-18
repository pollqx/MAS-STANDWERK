// workflows/04_recruiting/scripts/mock_external_tasks.js
// Mock-Worker fuer die External Service Tasks (RPA-/E-Mail-Bots) im Recruiting (benoetigt Node.js 18+)
// Start: node workflows/04_recruiting/scripts/mock_external_tasks.js

const BASE_URL = "http://localhost:8080/engine-rest";
const WORKER_ID = "standwerk-recruiting-mock";
const TOPICS = [
    "ablehnungSenden",                // Hauptprozess: Ablehnung per E-Mail senden
    "stellenanzeigeVeroeffentlichen", // Hauptprozess: RPA-Bot veroeffentlicht Anzeige auf LinkedIn
    "nichtbesetzungMelden",           // Hauptprozess: Nichtbesetzung melden
    // "mitarbeiterAnlegen",          // bewusst NICHT gemockt: danach folgt der Slack-REST-Task (noch ohne Webhook-URL),
    //                                   der Test endet daher an "Mitarbeiter im Personalsystem anlegen"
    "besetzungMelden",                // Hauptprozess: Besetzung bestaetigen
    "absageSenden"                    // Subprozess: Absage per E-Mail senden
].map((topicName) => ({ topicName, lockDuration: 10000 }));

async function poll() {
    try {
        const res = await fetch(`${BASE_URL}/external-task/fetchAndLock`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ workerId: WORKER_ID, maxTasks: 5, topics: TOPICS })
        });
        const tasks = await res.json();

        for (const task of tasks) {
            console.log(`[MOCK] Verarbeite Topic '${task.topicName}' (ID: ${task.id})`);
            const done = await fetch(`${BASE_URL}/external-task/${task.id}/complete`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ workerId: WORKER_ID, variables: {} })
            });
            console.log(done.ok
                ? `[MOCK] Topic '${task.topicName}' abgeschlossen.`
                : `[MOCK] Fehler beim Abschliessen von '${task.topicName}': ${done.status} ${await done.text()}`);
        }
    } catch (err) {
        console.error("[MOCK] Verbindung fehlgeschlagen (laeuft Camunda Run?):", err.message);
    }
}

console.log("STANDWERK Recruiting Mock-Worker gestartet (Polling alle 3s)...");
setInterval(poll, 3000);
