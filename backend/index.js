const express = require('express')
const bodyParser = require('body-parser')
const qr = require("qrcode");
const axios = require('axios');
const cors=require("cors")
const app = express()

app.use(cors())
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json())

var issuedVC=null;
var connectionID = null;
var schema_id=null;
var issuer_did=null
var credential_definition_id = null;

// login_id (pres_ex_id) -> { status, connection_id, revealed, error, updated_at }
var loginChallenges = {};

function pickFaberCredDefId(credDefIds) {
    const ids = credDefIds || [];
    return (
        ids.find((id) => String(id).includes("degree_schema")) ||
        ids.find((id) => String(id).includes("student_id_schema")) ||
        ids.find(
            (id) =>
                String(id).includes("faber.agent") &&
                !String(id).includes("production_")
        ) ||
        ids.find((id) => !String(id).includes("production_")) ||
        ids[0] ||
        null
    );
}

async function ensureConnectionId() {
    if (connectionID) return connectionID;
    const resp2 = await axios.get("http://localhost:8021/connections");
    const connections = resp2.data.results || [];
    const completed = connections.filter(
        (c) => c.state === "active" || c.rfc23_state === "completed"
    );
    const pool = completed.length ? completed : connections;
    if (pool.length > 0) {
        connectionID = pool[pool.length - 1].connection_id;
        console.log("connection id updated:", connectionID);
    }
    return connectionID;
}

function extractRevealedAttrs(body) {
    const revealed = {};

    // Indy present-proof v1-style nested under presentation
    const indyRevealed =
        body?.presentation?.requested_proof?.revealed_attrs ||
        body?.by_format?.pres?.indy?.requested_proof?.revealed_attrs ||
        body?.by_format?.pres?.anoncreds?.requested_proof?.revealed_attrs ||
        null;

    if (indyRevealed && typeof indyRevealed === "object") {
        for (const [key, val] of Object.entries(indyRevealed)) {
            revealed[key] = val?.raw ?? val?.value ?? val;
        }
    }

    return revealed;
}

function updateLoginFromWebhook(body) {
    const presExId = body?.pres_ex_id || body?.presentation_exchange_id;
    if (!presExId) return;

    if (!loginChallenges[presExId]) {
        loginChallenges[presExId] = {
            status: "pending",
            connection_id: body.connection_id || null,
            revealed: {},
            error: null,
            updated_at: Date.now(),
        };
    }

    const challenge = loginChallenges[presExId];
    challenge.connection_id = body.connection_id || challenge.connection_id;
    challenge.updated_at = Date.now();
    challenge.state = body.state || challenge.state;

    if (body.state === "presentation_received" || body.state === "verified" || body.state === "done") {
        const revealed = extractRevealedAttrs(body);
        if (Object.keys(revealed).length) {
            challenge.revealed = revealed;
        }
    }

    const verifiedFlag =
        body.verified === true ||
        body.verified === "true" ||
        body.state === "verified" ||
        (body.state === "done" && body.verified !== false && body.verified !== "false");

    if (verifiedFlag) {
        challenge.status = "verified";
        console.log("=========== Login proof verified ===========", presExId);
        console.log("Revealed attrs:", challenge.revealed);
    } else if (body.state === "abandoned" || body.state === "error") {
        challenge.status = "failed";
        challenge.error = body.error_msg || body.state;
    }
}

async function loadFaberCredDefId() {
    const resp = await axios.get(
        "http://127.0.0.1:8021/credential-definitions/created"
    );
    const ids = resp.data.credential_definition_ids || [];
    console.log("Available credential definitions:", ids);
    const chosen = pickFaberCredDefId(ids);
    if (!chosen) {
        throw new Error("No credential definition found on Faber agent");
    }
    credential_definition_id = chosen;
    console.log("Using credential definition id:", credential_definition_id);
    return credential_definition_id;
}

