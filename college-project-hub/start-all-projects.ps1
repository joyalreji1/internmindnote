$ErrorActionPreference = "Continue"
$Root = "C:\Users\IRFAN\.gemini\antigravity\scratch"
$PortableJava = "C:\Users\IRFAN\.gemini\antigravity\brain\9ccd684a-de0a-4158-a9ff-e1e89deaf639\scratch\tools\jdk21\jdk-21.0.13.1+2\bin\java.exe"

$JavaExe = if (Get-Command java -ErrorAction SilentlyContinue) { "java" } elseif (Test-Path $PortableJava) { $PortableJava } else { "java" }

function Test-PortInUse($Port) {
  return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1)
}

Write-Host "=== College Project Hub — Ordered Startup ===" -ForegroundColor Cyan

# Step 1: Start Backends First
if (-not (Test-PortInUse 8080)) {
  Write-Host "[1/6] Starting InternDesk Spring Boot Backend (:8080, H2 profile)..." -ForegroundColor Yellow
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\INTERNDESK\backend'; & '$JavaExe' -jar target\intern-desk-backend-1.0.0.jar --spring.profiles.active=h2"
} else {
  Write-Host "[1/6] Port 8080 already listening (InternDesk Backend)." -ForegroundColor Green
}

if (-not (Test-PortInUse 8000)) {
  Write-Host "[2/6] Starting KTU MINDMAP AI FastAPI Backend (:8000)..." -ForegroundColor Yellow
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\ktu-mindmap-ai\backend'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
} else {
  Write-Host "[2/6] Port 8000 already listening (KTU MINDMAP AI Backend)." -ForegroundColor Green
}

Start-Sleep -Seconds 3

# Step 2: Start Individual Project Frontends
if (-not (Test-PortInUse 5173)) {
  Write-Host "[3/6] Starting InternDesk Frontend (:5173)..." -ForegroundColor Yellow
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\INTERNDESK\frontend'; npx vite --port 5173 --strictPort"
} else {
  Write-Host "[3/6] Port 5173 already listening (InternDesk Frontend)." -ForegroundColor Green
}

if (-not (Test-PortInUse 5174)) {
  Write-Host "[4/6] Starting KTU Student Academic Manager (:5174)..." -ForegroundColor Yellow
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\ktu-student-manager'; npx vite --port 5174 --strictPort"
} else {
  Write-Host "[4/6] Port 5174 already listening (KTU Student Academic Manager)." -ForegroundColor Green
}

if (-not (Test-PortInUse 5175)) {
  Write-Host "[5/6] Starting KTU MINDMAP AI Frontend (:5175)..." -ForegroundColor Yellow
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\ktu-mindmap-ai\frontend'; npx vite --port 5175 --strictPort"
} else {
  Write-Host "[5/6] Port 5175 already listening (KTU MINDMAP AI Frontend)." -ForegroundColor Green
}

# Step 3: Start College Project Hub
if (-not (Test-PortInUse 3000)) {
  Write-Host "[6/6] Starting College Project Hub (:3000)..." -ForegroundColor Yellow
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\college-project-hub'; npx vite --port 3000 --strictPort"
} else {
  Write-Host "[6/6] Port 3000 already listening (College Project Hub)." -ForegroundColor Green
}

Write-Host "`nAll services ready. Open http://localhost:3000/ in your browser." -ForegroundColor Green
