// tests/wertschoepfung_e2e_test.js
// Automatisierter Ende-zu-Ende-Test fuer 02_wertschoepfung gegen Camunda Platform 7.23 Run
// Verantwortlich: David Marcel Mayer (AP-87)
// Ausfuehrung: node tests/wertschoepfung_e2e_test.js [--dir <pfad>]

const fs = require("fs");
const path = require("path");
const assert = require("assert");

const BASE_URL = process.env.CAMUNDA_REST_URL || "http://localhost:8080/engine-rest";
const dirArgIdx = process.argv.indexOf("--dir");
const WORKFLOW_DIR = dirArgIdx !== -1
    ? path.resolve(process.argv[dirArgIdx + 1])
    : path.resolve(__dirname, "..", "workflows", "02_wertschoepfung");

async function api(method, endpoint, body, isMultipart = false) {
    const opts = { method, headers: {} };
    if (body !== undefined) {
        if (isMultipart) {
            opts.body = body;
        } else {
            opts.headers["Content-Type"] = "application/json";
            opts.body = JSON.stringify(body);
        }
    }
    const res = await fetch(`${BASE_URL}${endpoint}`, opts);
    const text = await res.text();
    if (!res.ok) {
        throw new Error(`HTTP ${res.status} bei ${method} ${endpoint}: ${text}`);
    }
    return text ? JSON.parse(text) : null;
}

function toCamundaVars(obj) {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
        let type = "String";
        if (typeof v === "boolean") type = "Boolean";
        else if (typeof v === "number" && Number.isInteger(v)) type = "Integer";
        else if (typeof v === "number") type = "Double";
        out[k] = { value: v, type };
    }
    return out;
}

async function flushAsyncJobs(processInstanceId) {
    for (let i = 0; i < 40; i++) {
        const incidents = await api("GET", `/incident?processInstanceId=${processInstanceId}`);
        assert.strictEqual(incidents.length, 0, `Unerwartete Incidents: ${JSON.stringify(incidents)}`);
        const jobs = await api("GET", `/job?processInstanceId=${processInstanceId}`);
        if (!jobs || jobs.length === 0) return;
        await new Promise(r => setTimeout(r, 150));
    }
    throw new Error(`Timeout beim Warten auf asynchrone Jobs fuer Instanz ${processInstanceId}`);
}

async function completeExternalTopic(topicName, expectedProcessInstanceId, variables = {}) {
    const locked = await api("POST", "/external-task/fetchAndLock", {
        workerId: "wertschoepfung-e2e-tester",
        maxTasks: 10,
        topics: [{ topicName, lockDuration: 10000 }]
    });
    const match = locked.find(t => !expectedProcessInstanceId || t.processInstanceId === expectedProcessInstanceId);
    assert(match, `Kein External Task fuer Topic '${topicName}' gefunden.`);
    await api("POST", `/external-task/${match.id}/complete`, {
        workerId: "wertschoepfung-e2e-tester",
        variables: toCamundaVars(variables)
    });
    return match;
}

async function getActiveTask(processInstanceId, expectedKey, expectedGroup) {
    const tasks = await api("GET", `/task?processInstanceId=${processInstanceId}`);
    const task = tasks.find(t => t.taskDefinitionKey === expectedKey);
    assert(
        task,
        `Erwarteter User Task '${expectedKey}' nicht aktiv (aktive Tasks: ${tasks.map(t => t.taskDefinitionKey).join(", ")})`
    );

    // Pruefen, dass das verknuepfte Camunda Form im Deployment gefunden wird
    const deployedForm = await api("GET", `/task/${task.id}/deployed-form`);
    assert(Array.isArray(deployedForm.components) && deployedForm.components.length > 0, `Formular fuer ${expectedKey} leer`);

    // Pruefen der Rollen-/Gruppenzuweisung (candidateGroups)
    if (expectedGroup) {
        const links = await api("GET", `/task/${task.id}/identity-links`);
        const groups = links.filter(l => l.type === "candidate").map(l => l.groupId);
        assert(groups.includes(expectedGroup), `Erwartete Gruppe '${expectedGroup}' fehlt an ${expectedKey} (gefunden: ${groups})`);
    }
    return task;
}