app.get("/createdid", async (req, res) => {
    try {
        var did= await axios.get("http://localhost:8021/wallet/did")
        issuer_did=did.data.results[0].did
        var schema= await axios.get("http://localhost:8021/schemas/created")
        schema_id=schema.data.schema_ids[0]

        await loadFaberCredDefId();

        if (connectionID==null){
            const resp2 = await axios.get('http://localhost:8021/connections')
            const connections = resp2.data.results || []
            if (connections.length > 0) {
                connectionID=connections[connections.length-1].connection_id
                console.log("connection id updated")
            }
        }
        console.log("Necessary data updated")
        res.json({
            message: "updated",
            issuer_did: issuer_did,
            schema_id: schema_id,
            credential_definition_id: credential_definition_id,
            connection_id: connectionID
        })

    } catch (error) {
        console.error("Error:", error.response?.data || error.message);
        res.status(500).json({
            error: error.response?.data || error.message
        });
    }
});

app.get('/newConnection', async (req, res) => {
    try {
        
        const resp = await axios.post('http://localhost:8021/out-of-band/create-invitation', {"handshake_protocols": [
    "https://didcomm.org/didexchange/1.0"
  ]})
  
  if (resp) {
    

    console.log("create invitation data", resp.data	)
    const inviteURL = JSON.stringify(resp.data['invitation_url'], null, 4);
    qr.toDataURL(inviteURL, (err, src) => {
        // passing the data to invitation.ejs page to show QR Code
        console.log({src})
        res.json( { img:src, conn_id:connectionID});
    });
}
else{
    console.log("Error getting invitation response.")
}
    console.log("connectionId is: " , connectionID)
        
    } catch (err) {
        console.log("Filed to generate invitation")
        console.error( err )
    }
})

app.post("/webhooks", (req, res, next) => {
    try {
        console.log("==================== webhook data ==================")
        console.log(req.body)
        console.log("==================== webhook data ==================")
        const conID = req.body['connection_id']
        const conStatus = req.body['rfc23_state']
        if(conID){
            // Connection complete
            if(conStatus === "completed"){
                console.log("=========== Connected Successful ============")
                connectionID= conID
            }
            // Credential accepted by user from mobile
            if(req.body['state'] === 'credential_acked'){
                console.log("=========== Credential acknowledged by user ============")
            }
            // Proof request approved by user from mobile
            if(req.body.state === "presentation_received"){
                const revealed_role = req.body?.presentation?.requested_proof?.revealed_attrs['vc_role']?.raw ?? undefined
                console.log("=========== Role Proved ===========")
                retrievedAttribute = revealed_role
            }
        }

        // Present-proof v2 login tracking
        if (req.body?.pres_ex_id || req.body?.presentation_exchange_id) {
            updateLoginFromWebhook(req.body)
        }

        res.writeHead(200, {'Content-Type': 'text/plain'});
        res.end('Event Receied\n');
    } catch ( err ) {
        console.error( err )
        res.writeHead(200, {'Content-Type': 'text/plain'});
        res.end('Event Receied\n');
    }
})

// Offer an AnonCreds Student ID credential
app.post('/offerCredential', async function(req,res) {
    try {
        console.log(req.body)

        const student_name = req.body.student_name
        const student_id = req.body.student_id
        const department = req.body.department
        const email = req.body.email

        if (!student_name || !student_id || !department || !email) {
            return res.status(400).json({
                error: "student_name, student_id, department, and email are required"
            })
        }

        console.log("Starting AnonCreds credential issuance");

        // Always refresh to Faber's operable cred def (skip broken production_*)
        await loadFaberCredDefId();

        if (!connectionID) {
            return res.status(400).json({
                error: "No active connection. Connect a wallet first."
            })
        }

        if (!credential_definition_id) {
            return res.status(500).json({
                error: "No operable credential definition found on Faber agent."
            })
        }

        const credentialData = {
            "auto_remove": true,
            "comment": "Student ID credential offer",
            "connection_id": connectionID,
            "credential_preview": {
                "@type": "https://didcomm.org/issue-credential/2.0/credential-preview",
                "attributes": [
                    { "name": "student_name", "value": String(student_name) },
                    { "name": "student_id", "value": String(student_id) },
                    { "name": "department", "value": String(department) },
                    { "name": "email", "value": String(email) }
                ]
            },
            "filter": {
                "indy": {
                    "cred_def_id": credential_definition_id
                }
            },
            "trace": true
        }

        console.log("Offering with cred_def_id:", credential_definition_id);

        const result = await axios.post('http://127.0.0.1:8021/issue-credential-2.0/send', credentialData)
        console.log("Credential offer sent successfully!", result.data?.cred_ex_id)
        res.json({
            message: "successful",
            connection_id: connectionID,
            credential_definition_id: credential_definition_id,
            cred_ex_id: result.data?.cred_ex_id
        })

    } catch ( err ) {
        console.log("Error in offerCredential:", err.response?.data || err.message)
        res.status(500).json({error: err.response?.data || err.message})
    }
});

