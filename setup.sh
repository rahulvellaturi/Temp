#!/bin/bash
# Checks prerequisites and installs dependencies.
set -e
cd "$(dirname "$0")"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing: $2"; exit 1; }; }
need node "Node.js 18 or newer (for the React app)"
need java "a JDK, version 21 or newer (for the API)"

javac -version 2>&1 | awk '{split($2, v, "."); exit !(v[1] >= 21)}' || { echo "JDK 21 or newer is required"; exit 1; }

npm install
npm run build:backend -- -DskipTests

echo
echo "Ready. Create a PostgreSQL database named assureme_db, then run ./start-dev.sh"
echo "Connection settings are described in README.md."
