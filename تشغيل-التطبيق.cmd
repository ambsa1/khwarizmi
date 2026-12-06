@echo off
chcp 65001 >nul
rem Starts the NEW app (folder app) and opens the grade 2 maths path. Close this window to stop it.
cd /d "%~dp0app"
echo Khwarizmi: starting the app...
npx vite --host 127.0.0.1 --port 5190 --strictPort --open "/?demo=guest&grade=2&screen=cbook"
pause