// Start VC login: send AnonCreds/Indy proof request to connected wallet
app.post('/auth/login/start', async function(req, res) {
    try {
        await ensureConnectionId();
        if (!connectionID) {
            return res.status(400).json({
                error: "No active connection. Connect a wallet first."
            });
        }

        await loadFaberCredDefId();

        // Prefer schema_id restriction so any matching Student ID cred def works
        let schemaId = schema_id;
        if (!schemaId) {
            const schemas = await axios.get("http://127.0.0.1:8021/schemas/created");
            schemaId = (schemas.data.schema_ids || [])[0] || null;
            schema_id = schemaId;
        }

        const restrictions = [];
        if (schemaId) {
            restrictions.push({ schema_id: schemaId });
        } else if (credential_definition_id) {
            restrictions.push({ cred_def_id: credential_definition_id });
        }

        // Match attributes currently issued by /offerCredential
        const requestedAttrs = ["student_name", "student_id", "department", "email"];
        const requested_attributes = {};
        for (const attr of requestedAttrs) {
            const item = {
                name: attr,
                restrictions: restrictions.length ? restrictions : undefined,
            };
            if (!item.restrictions) delete item.restrictions;
            requested_attributes[`attr_${attr}`] = item;
        }

        const proofRequest = {
            name: "Student Portal Login",
            version: "1.0",
            requested_attributes,
            requested_predicates: {},
        };

        const payload = {
            connection_id: connectionID,
            comment: "Login with Student ID credential",
            auto_verify: true,
            presentation_request: {
                indy: proofRequest,
            },
            trace: false,
        };

        console.log("[login/start] Sending proof request on connection", connectionID);
        console.log("[login/start] Proof request:", JSON.stringify(proofRequest, null, 2));

        const result = await axios.post(
            "http://127.0.0.1:8021/present-proof-2.0/send-request",
            payload
        );

        const presExId = result.data?.pres_ex_id;
        if (!presExId) {
            return res.status(500).json({
                error: "ACA-Py did not return pres_ex_id",
                response: result.data,
            });
        }

        loginChallenges[presExId] = {
            status: "pending",
            connection_id: connectionID,
            credential_definition_id: credential_definition_id,
            schema_id: schemaId,
            revealed: {},
            error: null,
            updated_at: Date.now(),
            acapy_state: result.data?.state || "request-sent",
        };

        res.json({
            login_id: presExId,
            status: "pending",
            connection_id: connectionID,
            credential_definition_id: credential_definition_id,
            schema_id: schemaId,
            message: "Proof request sent. Approve it in the wallet, then poll /auth/login/status/:login_id",
        });
    } catch (err) {
        console.error("[login/start] Error:", err.response?.data || err.message);
        res.status(500).json({ error: err.response?.data || err.message });
    }
});
// Poll login proof status
app.get('/auth/login/status/:login_id', async function(req, res) {
    try {
        const loginId = req.params.login_id;
        let challenge = loginChallenges[loginId];

        // Refresh from ACA-Py if we don't have verified yet
        if (!challenge || challenge.status === "pending") {
            try {
                const record = await axios.get(
                    `http://127.0.0.1:8021/present-proof-2.0/records/${loginId}`
                );
                const body = record.data;
                updateLoginFromWebhook(body);
                challenge = loginChallenges[loginId];
            } catch (e) {
                // record may not exist yet
            }
        }

        if (!challenge) {
            return res.status(404).json({ error: "Unknown login_id" });
        }

        res.json({
            login_id: loginId,
            status: challenge.status,
            connection_id: challenge.connection_id,
            revealed: challenge.revealed,
            error: challenge.error,
            acapy_state: challenge.acapy_state || challenge.state,
        });
    } catch (err) {
        console.error("[login/status] Error:", err.response?.data || err.message);
        res.status(500).json({ error: err.response?.data || err.message });
    }
});





app.listen(9999, () => {
    console.log('Server up at 9999')
})


  