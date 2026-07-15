#!/bin/bash
cd "$(dirname "$0")"
echo "911 Targa 4S - demo locale sur http://localhost:8911"
(sleep 1 && open http://localhost:8911 2>/dev/null || xdg-open http://localhost:8911) &
python3 -m http.server 8911
