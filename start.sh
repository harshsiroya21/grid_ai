#!/bin/bash

# Terminate all child processes on Ctrl+C or exit
trap "kill 0" EXIT

echo "Starting Flask backend on http://127.0.0.1:5001 ..."
(cd backend && ./venv/bin/python app.py) &

echo "Starting Vite frontend on http://localhost:5173 ..."
(cd frontend && npm run dev) &

# Keep script running
wait
