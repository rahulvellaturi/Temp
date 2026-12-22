#!/bin/bash
# Starts the Spring Boot API (dev profile, :5000) and the React app (:3000). Ctrl+C stops both.
set -e
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
exec npm run dev
