# PicoSurf Linux packaging (Debian)

This folder holds **external Linux dependency lists and install/uninstall helpers**.
It does not replace Windows (`scripts/*.ps1`) or Android (`apps/picosurf-android`).

## Layout

| Path | Role |
|------|------|
| `build-depends.txt` | Apt packages to compile PicoSurf |
| `runtime-depends.txt` | Apt packages to run PicoSurf (also listed in `tauri.conf.json` deb depends) |
| `install.sh` | `apt` install a `.deb` + missing runtime deps |
| `uninstall.sh` | `apt purge` PicoSurf (+ optional data wipe) |

Build entry point (singular): `scripts/linux/build.sh`

## Build (on Debian 12+ / Ubuntu 22.04+)

```bash
cd /path/to/picosurf
chmod +x scripts/linux/build.sh packaging/linux/*.sh
./scripts/linux/build.sh
```

Produces a `.deb` under `src-tauri/target/release/bundle/deb/` and copies it to `release/dist/`.

## Install / uninstall on a live image

```bash
sudo ./packaging/linux/install.sh release/dist/PicoSurf_0.1.0_amd64.deb
sudo ./packaging/linux/uninstall.sh
# optional: also delete local models/settings
sudo ./packaging/linux/uninstall.sh --purge-data
```

Or plain apt:

```bash
sudo apt install ./PicoSurf_0.1.0_amd64.deb
sudo apt purge picosurf
sudo apt autoremove
```

## Baseline

Tauri 2 needs **WebKitGTK 4.1** (`libwebkit2gtk-4.1-0`). That rules out Debian 11 / Ubuntu 20.04 as targets.
