Write-Host "=== Stopping College Project Hub Ecosystem ===" -ForegroundColor Cyan

$Ports = @(3000, 5175, 5174, 5173, 8000, 8080)
foreach ($Port in $Ports) {
  $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  foreach ($conn in $conns) {
    $procId = $conn.OwningProcess
    if ($procId -gt 0) {
      $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
      if ($proc) {
        Write-Host "Stopping $($proc.ProcessName) (PID $procId) on port $Port..." -ForegroundColor Yellow
        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
      }
    }
  }
}

Write-Host "All demo server ports (3000, 5173, 5174, 5175, 8000, 8080) have been stopped." -ForegroundColor Green
