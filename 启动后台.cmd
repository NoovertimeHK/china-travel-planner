@echo off
cd /d "%~dp0"
echo Starting local travel perks backend...
echo User app: http://127.0.0.1:8765/
echo Admin: http://127.0.0.1:8765/admin
python server.py --open
pause
