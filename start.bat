@echo off
setlocal
set "ROOT=%~dp0"
cd /d "%ROOT%"

where java >nul 2>nul
if errorlevel 1 (
  echo Java 17 or newer is required. Install a JDK, then run this file again.
  pause
  exit /b 1
)
where mvn >nul 2>nul
if errorlevel 1 (
  echo Apache Maven is required. Install Maven and add mvn to PATH.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js and npm are required. Install Node.js, then run this file again.
  pause
  exit /b 1
)

if not exist "frontend\node_modules" (
  echo Installing frontend dependencies...
  call npm --prefix frontend install
  if errorlevel 1 (
    echo npm install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

echo Starting the Java API on port 8787...
start "Orbit Planner API" cmd /k "cd /d ""%ROOT%"" && mvn -f backend\pom.xml spring-boot:run"
echo Waiting for the Java API and SQLite database to become ready...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$deadline=(Get-Date).AddSeconds(120); do { try { $r=Invoke-RestMethod -Uri 'http://127.0.0.1:8787/api/health' -TimeoutSec 2; if ($r.status -eq 'ok') { exit 0 } } catch {}; Start-Sleep -Seconds 2 } while ((Get-Date) -lt $deadline); exit 1"
if errorlevel 1 (
  echo.
  echo ERROR: The Java API did not become ready within 2 minutes.
  echo Check the "Orbit Planner API" terminal for the Maven or Spring Boot error.
  echo The frontend was not started because sign-in would fail without the API.
  pause
  exit /b 1
)

echo Java API is ready. Starting the React frontend...
start "Orbit Planner Web" cmd /k "cd /d ""%ROOT%frontend"" && npm run dev"
echo.
echo Open http://127.0.0.1:5173
 echo API health check: http://127.0.0.1:8787/api/health
 echo Keep both terminal windows open while using the application.