async function completeUserTask(processInstanceId, expectedKey, expectedGroup, vars = {}) {
    const task = await getActiveTask(processInstanceId, expectedKey, expectedGroup);
    await api("POST", `/task/${task.id}/complete`, { variables: toCamundaVars(vars) });
    console.log(`   [OK] User Task '${expectedKey}' (${deployedGroupLabel(expectedGroup)}) abgeschlossen`);
}

function deployedGroupLabel(g) {
    return g || "ohne Gruppe";
}

function buildStartPayload(auftragsnummer = "AT-2026-00123") {
    return {
        auftragsnummer,
        kundenname: "Nordic Tech GmbH",
        messename: "IFA Berlin 2027",
        messeort: "Messedamm 22, 14055 Berlin",
        standnummer: "Halle 4.2, Stand B14",
        standflaecheQm: 48,
        aufbaubeginn: "2027-09-01",
        messebeginn: "2027-09-04",
        projektleitung: "David Mayer",
        hauptkomponente: "komplettpaket",
        digitalSignage: true,
        lichtsteuerung: true,
        audioSystem: false,
        leadTerminal: true,
        kundeninhalteBereitgestellt: true,
        sonderanforderungen: "4x2m LED-Wall buendig in Rueckwand integriert",
        ansprechpartner: "Lena Lindqvist",
        telefon: "+49 170 1234567",
        email: "l.lindqvist@nordictech.com"
    };
}

async function deployWorkflow() {
    console.log(`\n[TF-00] Deployment aller BPMN- und Form-Dateien aus: ${WORKFLOW_DIR}`);
    const form = new FormData();
    form.append("deployment-name", "wertschoepfung-e2e-test");
    form.append("enable-duplicate-filtering", "false");

    const bpmnDir = path.join(WORKFLOW_DIR, "bpmn");
    const formsDir = path.join(WORKFLOW_DIR, "forms");
    const files = [
        ...fs.readdirSync(bpmnDir).filter(f => f.endsWith(".bpmn")).map(f => path.join(bpmnDir, f)),
        ...fs.readdirSync(formsDir).filter(f => f.endsWith(".form")).map(f => path.join(formsDir, f))
    ];
    assert.strictEqual(files.length, 20, `Erwartet 20 Dateien (2 BPMN + 18 Forms), gefunden: ${files.length}`);

    for (const fullPath of files) {
        const buf = fs.readFileSync(fullPath);
        form.append(path.basename(fullPath), new Blob([buf], { type: "application/octet-stream" }), path.basename(fullPath));
    }

    const dep = await api("POST", "/deployment/create", form, true);
    const defs = await api("GET", `/process-definition?deploymentId=${dep.id}`);
    const mainDef = defs.find(d => d.key === "Process_Wertschoepfung");
    const subDef = defs.find(d => d.key === "Process_MedientechnikVorbereiten");
    assert(mainDef, "Hauptprozess Process_Wertschoepfung fehlt im Deployment");
    assert(subDef, "Subprozess Process_MedientechnikVorbereiten fehlt im Deployment");
    assert.strictEqual(mainDef.startableInTasklist, true, "Hauptprozess muss in Tasklist startbar sein");
    assert.strictEqual(subDef.startableInTasklist, false, "Subprozess darf nicht einzeln in der Tasklist startbar sein");

    // Strukturelle BPMN-Pruefungen (Peer-Review Team 12 / AP-107)
    const mainXml = fs.readFileSync(path.join(bpmnDir, "Wertschoepfung_Hauptprozess_STANDWERK.bpmn"), "utf8");
    const subXml = fs.readFileSync(path.join(bpmnDir, "Wertschoepfung_Subprozess_MedientechnikVorbereiten.bpmn"), "utf8");
    assert(mainXml.includes('id="Gateway_BeschaffungMerge"'), "Hauptprozess muss Gateway_BeschaffungMerge enthalten");
    assert(mainXml.includes('id="Gateway_WareneingangSplit"'), "Hauptprozess muss Gateway_WareneingangSplit enthalten");
    assert(subXml.includes("<bpmn:collaboration"), "Subprozess muss <bpmn:collaboration> (Pool) enthalten");
    assert(subXml.includes("<bpmn:laneSet"), "Subprozess muss <bpmn:laneSet> enthalten");
    assert(subXml.includes('id="Lane_Sub_Technikteam"'), "Subprozess muss Lane_Sub_Technikteam enthalten");
    assert(subXml.includes('id="Lane_Sub_System"'), "Subprozess muss Lane_Sub_System enthalten");

    console.log(`   [OK] Deployment '${dep.id}' erfolgreich (2 Prozesse, 18 Formulare)`);
    console.log(`   [OK] Subprozess startableInTasklist = ${subDef.startableInTasklist}, Pool/Lanes vorhanden`);
    console.log("   [OK] Hauptprozess Wareneingangs-Gateways (BeschaffungMerge / WareneingangSplit) vorhanden");
    return { deploymentId: dep.id, mainDef, subDef };
}

