#!/usr/bin/env bash
# Start the gym app server (foreground). Usage: ./run.sh [--port N]
cd "$(dirname "$0")" && exec python3 server.py "$@"
