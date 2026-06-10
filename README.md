# ClarityNote AI

ClarityNote AI is a clinical documentation prototype that turns a
doctor-patient conversation into AI-assisted clinical documentation. The current
backend generates a SOAP note, clinical insights, validation notes, and then
supports a doctor-finalized report.

The repository contains:

- A React 19 + Vite frontend for patient selection, microphone recording,
  transcription, and report generation.
- A FastAPI backend for patient management, transcription, multi-agent clinical
  generation, doctor finalization, session storage, and RAG.
- SQLite for patient, session, and consultation data.
- ChromaDB for historical patient memory and previous-session memory.
- Sarvam AI for speech-to-text with speaker diarization.
- Groq for extracting medical search terms.
- A local Ollama `medgemma:4b` model for SOAP, insight, and validation agents.

> This is a prototype, not a production medical system. Generated output must
> be reviewed by a qualified clinician and must not be treated as medical
> advice.

## Contents

1. [System Overview](#system-overview)
2. [What Is Done So Far](#what-is-done-so-far)
3. [Repository Structure](#repository-structure)
4. [Backend Setup](#backend-setup)
5. [Frontend Setup](#frontend-setup)
6. [End-to-End Flow](#end-to-end-flow)
7. [API Contract](#api-contract)
8. [Data and RAG Flow](#data-and-rag-flow)
9. [Database Model](#database-model)
10. [Frontend Notes](#frontend-notes)
11. [Known Gaps](#known-gaps)
12. [Troubleshooting](#troubleshooting)

## System Overview

```text
Browser (React + Vite)
        |
        | HTTP requests to http://127.0.0.1:8000
        v
FastAPI
  |-- patient routes -----------------> SQLite
  |-- /transcribe --------------------> Sarvam AI
  |-- /generate
  |     |-- keyword extraction --------> Groq
  |     |-- history retrieval ---------> ChromaDB
  |     |-- SOAP agent ----------------> Ollama / medgemma:4b
  |     |-- insight agent -------------> Ollama / medgemma:4b
  |     |-- validator agent -----------> Ollama / medgemma:4b
  |     |-- session persistence -------> SQLite + ChromaDB
  |
  |-- /finalize-report
        |-- doctor final report -------> SQLite
        |-- validated history ---------> ChromaDB
```

The frontend currently calls the backend through hard-coded Axios URLs. There
is no authentication, API client module, Vite proxy, or frontend environment
variable yet.

## What Is Done So Far

- FastAPI app with permissive CORS and automatic SQLite table creation.
- Patient create and lookup APIs.
- Audio transcription API using Sarvam AI speech-to-text with diarization.
- Multi-agent clinical pipeline:
  - Query builder extracts medical keywords with Groq.
  - RAG retrieves known history and previous clinical memory from ChromaDB.
  - SOAP agent generates current-visit SOAP notes with MedGemma.
  - Insight agent generates possible conditions, risk factors, suggested
    investigations, and clinical correlations.
  - Validator agent checks hallucinations, omissions, consistency, and safety.
- Consultation persistence in SQLite.
- Patient-specific session numbering.
- Generated SOAP summary storage in `session_{patient_id}` Chroma collection.
- Doctor finalization API for diagnosis, prescription, notes, and final report.
- Doctor-validated history storage in `history_{patient_id}` Chroma collection.
- Script-based PDF ingestion for historical reports.
- Basic upload endpoint that saves files under `backend/app/uploads`.
- React frontend workflow for selecting/creating a patient, recording audio,
  transcribing audio, editing conversation text, and requesting report
  generation.

## Repository Structure

Generated dependencies and runtime data are shown for context but should not
normally be edited.

```text
claritynote/
|-- README.md                         # Project-wide guide
|-- requirements.txt                  # Python dependency list, currently partial
|-- Patient ID.pdf                    # Sample medical PDF
|-- backend/
|   |-- .env                          # Local API keys; do not commit real secrets
|   |-- claritynote.db                # SQLite runtime database
|   |-- rebuild.py                    # Hard-coded PDF ingestion helper
|   |-- test_ingest.py                # Hard-coded ingestion test helper
|   |-- require.txt                   # Empty local requirements placeholder
|   |-- Patient ID*.pdf               # Sample historical reports
|   |-- sarvam_output/                # Downloaded Sarvam transcript JSON
|   |-- app/
|       |-- main.py                   # FastAPI app, CORS, routers
|       |-- database.py               # SQLAlchemy engine/session/Base
|       |-- agents/
|       |   |-- soap_agent.py         # SOAP note prompt and MedGemma call
|       |   |-- insight_agent.py      # Clinical insight prompt
|       |   |-- validator_agent.py    # Validation/safety prompt
|       |   |-- formatter_agent.py    # Doctor final report formatter
|       |-- models/
|       |   |-- patient.py            # Patient and unused Report models
|       |   |-- session.py            # Session model
|       |   |-- consultation.py       # Consultation model
|       |   |-- session_service.py    # Older unused duplicate service
|       |-- orchestrator/
|       |   |-- clinical_pipeline.py  # Query -> RAG -> SOAP -> insights -> validation
|       |-- rag/
|       |   |-- ingest.py             # Historical PDF chunking and embedding
|       |   |-- retriever.py          # History/session similarity search
|       |   |-- store_report.py       # Store generated SOAP memory
|       |   |-- store_history.py      # Store doctor-validated history
|       |-- routes/
|       |   |-- patient.py            # /patient/create, /patient/{id}
|       |   |-- transcribe.py         # /transcribe
|       |   |-- generate.py           # /generate
|       |   |-- finalize_report.py    # /finalize-report
|       |   |-- session.py            # /patient/{id}/sessions
|       |   |-- upload.py             # /upload
|       |-- services/
|       |   |-- groq_service.py       # Groq chat client
|       |   |-- medgemma_service.py   # Ollama medgemma:4b client
|       |   |-- query_builder.py      # Medical keyword extraction
|       |   |-- session_service.py    # Save consultation + Chroma memory
|       |   |-- finalize_report_service.py # Save final report + history
|       |   |-- sarvam_service.py     # Alternate Sarvam helper, currently unused
|       |   |-- soap_service.py       # Older SOAP flow, currently unused
|       |   |-- speaker_service.py    # Placeholder/unused speaker helper
|       |-- uploads/                  # Files saved by POST /upload
|       |-- chroma_db/                # Persistent vector database
|-- frontend/
|   |-- package.json                  # Scripts and JavaScript dependencies
|   |-- vite.config.js                # Vite React configuration
|   |-- index.html                    # Browser entry document
|   |-- src/
|       |-- main.jsx                  # React root
|       |-- App.jsx                   # Main workflow and API calls
|       |-- App.css                   # Workflow styles
|       |-- index.css                 # Global theme and layout
|       |-- components/
|           |-- PatientManagement.jsx # Patient search/create UI
|           |-- Header.jsx            # Empty placeholder
|           |-- InputSection.jsx      # Empty placeholder
|           |-- ResultCard.jsx        # Empty placeholder
|-- frontend/node_modules/            # Installed npm packages; generated
|-- venv/                             # Local Python environment; generated
|-- *.zip                             # Local source/archive snapshots
```

## Backend Setup

### Prerequisites

- Python 3.12 recommended.
- Ollama installed and running.
- Local model available:

```powershell
ollama pull medgemma:4b
```

- Valid Groq and Sarvam API keys.

### Environment Variables

Create or update `backend/.env`:

```dotenv
GROQ_API_KEY=your_groq_api_key
SARVAM_API_KEY=your_sarvam_api_key
```

Never expose these values through Vite variables or frontend code. Vite
variables are shipped to the browser.

### Python Dependencies

The root `requirements.txt` is incomplete compared with the active backend
imports. The backend also uses packages such as:

```text
sqlalchemy
groq
ollama
sarvamai
langchain-chroma
langchain-text-splitters
```

For a clean environment:

```powershell
py -3.12 -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install sqlalchemy groq ollama sarvamai langchain-chroma langchain-text-splitters
```

### Start FastAPI

Run from `backend/`. This matters because the SQLite path, upload path, and
Sarvam output path are relative.

```powershell
cd backend
..\venv\Scripts\Activate.ps1
uvicorn app.main:app --reload
```

Useful URLs:

| URL | Purpose |
| --- | --- |
| `http://127.0.0.1:8000/` | Status response |
| `http://127.0.0.1:8000/docs` | Swagger API explorer |
| `http://127.0.0.1:8000/redoc` | ReDoc API reference |
| `http://127.0.0.1:8000/openapi.json` | Generated OpenAPI schema |

## Frontend Setup

Run these commands from `frontend/`:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build in `frontend/dist/` |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build locally |

Frontend-only work still needs the backend running because there are no mocks
yet.

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL, normally:

```text
http://localhost:5173
```

## End-to-End Flow

1. Search for an existing patient by ID or create a new patient.
2. Start microphone recording. Recording is blocked until a patient is set.
3. Stop recording to create an in-memory `audio/webm` blob.
4. Choose Convert To Text.
5. The frontend sends multipart form data to `POST /transcribe`.
6. Sarvam returns transcript text, language, and diarized speaker entries.
7. The frontend formats speaker entries in the conversation textarea.
8. The user can edit the transcript.
9. Choose Generate Clinical Note.
10. The frontend sends patient ID and conversation to `POST /generate`.
11. The backend extracts keywords, retrieves RAG context, runs SOAP, insight,
    and validator agents, saves the consultation, and returns the generated
    sections.
12. Doctor finalization can be done through `POST /finalize-report` once doctor
    diagnosis, prescription, and notes are available.

## API Contract

Base URL during local development:

```text
http://127.0.0.1:8000
```

The backend currently enables permissive CORS for all origins, methods, and
headers.

### Health Check

```http
GET /
```

Response:

```json
{
  "status": "running"
}
```

### Create Patient

```http
POST /patient/create
Content-Type: application/json
```

Request:

```json
{
  "name": "Asha Rao",
  "age": 42,
  "gender": "Female",
  "phone": "9876543210"
}
```

Success-shaped response:

```json
{
  "success": true,
  "patient_id": "P1004",
  "message": "Patient Created Successfully"
}
```

Failure-shaped response:

```json
{
  "success": false,
  "message": "error details"
}
```

Notes:

- The backend accepts an untyped dictionary and directly accesses all four
  fields.
- IDs are generated as `P1001`, `P1002`, and so on.
- Failed operations can still return HTTP 200 with `success: false`.

### Find Patient

```http
GET /patient/{patient_id}
```

Found response:

```json
{
  "exists": true,
  "patient": {
    "patient_id": "P1001",
    "name": "Asha Rao",
    "age": 42,
    "gender": "Female",
    "phone": "9876543210"
  }
}
```

Not-found response:

```json
{
  "exists": false,
  "message": "Patient Not Found"
}
```

The not-found case currently returns HTTP 200, not HTTP 404.

### Transcribe Audio

```http
POST /transcribe
Content-Type: multipart/form-data
```

Form field:

| Field | Type | Current frontend value |
| --- | --- | --- |
| `file` | Audio file | `recording.webm` |

Success response:

```json
{
  "status": "success",
  "transcript": "Full transcript text",
  "language": "en-IN",
  "speakers": [
    {
      "speaker_id": 0,
      "transcript": "Speaker text"
    }
  ]
}
```

Current route settings:

- Sarvam model: `saaras:v3`
- Mode: `transcribe`
- Language code: `en-IN`
- Diarization: enabled
- Speaker count: `2`

Error response:

```json
{
  "status": "error",
  "message": "error details"
}
```

### Generate Clinical Output

```http
POST /generate
Content-Type: application/json
```

Request:

```json
{
  "patient_id": "P1001",
  "conversation": "Doctor: How are you feeling?\nPatient: I feel tired."
}
```

Current response:

```json
{
  "consultation_id": 1,
  "session_id": 1,
  "session_number": 1,
  "soap": "SOAP NOTE\n...",
  "insights": "1. Possible Conditions\n...",
  "validation": "Validation Status:\nPASS\n..."
}
```

This is a slow endpoint because it can perform:

1. A Groq request for medical keyword extraction.
2. Two Chroma similarity searches.
3. Three local Ollama/MedGemma generations.
4. SQLite writes.
5. A Chroma write for generated clinical memory.

### Finalize Report

```http
POST /finalize-report
Content-Type: application/json
```

Request:

```json
{
  "consultation_id": 1,
  "doctor_diagnosis": "Iron deficiency anemia",
  "doctor_prescription": "As prescribed by clinician",
  "doctor_notes": "Follow up after lab review."
}
```

Response:

```json
{
  "final_report": "CLARITYNOTE CLINICAL REPORT\n..."
}
```

This stores doctor fields in SQLite and stores doctor-validated history in
Chroma collection `history_{patient_id}`.

### List Patient Sessions

```http
GET /patient/{patient_id}/sessions
```

Intended behavior: return consultations for a patient, newest first.

Current route code attempts to return:

```json
[
  {
    "consultation_id": 7,
    "session_id": 12,
    "transcript": "Doctor: ...",
    "report": null,
    "created_at": "2026-06-05T08:30:00"
  }
]
```

Important: the route currently accesses `item.report`, but the current
`Consultation` model does not define a `report` column. This endpoint should be
updated to return `soap_note`, `ai_insights`, `validation`, and `final_report`.

### Upload File

```http
POST /upload
Content-Type: multipart/form-data
```

Form field:

| Field | Type |
| --- | --- |
| `file` | Any uploaded file |

Response:

```json
{
  "message": "uploaded",
  "filename": "report.pdf"
}
```

Important: this route only writes the file to `backend/app/uploads/`. It does
not call `ingest_pdf`, associate the upload with a patient, or add content to
ChromaDB.

## Data and RAG Flow

### Historical PDF Ingestion

`backend/app/rag/ingest.py`:

1. Loads a PDF with `PyPDFLoader`.
2. Splits text into chunks of 800 characters with 150-character overlap.
3. Adds `patient_id` and `source=historical_pdf` metadata.
4. Embeds chunks with `ncbi/MedCPT-Article-Encoder`.
5. Stores them in Chroma collection `history_{patient_id}`.

There is no active API route for PDF ingestion. The scripts `rebuild.py` and
`test_ingest.py` contain hard-coded PDF paths and patient IDs.

### Clinical Generation

`POST /generate` performs this sequence:

```text
conversation
  -> Groq extracts medical keywords
  -> MedCPT Query Encoder embeds the query
  -> retrieve history_{patient_id}
  -> retrieve session_{patient_id}
  -> SOAP agent generates current-visit SOAP note
  -> insight agent generates clinical insights
  -> validator agent checks generated output
  -> save session + consultation in SQLite
  -> store SOAP summary in session_{patient_id}
```

### Doctor Finalization

`POST /finalize-report` performs this sequence:

```text
consultation_id + doctor inputs
  -> load consultation from SQLite
  -> generate final report text
  -> store final_report and doctor fields in SQLite
  -> store doctor diagnosis/prescription/notes in history_{patient_id}
```

### Chroma Collections

| Collection | Content |
| --- | --- |
| `history_{patient_id}` | Historical PDFs and doctor-validated history |
| `session_{patient_id}` | Generated SOAP summaries from previous sessions |

Historical documents use `ncbi/MedCPT-Article-Encoder`; searches use the paired
`ncbi/MedCPT-Query-Encoder`.

## Database Model

SQLite is configured as:

```text
sqlite:///./claritynote.db
```

Because this path is relative, starting FastAPI from `backend/` points to
`backend/claritynote.db`.

### `patients`

| Column | Type | Notes |
| --- | --- | --- |
| `patient_id` | string | Primary key, generated as `P####` |
| `name` | string | No validation currently |
| `age` | integer | No range validation currently |
| `gender` | string | Free-form |
| `phone` | string | Free-form |
| `created_at` | datetime | UTC default |

### `sessions`

| Column | Type | Notes |
| --- | --- | --- |
| `session_id` | integer | Primary key |
| `patient_id` | string | Not declared as a foreign key |
| `created_at` | datetime | UTC default |

### `consultations`

| Column | Type | Notes |
| --- | --- | --- |
| `consultation_id` | integer | Primary key |
| `session_id` | integer | Not declared as a foreign key |
| `session_number` | integer | Patient-specific consultation count |
| `patient_id` | string | Patient association |
| `transcript` | text | Submitted conversation |
| `soap_note` | text | SOAP agent output |
| `ai_insights` | text | Insight agent output |
| `validation` | text | Validator agent output |
| `final_report` | text | Doctor-finalized report |
| `doctor_diagnosis` | text | Doctor-entered diagnosis |
| `doctor_prescription` | text | Doctor-entered prescription |
| `doctor_notes` | text | Doctor-entered notes |
| `created_at` | datetime | UTC default |

### `reports`

The `reports` table is defined in `models/patient.py`, but it is not used by
the active report-generation flow.

## Frontend Notes

### Main Files

- `frontend/src/App.jsx` owns most state and calls backend endpoints.
- `frontend/src/components/PatientManagement.jsx` handles patient search and
  create UI.
- `Header.jsx`, `InputSection.jsx`, and `ResultCard.jsx` are currently empty
  placeholders.

### Browser Recording

Audio recording uses:

- `navigator.mediaDevices.getUserMedia({ audio: true })`
- The browser `MediaRecorder` API
- A `webm` audio blob uploaded as `recording.webm`

Microphone access generally requires `localhost` or HTTPS.

### Backend Address

The backend URL is currently repeated in:

- `frontend/src/App.jsx`
- `frontend/src/components/PatientManagement.jsx`

Both use:

```js
http://127.0.0.1:8000
```

A recommended frontend refactor is to add an API module and use:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Then read it with `import.meta.env.VITE_API_BASE_URL`. Do not put secret API
keys in this file.

## Known Gaps

1. API URLs are hard-coded instead of using `VITE_API_BASE_URL`.
2. API errors often return HTTP 200 with an error object.
3. Patient request bodies are not validated by Pydantic.
4. The UI does not check every backend `success` or `status` field.
5. There are no request cancellation, timeout, retry, or progress mechanisms.
6. Recording tracks are not explicitly stopped after `MediaRecorder.stop()`.
7. Starting a new patient does not clear the previous transcript, recording, or
   report.
8. The frontend may still expect older `/generate` response fields in places;
   it should align with `soap`, `insights`, and `validation`.
9. `/patient/{patient_id}/sessions` is out of sync with the updated
   consultation model.
10. PDF upload and PDF ingestion are separate; upload does not update RAG.
11. There is no authentication or authorization, despite sensitive patient
    data.
12. CORS currently allows every origin and should be restricted for deployment.
13. The checked-in source tree contains local databases, vector data, sample
    medical documents, `.env`, dependency directories, and archives.
14. Initial embedding-model downloads can be large and make backend startup or
    first use slow.
15. Chroma retrieval should be tested for patients with no existing history or
    session collection.
16. `models/session_service.py` and `services/soap_service.py` appear to be
    older unused code paths.
17. `formatter_agent.py` contains display text from a previous encoding pass;
    the final report footer should be cleaned up before production use.

## Recommended Frontend Improvements

Suggested implementation order:

1. Add `src/api/client.js` with an Axios instance and configurable base URL.
2. Align frontend handling with the current `/generate` response shape.
3. Split `App.jsx` into patient, recorder, transcript, and report components.
4. Replace `alert()` with inline success/error states.
5. Validate patient fields before submission.
6. Add disabled states to prevent duplicate requests.
7. Stop every microphone stream track when recording finishes.
8. Add a session-history panel after fixing
   `GET /patient/{patient_id}/sessions`.
9. Add mock API responses or Mock Service Worker for backend-independent UI
   development.

## Troubleshooting

### Frontend Says `Backend Error`

- Confirm FastAPI is running on `http://127.0.0.1:8000`.
- Open `/docs` and try the endpoint directly.
- Check that Ollama is running and `medgemma:4b` is installed.
- Check backend logs for Groq, Chroma, embedding-model, or Ollama errors.

### Transcription Fails

- Confirm `SARVAM_API_KEY` is set in `backend/.env`.
- Confirm the browser granted microphone permission.
- Check the browser generated a non-empty `audioBlob`.
- Inspect the JSON body even when the HTTP status is 200; it may contain
  `{"status":"error"}`.
- The backend recreates one shared `sarvam_output/` directory per request, so
  concurrent transcription can conflict.

### Report Generation Fails On A New Patient

- The patient may not have a historical Chroma collection yet.
- Ingest a PDF for that patient or make retrieval tolerant of empty collections.
- Confirm `GROQ_API_KEY` is valid.
- Confirm the Ollama service is reachable.

### A Different SQLite File Appears

Start the backend from `backend/`. The database URL is relative to the process
working directory.

### PowerShell Blocks Virtual Environment Activation

For the current shell session:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
```

### Production Build Check

```powershell
cd frontend
npm run lint
npm run build
```

The production frontend still expects the backend at
`http://127.0.0.1:8000` until the API base URL is made configurable.
