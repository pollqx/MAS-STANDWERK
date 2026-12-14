// workflows/04_recruiting/scripts/testhelfer_bewerbungen.js
// Testhelfer: ersetzt fuer den lokalen Test den Personio-REST-Aufruf (kein API-Token vorhanden).
// Sucht alle Instanzen von "Personal rekrutieren", die am Timer "Bewerbungsfrist abgelaufen" warten,
// bricht den Timer ab und startet die Call Activity "Bewerbung pruefen" mit einer Test-Bewerbung.
// Start: node workflows/04_recruiting/scripts/testhelfer_bewerbungen.js   (benoetigt Node.js 18+)

const BASE_URL = "http://localhost:8080/engine-rest";

const TEST_BEWERBUNGEN = [
    {
        bewerbungId: "BW-2027-0042",
        bewerberName: "Jonas Weber",
        bewerberEmail: "jonas.weber@mail.de",
        lebenslaufUrl: "https://example.com/lebenslauf_jonas_weber.pdf"
    }
];

async function main() {
    const res = await fetch(
        `${BASE_URL}/process-instance?processDefinitionKey=Personal_rekrutieren&activityIdIn=Timer_Bewerbungsfrist`
    );
    const instanzen = await res.json();
    if (!instanzen.length) {
        console.log("Keine Instanz wartet am Timer 'Bewerbungsfrist abgelaufen'. Erst Stellenanzeige erstellen und Mock-Worker laufen lassen.");
        return;
    }
    for (const pi of instanzen) {
        const mod = await fetch(`${BASE_URL}/process-instance/${pi.id}/modification`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                skipCustomListeners: true,
                skipIoMappings: false,
                instructions: [
                    { type: "cancel", activityId: "Timer_Bewerbungsfrist" },
                    {
                        type: "startBeforeActivity",
                        activityId: "CallActivity_BewerbungPruefen",
                        variables: {
                            bewerbungen: { value: JSON.stringify(TEST_BEWERBUNGEN), type: "Json" }
                        }
                    }
                ]
            })
        });
        console.log(mod.ok
            ? `Instanz ${pi.id}: Test-Bewerbung eingespielt, Subprozess "Bewerbung pruefen" gestartet.`
            : `Instanz ${pi.id}: Fehler ${mod.status} ${await mod.text()}`);
    }
}

main().catch((err) => console.error("Verbindung fehlgeschlagen (laeuft Camunda Run?):", err.message));