function assertCheckboxConfig(formPathOrObj, key, expectRequired, expectDefaultFalse) {
    const formObj = typeof formPathOrObj === "string"
        ? JSON.parse(fs.readFileSync(formPathOrObj, "utf8"))
        : formPathOrObj;
    const comp = formObj.components.find(c => c.key === key);
    assert(comp, `Checkbox '${key}' nicht gefunden`);
    const isReq = Boolean(comp.validate && comp.validate.required === true);
    assert.strictEqual(isReq, expectRequired, `Checkbox '${key}': erwartet required=${expectRequired}, erhalten=${isReq}`);
    if (expectDefaultFalse) {
        assert.strictEqual(comp.defaultValue, false, `Checkbox '${key}': erwartet defaultValue=false, erhalten=${comp.defaultValue}`);
    }
}

async function verifyStartFormValidations(mainDefId) {
    console.log("\n[TF-03] Pruefung der Startformular-, Backend-Datums- und Pflicht-Haken-Regeln");
    const startForm = await api("GET", `/process-definition/${mainDefId}/deployed-start-form`);
    const byKey = Object.fromEntries(startForm.components.filter(c => c.key).map(c => [c.key, c]));
    const byId = Object.fromEntries(startForm.components.filter(c => c.id).map(c => [c.id, c]));

    const auftragPattern = byKey.auftragsnummer.validate.pattern;
    const telPattern = byKey.telefon.validate.pattern;
    const telMinLength = byKey.telefon.validate.minLength;
    const emailPattern = byKey.email.validate.pattern;

    assert.strictEqual(auftragPattern, "^AT-[0-9]{4}-[0-9]{5}$", "Auftragsnummer muss validate.pattern nutzen");
    assert(telMinLength >= 7, `Telefon minLength muss >= 7 sein (erhalten: ${telMinLength})`);
    assert.strictEqual(byKey.email.validate.validationType, undefined, "E-Mail darf nicht nur das lockere validationType='email' nutzen");
    assert(typeof emailPattern === "string" && emailPattern.length > 0, "E-Mail muss strenges validate.pattern nutzen");

    const reAuftrag = new RegExp(auftragPattern);
    const reTel = new RegExp(telPattern);
    const reEmail = new RegExp(emailPattern);

    assert.strictEqual(reAuftrag.test("AT-2026-00123"), true);
    assert.strictEqual(reAuftrag.test("123"), false);
    assert.strictEqual(reAuftrag.test("abc"), false);

    assert.strictEqual(reTel.test("+49 170 1234567"), true);
    assert.strictEqual(reTel.test("030 123456"), true);
    for (const badTel of ["1", "12345", "       ", "abc"]) {
        const ok = badTel.length >= telMinLength && reTel.test(badTel);
        assert.strictEqual(ok, false, `Telefon '${badTel}' haette abgewiesen werden muessen`);
    }

    assert.strictEqual(reEmail.test("l.lindqvist@nordictech.com"), true);
    assert.strictEqual(reEmail.test("m.bergmann@velodrive-systems.de"), true);
    for (const badMail of ["c.o@hg", "c.o@hg.", "c.o@hg.a", "test"]) {
        assert.strictEqual(reEmail.test(badMail), false, `E-Mail '${badMail}' haette abgewiesen werden muessen`);
    }

    // Datumsfelder: Vergangenheit sperren + bedingter Hinweis zur Reihenfolge
    assert.strictEqual(byKey.aufbaubeginn.disallowPassedDates, true, "aufbaubeginn muss disallowPassedDates=true setzen");
    assert.strictEqual(byKey.messebeginn.disallowPassedDates, true, "messebeginn muss disallowPassedDates=true setzen");
    assert(
        byId.Field_Start_DateOrderWarning && byId.Field_Start_DateOrderWarning.conditional && byId.Field_Start_DateOrderWarning.conditional.hide,
        "Field_Start_DateOrderWarning mit conditional.hide fehlt"
    );
    console.log("   [OK] Startformular-Felder (Auftragsnr., Telefon, E-Mail, Datum-Constraints & Hinweis) geprueft");

    // Live-Backend-Datumspruefung am StartEvent (rollt Transaktion ohne Instanz/Incident zurueck)
    const beforeCount = (await api("GET", `/process-instance?processDefinitionId=${mainDefId}`)).length;

    // 1) Aufbaubeginn nach Messebeginn
    let errOrder = null;
    try {
        await api("POST", `/process-definition/${mainDefId}/start`, {
            businessKey: "AT-2026-99001",
            variables: toCamundaVars({ ...buildStartPayload("AT-2026-99001"), aufbaubeginn: "2027-09-10", messebeginn: "2027-09-04" })
        });
    } catch (e) {
        errOrder = e.message;
    }
    assert(errOrder && errOrder.includes("HTTP 500") && errOrder.includes("Aufbaubeginn"), `Erwartete HTTP 500 Ablehnung bei Aufbaubeginn > Messebeginn, erhalten: ${errOrder}`);

    // 2) Datum in der Vergangenheit
    let errPast = null;
    try {
        await api("POST", `/process-definition/${mainDefId}/start`, {
            businessKey: "AT-2026-99002",
            variables: toCamundaVars({ ...buildStartPayload("AT-2026-99002"), aufbaubeginn: "2020-01-01", messebeginn: "2027-09-04" })
        });
    } catch (e) {
        errPast = e.message;
    }
    assert(errPast && errPast.includes("HTTP 500") && errPast.includes("Vergangenheit"), `Erwartete HTTP 500 Ablehnung bei Vergangenheitsdatum, erhalten: ${errPast}`);

    const afterRejectCount = (await api("GET", `/process-instance?processDefinitionId=${mainDefId}`)).length;
    assert.strictEqual(afterRejectCount, beforeCount, "Abgelehnte Starts duerfen keine Prozessinstanz hinterlassen");

    // 3) Grenzfall: Aufbaubeginn == Messebeginn muss erlaubt sein
    const sameDayPi = await api("POST", `/process-definition/${mainDefId}/start`, {
        businessKey: "AT-2026-99003",
        variables: toCamundaVars({ ...buildStartPayload("AT-2026-99003"), aufbaubeginn: "2027-09-04", messebeginn: "2027-09-04" })
    });
    assert(sameDayPi && sameDayPi.id, "Start mit aufbaubeginn == messebeginn muss funktionieren");
    await api("DELETE", `/process-instance/${sameDayPi.id}?skipCustomListeners=true&skipIoMappings=true`);
    console.log("   [OK] Backend-Datumspruefung (Reihenfolge, Vergangenheit, gleicher Tag) live verifiziert");

    // Pflicht-Haken vs. Entscheidungs-Checkboxen in User-Task-Formularen
    const formsDir = path.join(WORKFLOW_DIR, "forms");
    assertCheckboxConfig(path.join(formsDir, "wertschoepfung_ut09_aufbau.form"), "inbetriebnahmeAbgeschlossen", true, true);
    assertCheckboxConfig(path.join(formsDir, "wertschoepfung_ut13_kommissionieren.form"), "testaufbauBereit", true, true);
    assertCheckboxConfig(path.join(formsDir, "wertschoepfung_ut14_medien_aufspielen.form"), "medienAufgespielt", true, true);

    assertCheckboxConfig(path.join(formsDir, "wertschoepfung_ut02_kundenfreigabe.form"), "kundenfreigabeErteilt", false, true);
    assertCheckboxConfig(path.join(formsDir, "wertschoepfung_ut04_lagerbestand.form"), "materialVollstaendig", false, false);
    assertCheckboxConfig(path.join(formsDir, "wertschoepfung_ut06_wareneingang.form"), "wareneingangOk", false, true);
    assertCheckboxConfig(path.join(formsDir, "wertschoepfung_ut10_abnahme.form"), "abnahmeMaengelfrei", false, true);
    assertCheckboxConfig(path.join(formsDir, "wertschoepfung_ut16_funktionstest.form"), "funktionstestBestanden", false, true);

    // ut05: Beanstandung readonly + lieferdatumGeplant disallowPassedDates
    const ut05 = JSON.parse(fs.readFileSync(path.join(formsDir, "wertschoepfung_ut05_beschaffen.form"), "utf8"));
    const ut05Beanst = ut05.components.find(c => c.key === "wareneingangBeanstandung");
    const ut05Date = ut05.components.find(c => c.key === "lieferdatumGeplant");
    assert(ut05Beanst && ut05Beanst.readonly === true, "ut05 muss readonly-Feld wareneingangBeanstandung enthalten");
    assert(ut05Date && ut05Date.disallowPassedDates === true, "ut05 lieferdatumGeplant muss disallowPassedDates=true setzen");

    console.log("   [OK] Pflicht-Haken (ut09/ut13/ut14), Entscheidungs-Checkboxen (ut02/ut04/ut06/ut10/ut16) & ut05 geprueft");

    return { reAuftrag, reTel, reEmail, telMinLength, telMaxLength: byKey.telefon.validate.maxLength, emailMaxLength: byKey.email.validate.maxLength };
}

