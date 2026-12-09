#!/usr/bin/env bash
# Remove PicoSurf installed via packaging/linux/install.sh or apt.
# Leaves user data (~/.local/share/com.picosurf.app) unless --purge-data.
#
# Usage:
#   sudo ./packaging/linux/uninstall.sh
#   sudo ./packaging/linux/uninstall.sh --purge-data

set -euo pipefail

PURGE_DATA=0
for arg in "$@"; do
  case "${arg}" in
    --purge-data) PURGE_DATA=1 ;;
    -h|--help)
      echo "Usage: sudo $0 [--purge-data]"
      exit 0
      ;;
    *)
      echo "Unknown option: ${arg}" >&2
      exit 1
      ;;
  esac
done

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run as root (sudo)." >&2
  exit 1
fi

if dpkg -s picosurf >/dev/null 2>&1 || dpkg -s PicoSurf >/dev/null 2>&1; then
  apt-get purge -y picosurf PicoSurf 2>/dev/null || apt-get purge -y picosurf || true
  apt-get autoremove -y
  echo "PicoSurf package removed."
else
  echo "PicoSurf package is not installed."
fi

if [[ "${PURGE_DATA}" -eq 1 ]]; then
  for dir in \
    /home/*/.local/share/com.picosurf.app \
    /home/*/.local/share/PicoSurf \
    /root/.local/share/com.picosurf.app \
    /root/.local/share/PicoSurf
  do
    if [[ -d "${dir}" ]]; then
      rm -rf "${dir}"
      echo "Removed ${dir}"
    fi
  done
fi
