// workflows/02_wertschoepfung/scripts/mock_external_tasks.js
// Sprint-4 Mock-Worker fuer External Service Tasks (benoetigt Node.js 18+)

const BASE_URL = "http://localhost:8080/engine-rest";
const TOPICS = [
    { topicName: "github-standakte", lockDuration: 10000 },
    { topicName: "email-aufbaufenster", lockDuration: 10000 },
    { topicName: "rpa-standdaten", lockDuration: 10000 },
    { topicName: "email-uebergabe", lockDuration: 10000 }
];

async function poll() {
    try {
        const res = await fetch(`${BASE_URL}/external-task/fetchAndLock`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                workerId: "standwerk-sprint4-mock",
                maxTasks: 5,
                topics: TOPICS
            })
        });
        const tasks = await res.json();

        for (const task of tasks) {
            console.log(`[MOCK] Verarbeite Topic '${task.topicName}' (ID: ${task.id})`);
            const variables = {};

            if (task.topicName === "github-standakte") {
                variables.pruefprotokollId = {
                    value: `PP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
                    type: "String"
                };
            }

            await fetch(`${BASE_URL}/external-task/${task.id}/complete`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ workerId: "standwerk-sprint4-mock", variables })
            });
            console.log(`[MOCK] Topic '${task.topicName}' abgeschlossen.`);
        }
    } catch (err) {
        console.error("[MOCK] Verbindung fehlgeschlagen (laeuft Camunda Run?):", err.message);
    }
}

console.log("STANDWERK Sprint-4 Mock-Worker gestartet (Polling alle 3s)...");
setInterval(poll, 3000);