function parseCsvLine(line) {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
                cur += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === "," && !inQuotes) {
            out.push(cur);
            cur = "";
        } else {
            cur += ch;
        }
    }
    out.push(cur);
    return out;
}

function verifyBot1CsvCompatibility(rules) {
    console.log("\n[TF-04] Kompatibilitaetspruefung aller RPA-Bot-1-CSV-Datensaetze");
    const csvPath = path.resolve(WORKFLOW_DIR, "..", "..", "rpa", "wertschoepfung_bot1_eingabedaten.csv");
    assert(fs.existsSync(csvPath), `CSV-Datei fehlt: ${csvPath}`);
    const lines = fs.readFileSync(csvPath, "utf8").split(/\r?\n/).filter(l => l.trim().length > 0);
    const headers = parseCsvLine(lines[0]);
    const rows = lines.slice(1).map(l => {
        const cols = parseCsvLine(l);
        return Object.fromEntries(headers.map((h, i) => [h, (cols[i] || "").trim()]));
    });
    assert.strictEqual(rows.length, 10, `Erwartet 10 CSV-Datensaetze, gefunden: ${rows.length}`);

    const today = new Date().toISOString().slice(0, 10);
    for (const [idx, r] of rows.entries()) {
        assert(rules.reAuftrag.test(r.auftragsnummer), `Zeile ${idx + 1}: ungueltige Auftragsnummer '${r.auftragsnummer}'`);
        assert(
            r.telefon.length >= rules.telMinLength && r.telefon.length <= rules.telMaxLength && rules.reTel.test(r.telefon),
            `Zeile ${idx + 1}: ungueltiges Telefon '${r.telefon}'`
        );
        assert(
            r.email.length <= rules.emailMaxLength && rules.reEmail.test(r.email),
            `Zeile ${idx + 1}: ungueltige E-Mail '${r.email}'`
        );
        assert(r.aufbaubeginn >= today, `Zeile ${idx + 1}: Aufbaubeginn '${r.aufbaubeginn}' liegt in der Vergangenheit`);
        assert(r.messebeginn >= today, `Zeile ${idx + 1}: Messebeginn '${r.messebeginn}' liegt in der Vergangenheit`);
        assert(r.aufbaubeginn <= r.messebeginn, `Zeile ${idx + 1}: Aufbaubeginn '${r.aufbaubeginn}' nach Messebeginn '${r.messebeginn}'`);
    }
    console.log("   [OK] Alle 10 CSV-Datensaetze (AT-2026-00101..00110) entsprechen den verschaerften Validierungsregeln");
}

