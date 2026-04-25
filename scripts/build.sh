#!/usr/bin/env bash
set -euo pipefail

mvn -q package
npm --workspaces --if-present run build
