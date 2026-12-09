#!/usr/bin/env bash
# Install a PicoSurf .deb on Debian/Ubuntu (including a live session).
# Does not touch Windows/Android trees. Uses apt for deps + package.
#
# Usage:
#   sudo ./packaging/linux/install.sh path/to/PicoSurf_*.deb
#   sudo ./packaging/linux/install.sh                 # uses newest .deb under release/dist/

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DEPS_FILE="${ROOT}/packaging/linux/runtime-depends.txt"

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run as root (sudo) so apt can install dependencies." >&2
  exit 1
fi

pick_deb() {
  if [[ $# -ge 1 && -n "${1:-}" ]]; then
    echo "$1"
    return
  fi
  local found
  found="$(ls -1t "${ROOT}/release/dist/"PicoSurf_*.deb "${ROOT}/release/dist/"picosurf_*.deb 2>/dev/null | head -n1 || true)"
  if [[ -z "${found}" ]]; then
    echo "No .deb given and none found under release/dist/." >&2
    exit 1
  fi
  echo "${found}"
}

DEB="$(pick_deb "${1:-}")"
if [[ ! -f "${DEB}" ]]; then
  echo "Deb not found: ${DEB}" >&2
  exit 1
fi

mapfile -t RUNTIME_DEPS < <(grep -vE '^\s*(#|$)' "${DEPS_FILE}")
echo "Checking runtime packages: ${RUNTIME_DEPS[*]}"
missing=()
for pkg in "${RUNTIME_DEPS[@]}"; do
  if ! dpkg -s "${pkg}" >/dev/null 2>&1; then
    missing+=("${pkg}")
  fi
done

if ((${#missing[@]})); then
  echo "Installing missing runtime deps: ${missing[*]}"
  apt-get update
  apt-get install -y "${missing[@]}"
else
  echo "Runtime dependencies already present."
fi

echo "Installing ${DEB}"
apt-get install -y "${DEB}"
echo "Done. Uninstall with: sudo ${ROOT}/packaging/linux/uninstall.sh"