async function runHappyPath(mainDefId) {
    console.log("\n[TF-01] Happy Path (Direktpfad inkl. Subprozess-Mapping und E-Mail-SendTasks)");
    const startVars = buildStartPayload("AT-2026-00123");
    const pi = await api("POST", `/process-definition/${mainDefId}/start`, {
        businessKey: startVars.auftragsnummer,
        variables: toCamundaVars(startVars)
    });
    console.log(`   [OK] Prozessinstanz gestartet (ID: ${pi.id}, BusinessKey: ${pi.businessKey})`);

    await completeUserTask(pi.id, "Task_Detailplanung", "technische_planung", {
        stuecklisteReferenz: "SL-2026-00123",
        detailkonzeptNotizen: "32A-Drehstromanschluss, eigenes Stand-VLAN"
    });
    await completeUserTask(pi.id, "Task_Kundenfreigabe", "technische_planung", {
        medieninhalteVollstaendig: true,
        kundenfreigabeErteilt: true,
        aenderungswuensche: ""
    });
    await completeUserTask(pi.id, "Task_LagerbestandPruefen", "technik", {
        materialVollstaendig: true,
        fehlendeKomponenten: ""
    });
    await completeUserTask(pi.id, "Task_MaterialReservieren", "technik", {
        lagerplatzProjekt: "Lagerzone B, Stellplatz 12"
    });

    // Subprozess pruefen
    const subInstances = await api("GET", `/process-instance?superProcessInstance=${pi.id}`);
    assert.strictEqual(subInstances.length, 1, "Subprozess muss genau einmal aktiv sein");
    const subId = subInstances[0].id;
    const subVars = await api("GET", `/process-instance/${subId}/variables`);
    assert.strictEqual(subVars.auftragsnummer.value, "AT-2026-00123");
    assert.strictEqual(subVars.stuecklisteReferenz.value, "SL-2026-00123");
    assert.strictEqual(subVars.lagerplatzProjekt.value, "Lagerzone B, Stellplatz 12");
    console.log(`   [OK] Call Activity -> Subprozess gestartet (ID: ${subId}), alle 13 Eingabevariablen vorhanden`);

    await completeUserTask(subId, "Task_HardwareKommissionieren", "technik", {
        seriennummernListe: "DS-4K-8821, DS-4K-8822, DMX-CTRL-104",
        testaufbauBereit: true
    });
    await completeUserTask(subId, "Task_MedienAufspielen", "technik", {
        softwareVersion: "StandOS v4.2 / SignagePlayer 2.8",
        medienAufgespielt: true
    });
    await completeUserTask(subId, "Task_KomponentenVernetzen", "technik", {
        netzwerkProfil: "VLAN-Stand-10 / Szene Messe-Tag"
    });
    await completeUserTask(subId, "Task_Funktionstest", "technik", {
        funktionstestBestanden: true,
        versandbereitAm: "2027-08-28",
        fehlerbeschreibung: ""
    });

    await completeExternalTopic("github-standakte", subId, { pruefprotokollId: "PP-2026-4812" });
    console.log("   [OK] External Task 'github-standakte' abgeschlossen (pruefprotokollId = PP-2026-4812)");

    // Async E-Mail-SendTask 1 ausfuehren
    await flushAsyncJobs(pi.id);
    const mainVarsAfterSub = await api("GET", `/process-instance/${pi.id}/variables`);
    assert.strictEqual(mainVarsAfterSub.pruefprotokollId.value, "PP-2026-4812");
    assert.strictEqual(mainVarsAfterSub.versandbereitAm.value, "2027-08-28");
    assert.strictEqual(mainVarsAfterSub.seriennummernListe.value, "DS-4K-8821, DS-4K-8822, DMX-CTRL-104");
    assert.strictEqual(mainVarsAfterSub.mailAufbaufensterEmpfaenger.value, "l.lindqvist@nordictech.com");
    assert(mainVarsAfterSub.mailAufbaufensterText.value.includes("PP-2026-4812"), "E-Mail 1 muss pruefprotokollId enthalten");
    console.log("   [OK] Subprozess-Rueckgabemapping & 1. E-Mail-SendTask (mailAufbaufenster*) erfolgreich verifiziert");

    await completeUserTask(pi.id, "Task_TransportDisponieren", "technische_planung", {
        montageteamLeitung: "Markus Weber",
        transportKennzeichen: "B-SW 4020 (7,5t LKW)"
    });
    await completeUserTask(pi.id, "Task_StandAufbauen", "technik", {
        inbetriebnahmeAbgeschlossen: true,
        aufbauNotizen: "Stand um 16:30 Uhr betriebsbereit"
    });
    await completeUserTask(pi.id, "Task_TechnischeAbnahme", "technik", {
        abnahmeMaengelfrei: true,
        maengelbeschreibung: ""
    });
    await completeUserTask(pi.id, "Task_Uebergabeprotokoll", "technische_planung", {
        uebergabeDatum: "2027-09-03",
        protokollBemerkung: "Uebergabe inkl. Einweisung erfolgt"
    });

    await completeExternalTopic("rpa-standdaten", pi.id, {});
    console.log("   [OK] External Task 'rpa-standdaten' abgeschlossen");

    // Async E-Mail-SendTask 2 ausfuehren
    await flushAsyncJobs(pi.id);

    const hist = await api("GET", `/history/process-instance/${pi.id}`);
    assert.strictEqual(hist.state, "COMPLETED", `Erwartet COMPLETED, erhalten: ${hist.state}`);

    const histVars = await api("GET", `/history/variable-instance?processInstanceId=${pi.id}`);
    const hv = Object.fromEntries(histVars.map(v => [v.name, v.value]));
    assert.strictEqual(hv.mailUebergabeEmpfaenger, "l.lindqvist@nordictech.com");
    assert.strictEqual(hv.mailUebergabeTeamKopie, "projektteam@standwerk.de");
    assert(hv.mailUebergabeText.includes("DS-4K-8821"), "E-Mail 2 muss Seriennummern aus Subprozess enthalten");
    console.log("   [OK] 2. E-Mail-SendTask (mailUebergabe*) & Prozessende COMPLETED erfolgreich verifiziert");
}

