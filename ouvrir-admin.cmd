@echo off
cd /d "%~dp0"
title MARSA SMART - ne pas fermer cette fenetre
call npm run local -- --ouvrir
pause
