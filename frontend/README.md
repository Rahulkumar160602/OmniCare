# ClarityNote Frontend

This directory contains the React 19 + Vite client for ClarityNote AI.

For the complete frontend onboarding guide, architecture, API contracts,
repository map, browser requirements, and known integration limitations, see
the project [README](../README.md).

## Start locally

Start the FastAPI backend first from the repository's `backend/` directory.
Then run:

```powershell
npm install
npm run dev
```

The Vite app normally opens at `http://localhost:5173` and currently expects
the API at `http://127.0.0.1:8000`.

## Commands

```powershell
npm run dev
npm run lint
npm run build
npm run preview
```

The active frontend code is in:

- `src/App.jsx`: recording, transcription, and report-generation workflow.
- `src/components/PatientManagement.jsx`: patient search and creation.
- `src/App.css` and `src/index.css`: current application styling.