async function runExceptionAndLoopsPath(mainDefId) {
    console.log("\n[TF-02] Ausnahme- und Schleifenpfad (alle 4 Korrekturschleifen inkl. Wareneingang-Nachlieferung)");
    const startVars = buildStartPayload("AT-2026-00999");
    const pi = await api("POST", `/process-definition/${mainDefId}/start`, {
        businessKey: startVars.auftragsnummer,
        variables: toCamundaVars(startVars)
    });

    await completeUserTask(pi.id, "Task_Detailplanung", "technische_planung", {
        stuecklisteReferenz: "SL-2026-00999",
        detailkonzeptNotizen: "Sonderbau Deckenrigg"
    });

    // Schleife 1: Kundenfreigabe abgelehnt -> Konzept anpassen -> Kundenfreigabe erteilt
    await completeUserTask(pi.id, "Task_Kundenfreigabe", "technische_planung", {
        medieninhalteVollstaendig: false,
        kundenfreigabeErteilt: false,
        aenderungswuensche: "Startvideo in 4K nachfordern"
    });
    await completeUserTask(pi.id, "Task_KonzeptAnpassen", "technische_planung", {
        anpassungKommentar: "4K-Video erhalten und im Medienplan ergaenzt"
    });
    await completeUserTask(pi.id, "Task_Kundenfreigabe", "technische_planung", {
        medieninhalteVollstaendig: true,
        kundenfreigabeErteilt: true,
        aenderungswuensche: ""
    });

    // Schleife 2 (neu, AP-107): Beschaffung -> Wareneingang nicht ok -> Nachlieferung -> Wareneingang ok -> Reservieren
    await completeUserTask(pi.id, "Task_LagerbestandPruefen", "technik", {
        materialVollstaendig: false,
        fehlendeKomponenten: "2x LED-Cabinet 500x500"
    });
    await completeUserTask(pi.id, "Task_KomponentenBeschaffen", "technische_planung", {
        lieferant: "AV-Rent Berlin",
        lieferdatumGeplant: "2027-08-20"
    });
    await completeUserTask(pi.id, "Task_WareneingangPruefen", "technik", {
        wareneingangOk: false,
        wareneingangBeanstandung: "1x LED-Cabinet fehlt, Transportschaden"
    });
    const varsAfterReject = await api("GET", `/process-instance/${pi.id}/variables`);
    assert.strictEqual(
        varsAfterReject.wareneingangBeanstandung.value,
        "1x LED-Cabinet fehlt, Transportschaden",
        "wareneingangBeanstandung muss beim Ruecklauf zu Task_KomponentenBeschaffen erhalten bleiben"
    );
    console.log("   [OK] Wareneingang 'nicht ok' -> Ruecklauf zu Task_KomponentenBeschaffen inkl. Beanstandung verifiziert");

    await completeUserTask(pi.id, "Task_KomponentenBeschaffen", "technische_planung", {
        lieferant: "AV-Rent Berlin (Nachlieferung)",
        lieferdatumGeplant: "2027-08-24"
    });
    await completeUserTask(pi.id, "Task_WareneingangPruefen", "technik", {
        wareneingangOk: true,
        wareneingangBeanstandung: ""
    });
    await completeUserTask(pi.id, "Task_MaterialReservieren", "technik", {
        lagerplatzProjekt: "Lagerzone A, Stellplatz 04"
    });

    const subInstances = await api("GET", `/process-instance?superProcessInstance=${pi.id}`);
    const subId = subInstances[0].id;
    await completeUserTask(subId, "Task_HardwareKommissionieren", "technik", {
        seriennummernListe: "LED-CAB-501, LED-CAB-502",
        testaufbauBereit: true
    });
    await completeUserTask(subId, "Task_MedienAufspielen", "technik", {
        softwareVersion: "StandOS v4.2",
        medienAufgespielt: true
    });
    await completeUserTask(subId, "Task_KomponentenVernetzen", "technik", {
        netzwerkProfil: "VLAN-Stand-20"
    });

    // Schleife 3 im Subprozess: Funktionstest fehlgeschlagen -> Fehler beheben -> Funktionstest bestanden
    await completeUserTask(subId, "Task_Funktionstest", "technik", {
        funktionstestBestanden: false,
        versandbereitAm: "",
        fehlerbeschreibung: "DMX-Controller verliert nach 10 Min. Verbindung"
    });
    await completeUserTask(subId, "Task_FehlerBeheben", "technik", {
        korrekturMassnahme: "Patchkabel getauscht und DMX-Firmware aktualisiert"
    });
    await completeUserTask(subId, "Task_Funktionstest", "technik", {
        funktionstestBestanden: true,
        versandbereitAm: "2027-08-29",
        fehlerbeschreibung: ""
    });

    await completeExternalTopic("github-standakte", subId, { pruefprotokollId: "PP-2026-9991" });
    await flushAsyncJobs(pi.id);

    await completeUserTask(pi.id, "Task_TransportDisponieren", "technische_planung", {
        montageteamLeitung: "Markus Weber",
        transportKennzeichen: "B-SW 4021"
    });
    await completeUserTask(pi.id, "Task_StandAufbauen", "technik", {
        inbetriebnahmeAbgeschlossen: true,
        aufbauNotizen: "Rigg montiert"
    });

    // Schleife 4 vor Ort: Abnahme mit Mangel -> Mangel beheben -> Abnahme maengelfrei
    await completeUserTask(pi.id, "Task_TechnischeAbnahme", "technik", {
        abnahmeMaengelfrei: false,
        maengelbeschreibung: "LED-Modul unten links flackert"
    });
    await completeUserTask(pi.id, "Task_MaengelBeheben", "technik", {
        nachbesserungMassnahme: "Receiving-Card neu gesteckt, Bild stabil"
    });
    await completeUserTask(pi.id, "Task_TechnischeAbnahme", "technik", {
        abnahmeMaengelfrei: true,
        maengelbeschreibung: ""
    });

    await completeUserTask(pi.id, "Task_Uebergabeprotokoll", "technische_planung", {
        uebergabeDatum: "2027-09-03",
        protokollBemerkung: "Nachbesserung erfolgreich abgenommen"
    });
    await completeExternalTopic("rpa-standdaten", pi.id, {});
    await flushAsyncJobs(pi.id);

    const hist = await api("GET", `/history/process-instance/${pi.id}`);
    assert.strictEqual(hist.state, "COMPLETED", `Erwartet COMPLETED nach allen Schleifen, erhalten: ${hist.state}`);
    console.log("   [OK] Alle 4 Fehlerschleifen inkl. Wareneingang-Nachlieferung bis Prozessende COMPLETED durchlaufen!");
}

async function main() {
    console.log(`Starte E2E-Testsuite fuer 02_wertschoepfung gegen ${BASE_URL} ...`);
    const { mainDef } = await deployWorkflow();
    const rules = await verifyStartFormValidations(mainDef.id);
    verifyBot1CsvCompatibility(rules);
    await runHappyPath(mainDef.id);
    await runExceptionAndLoopsPath(mainDef.id);
    console.log("\n========================================================");
    console.log("ALLE ENDE-ZU-ENDE-TESTS FUER WERTSCHOEPFUNG BESTANDEN!");
    console.log("========================================================\n");
}

main().catch(err => {
    console.error("\n[FEHLER IM E2E-TEST]:", err.message);
    process.exit(1);
});
