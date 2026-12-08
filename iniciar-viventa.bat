@echo off
cd /d "%~dp0"
title Viventa - servidor local

if not exist ".env.local" (
  echo Falta el archivo .env.local con las claves de Supabase.
  goto error
)

if not exist "node_modules" (
  echo Instalando por primera vez. Puede tardar unos minutos...
  call npm.cmd ci
  if errorlevel 1 goto error
)

echo Iniciando Viventa. El navegador se abrira solo en unos segundos.
echo Para apagar la web, apreta Ctrl + C y responde S.
echo.
start "" /min cmd /c "timeout /t 6 /nobreak >nul && start http://localhost:3000"
call npm.cmd run dev
goto fin

:error
echo.
echo Algo fallo. Revisa el mensaje de arriba.

:fin
pause
