@echo off
cd /d "%~dp0dist"
where python >nul 2>nul
if %errorlevel% equ 0 (
 echo Open http://127.0.0.1:8000 in your browser. Close this window to stop.
 python -m http.server 8000 --bind 127.0.0.1
) else (
 where py >nul 2>nul
 if errorlevel 1 (
  echo Python not found. Use npm ci and npm run dev from the project root.
  pause
 ) else (
  echo Open http://127.0.0.1:8000 in your browser. Close this window to stop.
  py -m http.server 8000 --bind 127.0.0.1
 )
)
