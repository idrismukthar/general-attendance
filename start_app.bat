@echo off
echo ==========================================
echo Starting TLMPS Attendance App...
echo ==========================================

echo [1/2] Starting Backend Server (Port 5000)...
start "TLMPS Backend" cmd /k "npx tsx server.ts"

echo [2/2] Starting Frontend Server (Port 5173)...
start "TLMPS Frontend" cmd /k "npm run dev"

echo.
echo Both servers have been launched in separate windows!
echo You can safely close this small black window now.
echo ==========================================
