@echo off
chcp 65001 >nul
title VOLTE - serveur de jeu
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js n'est pas installe sur ce PC. Installation en cours avec winget...
  winget install -e --id OpenJS.NodeJS.LTS
  echo.
  echo Installation terminee. Ferme cette fenetre et relance Lancer-VOLTE.bat
  pause
  exit /b
)
node server.js
pause
