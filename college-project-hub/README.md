# College Project Hub

Unified integration gateway bringing together three independent college projects under a single dashboard (`http://localhost:3000`) without modifying any of the original applications.

## Integrated Projects

1. **InternDesk** — `http://localhost:5173` (Spring Boot API on `:8080`)
2. **KTU Student Academic Manager** — `http://localhost:5174` (Local-first IndexedDB/OPFS)
3. **KTU MINDMAP AI** — `http://localhost:5175` (FastAPI API on `:8000`)

## Running Locally

```bash
npm install
npm run dev
```

Or launch all services together using:
```powershell
.\start-all-projects.ps1
```
