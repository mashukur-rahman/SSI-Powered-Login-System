# University Portal Controller

A Next.js + Express controller that works with an **ACA-Py Faber** agent and a mobile **BC Wallet** (Bifold) to:

1. Connect a student wallet  
2. Issue a **Student ID** AnonCreds credential (`student_name`, `student_id`, `department`, `email`)  
3. Log the student in with a **proof presentation** over the existing DIDComm connection  
4. Show protected **Dashboard** and **Profile** pages, with logout  

This README walks through setting up ACA-Py, the wallet, ngrok tunnels, and this Controller.

---

## Architecture (local demo)

| Component | Role | Typical port |
|-----------|------|--------------|
| ACA-Py Faber agent | Issuer / verifier (DIDComm) | Admin `8021`, endpoint `8020` |
| Controller backend | Express API + webhooks | `9999` |
| Controller frontend | Next.js UI | `3000` |
| BC Wallet (phone) | Holder | — |
| ngrok | Public HTTPS tunnels for agent endpoint + controller webhooks | — |
| BCovrin Test ledger | Public Indy test ledger | `https://test.bcovrin.vonx.io` |

---

## Prerequisites

- Docker  
- Node.js **20+** (for the Controller frontend/backend)  
- [ngrok](https://ngrok.com/) account + CLI (`ngrok config add-authtoken …`)  
- Android phone with Google Play Store  
- Git  

---

## 1. Clone and prepare the ACA-Py Faber demo

```bash
git clone https://github.com/openwallet-foundation/acapy.git
cd acapy/demo
```

### Change the Faber schema attributes

Edit `demo/runners/faber.py`. Find where the schema is defined (near agent startup):

**Default (stock demo):**

```python
faber_schema_name = "degree schema"
faber_schema_attrs = [
    "name",
    "date",
    "degree",
    "birthdate_dateint",
    "timestamp",
]
```

**Change it to the Student ID attributes used by this Controller:**

```python
faber_schema_name = "degree schema"
faber_schema_attrs = [
    "student_name",
    "student_id",
    "department",
    "email",
]
```

> **Note:** Keep the name `"degree schema"` if you want to match this project’s current setup, or rename it (for example `"student id schema"`) if the old schema is already published on the ledger under the same name/version. Schema attributes must match what `/offerCredential` and `/auth/login/start` request in the Controller.

You do **not** need to run the Alice agent for this project — the mobile wallet replaces Alice.

---

## 2. Install BC Wallet (Bifold)

On an Android phone:

1. Open the **Google Play Store**  
2. Search for **BC Wallet** (Government of British Columbia — a Bifold-based wallet)  
3. Install it and complete the first-run setup  
4. Ensure the phone can reach the internet (same network as your machine is not required if ngrok is used correctly)

BC Wallet will scan invitation QR codes from the portal and receive credentials / proof requests over DIDComm.

---

## 3. Expose services with ngrok

You need **two** tunnels while the demo runs.

### Tunnel A — Faber agent public endpoint (DIDComm)

Faber’s HTTP endpoint is typically port **8020**. Mobile wallets must reach this URL.

```bash
ngrok http 8020
```

Copy the HTTPS URL, e.g. `https://abcd-12-34-56-78.ngrok-free.app`.  
This becomes `AGENT_ENDPOINT`.

### Tunnel B — Controller webhooks

The Express controller listens on **9999**. ACA-Py must POST events here (connections, credentials, proofs).

```bash
ngrok http 9999
```

Copy that HTTPS URL, e.g. `https://wxyz-87-65-43-21.ngrok-free.app`.  
Set webhook target to:

```text
https://wxyz-87-65-43-21.ngrok-free.app/webhooks
```

> Free ngrok URLs change every time you restart ngrok. Update `AGENT_ENDPOINT` / `WEBHOOK_TARGET` and **restart Faber** after each change. Also accept the ngrok browser interstitial if your wallet or agent hits a new free URL for the first time.

---

## 4. Start the Faber agent

From `acapy/demo`, with both ngrok tunnels already running:

```bash
cd acapy/demo

LEDGER_URL=https://test.bcovrin.vonx.io \
AGENT_ENDPOINT=https://<YOUR-AGENT-NGROK-URL> \
WEBHOOK_TARGET=https://<YOUR-CONTROLLER-NGROK-URL>/webhooks \
./run_demo faber
```

Replace the placeholders with your real ngrok HTTPS URLs (no trailing slash on `AGENT_ENDPOINT`).

What this does:

- Starts Faber against the **BCovrin Test** ledger  
- Publishes the Student ID schema + credential definition  
- Listens on admin API `http://localhost:8021` (used by the Controller)  
- Advertises `AGENT_ENDPOINT` so the phone can talk to Faber  
- Sends webhooks to your Controller via `WEBHOOK_TARGET`

Leave this terminal open. You should see Faber’s interactive menu; you can ignore Alice-style prompts — the Controller drives issuance and login.

---

## 5. Run the Controller backend

In a new terminal:

```bash
cd Controller/backend
npm install
node index.js
```

You should see:

```text
Server up at 9999
```

Confirm ngrok tunnel B is still forwarding to `9999`.

Useful endpoints:

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/newConnection` | OOB invitation + QR image |
| `GET` | `/createdid` | Load issuer DID / schema / cred def |
| `POST` | `/offerCredential` | Issue Student ID to connected wallet |
| `POST` | `/auth/login/start` | Send proof request on active connection |
| `GET` | `/auth/login/status/:login_id` | Poll login verification |
| `POST` | `/webhooks` | ACA-Py events |

---

## 6. Run the Controller frontend

In another terminal:

```bash
cd Controller/frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional: if the backend is not on `localhost:9999`, create `frontend/.env.local`:

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:9999
```

---

## 7. End-to-end demo flow

1. **Connect** → open `/connect` → generate QR → scan with **BC Wallet**  
   - Wait until the backend logs a completed connection (webhook).  
2. **Issue** → open `/issue` → run Create DID / setup once → fill student fields → offer credential  
   - Accept the credential in BC Wallet.  
3. **Login** → open `/login` → **Login with wallet**  
   - Approve the proof request in BC Wallet.  
   - Portal polls until verified, then redirects to `/dashboard`.  
4. Open **Profile**, then **Logout**.

---

## Suggested startup order

1. Start both **ngrok** tunnels (`8020` and `9999`)  
2. Start **Faber** with `LEDGER_URL`, `AGENT_ENDPOINT`, `WEBHOOK_TARGET`  
3. Start **Controller backend** (`node index.js`)  
4. Start **Controller frontend** (`npm run dev`)  
5. Use **BC Wallet** + the portal UI  

---

## Troubleshooting

| Symptom | What to check |
|---------|----------------|
| Wallet cannot connect / QR fails | `AGENT_ENDPOINT` must be the **current** ngrok URL for port `8020`; restart Faber after ngrok restarts |
| Connection never “completes” in the portal | Controller webhook ngrok for `9999`; `WEBHOOK_TARGET=…/webhooks`; backend running |
| Offer / proof not received | Same active connection; phone online; Faber admin at `8021` reachable from backend |
| Attribute / cred def errors | `faber.py` schema attrs must be `student_name`, `student_id`, `department`, `email` |
| `Unexpected token '<'` from frontend | Backend not running or old process without latest routes — restart `node index.js` |
| Ledger timeouts | BCovrin Test can be slow or down; retry later |

---

## Project layout

```text
Controller/
├── README.md          ← this file
├── backend/           ← Express API (port 9999)
│   └── index.js
└── frontend/          ← Next.js UI (port 3000)
    └── src/
```

ACA-Py itself lives in a separate clone (`acapy/`), not inside this Controller repo.
