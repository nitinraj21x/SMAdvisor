@echo off
echo Starting MSAdvisor...
echo.

echo Starting Backend (FastAPI)...
start "MSAdvisor Backend" cmd /k "cd backend && python run.py"

timeout /t 3 /nobreak > nul

echo Starting Frontend (React)...
start "MSAdvisor Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo MSAdvisor is starting up!
echo Backend: http://localhost:8000
echo Frontend: http://localhost:5173
echo.
pause