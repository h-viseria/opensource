#!/usr/bin/env bash
# Singular Linux release build: check/install build deps, compile, emit .deb, stage to release/dist.
# Does not modify Windows NSIS targets or the Android app tree.
#
# Usage (from repo root, on Debian 12+ / Ubuntu 22.04+):
#   ./scripts/linux/build.sh
#   ./scripts/linux/build.sh --skip-dep-install   # only check; fail if missing
#   ./scripts/linux/build.sh --stage-only         # copy existing .deb into release/dist

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "${ROOT}"

BUILD_DEPS_FILE="${ROOT}/packaging/linux/build-depends.txt"
RUNTIME_DEPS_FILE="${ROOT}/packaging/linux/runtime-depends.txt"
RELEASE_DIST="${ROOT}/release/dist"
BUNDLE_DEB_DIR="${ROOT}/src-tauri/target/release/bundle/deb"

SKIP_DEP_INSTALL=0
STAGE_ONLY=0
for arg in "$@"; do
  case "${arg}" in
    --skip-dep-install) SKIP_DEP_INSTALL=1 ;;
    --stage-only) STAGE_ONLY=1 ;;
    -h|--help)
      sed -n '2,12p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown option: ${arg}" >&2
      exit 1
      ;;
  esac
done

read_pkg_list() {
  local file="$1"
  grep -vE '^\s*(#|$)' "${file}"
}

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Missing command: $1" >&2
    exit 1
  }
}

ensure_build_deps() {
  if [[ "$(uname -s)" != "Linux" ]]; then
    echo "This script must run on Linux (found $(uname -s))." >&2
    exit 1
  fi
  if ! command -v apt-get >/dev/null 2>&1; then
    echo "apt-get not found. PicoSurf Linux packaging targets Debian/Ubuntu." >&2
    exit 1
  fi

  mapfile -t pkgs < <(read_pkg_list "${BUILD_DEPS_FILE}")
  missing=()
  for pkg in "${pkgs[@]}"; do
    if ! dpkg -s "${pkg}" >/dev/null 2>&1; then
      missing+=("${pkg}")
    fi
  done

  if ((${#missing[@]} == 0)); then
    echo "Build dependencies OK."
    return
  fi

  echo "Missing build packages: ${missing[*]}"
  if [[ "${SKIP_DEP_INSTALL}" -eq 1 ]]; then
    echo "Re-run without --skip-dep-install, or: sudo apt-get install -y ${missing[*]}" >&2
    exit 1
  fi
  if [[ "${EUID}" -ne 0 ]]; then
    echo "Installing build deps via sudo apt-get…"
    sudo apt-get update
    sudo apt-get install -y "${missing[@]}"
  else
    apt-get update
    apt-get install -y "${missing[@]}"
  fi
}

ensure_toolchains() {
  need_cmd node
  need_cmd npm
  if ! command -v cargo >/dev/null 2>&1; then
    echo "Rust/cargo not found. Install from https://rustup.rs then re-run." >&2
    exit 1
  fi
  if ! command -v rustc >/dev/null 2>&1; then
    echo "rustc not found." >&2
    exit 1
  fi
  # Tauri deb bundler (binary can compile and still fail packaging without these).
  need_cmd dpkg-deb
  need_cmd fakeroot
}

ensure_writable_tree() {
  if [[ ! -f "${ROOT}/package.json" || ! -f "${ROOT}/src-tauri/tauri.conf.json" ]]; then
    echo "Repo root looks empty/wrong: ${ROOT}" >&2
    echo "If you are in Docker, the volume mount failed (ls would show no project files)." >&2
    echo "From PowerShell use: docker run --rm -it -v C:\\projects\\picosurf:/src -w /src ubuntu:24.04 bash" >&2
    exit 1
  fi
  # Prove the mount is writable back to the host (avoids building into a lost container FS).
  local probe="${ROOT}/release/dist/.linux-build-probe"
  mkdir -p "${ROOT}/release/dist"
  echo "ok $(date -Iseconds)" >"${probe}"
  echo "Build root: ${ROOT}"
  echo "Wrote probe ${probe} — confirm this file appears on the Windows host before waiting on a long compile."
}

stage_deb() {
  mkdir -p "${RELEASE_DIST}"
  shopt -s nullglob
  local deb_files=("${BUNDLE_DEB_DIR}"/*.deb)
  if ((${#deb_files[@]} == 0)); then
    echo "No .deb under ${BUNDLE_DEB_DIR}" >&2
    echo "Tauri finished without emitting a Debian package. Check the build log and that" >&2
    echo "dpkg-dev + fakeroot are installed. Binary-only output is not enough." >&2
    exit 1
  fi
  local deb
  for deb in "${deb_files[@]}"; do
    cp -f "${deb}" "${RELEASE_DIST}/"
    echo "Staged $(basename "${deb}") -> ${RELEASE_DIST}/"
  done
  # Convenience copy of runtime dependency list next to the artifact (live-image pickup).
  cp -f "${RUNTIME_DEPS_FILE}" "${RELEASE_DIST}/picosurf-linux-runtime-depends.txt"
  echo "Staged picosurf-linux-runtime-depends.txt -> ${RELEASE_DIST}/"
}

if [[ "${STAGE_ONLY}" -eq 1 ]]; then
  stage_deb
  exit 0
fi

ensure_writable_tree
ensure_build_deps
ensure_toolchains

# Windows-installed node_modules lack @tauri-apps/cli-linux-x64-gnu (and other
# optional native bindings). Always reinstall when the Linux CLI binding is missing.
need_linux_npm_ci=0
if [[ ! -d node_modules ]]; then
  need_linux_npm_ci=1
elif [[ ! -d node_modules/@tauri-apps/cli-linux-x64-gnu ]] \
  && [[ ! -f node_modules/@tauri-apps/cli/cli.linux-x64-gnu.node ]]; then
  echo "node_modules looks Windows-only (missing Tauri Linux CLI binding)."
  need_linux_npm_ci=1
fi

if [[ "${need_linux_npm_ci}" -eq 1 ]]; then
  echo "Refreshing node_modules for Linux (npm ci)…"
  rm -rf node_modules
  npm ci
else
  echo "Linux node_modules OK; skipping npm ci."
fi

LOG="${ROOT}/release/dist/picosurf-linux-build.log"
mkdir -p "${ROOT}/release/dist"
echo "Building PicoSurf .deb only (Windows NSIS / Android untouched)…"
echo "Full log: ${LOG}"
# Explicit --bundles deb so we never accidentally change default Windows nsis target.
set +e
npm run tauri build -- --bundles deb 2>&1 | tee "${LOG}"
build_rc=${PIPESTATUS[0]}
set -e
if [[ "${build_rc}" -ne 0 ]]; then
  echo "tauri build failed (exit ${build_rc}). See ${LOG}" >&2
  exit "${build_rc}"
fi

stage_deb

echo
echo "Linux build complete."
echo "  Install:   sudo ./packaging/linux/install.sh ${RELEASE_DIST}/<deb>"
echo "  Uninstall: sudo ./packaging/linux/uninstall.sh"
echo "  Release pickup folder: ${RELEASE_DIST}"
