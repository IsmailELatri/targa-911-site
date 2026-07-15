@echo off
cd /d "%~dp0"
echo  911 Targa 4S - demo locale sur http://localhost:8911
start "" http://localhost:8911
python -m http.server 8911
