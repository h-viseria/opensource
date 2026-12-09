# PicoSurf

**Browse freely. Think locally.**

A lightweight, privacy-first browser with a local AI that helps you search, explore, understand and remember the web.

- **No cloud AI required** — models run on your device with llama.cpp
- **No AI API key** — download a catalogue model once, use it locally
- **No per-query token bill**
- **No giant browser engine bundled** — uses the system WebView2 runtime

Just a small browser with a brain of its own.

## Homepage

`https://picoai.org/picosurf/`

## What it does

Tell PicoSurf what you're looking for:

- *"Find the top 5 milk brands in UAE and compare them."*
- *"Find five good research papers about local LLM inference."*
- *"Open this page and summarize it."*

PicoSurf can search, navigate, extract, compare and summarize using local AI and the browser itself. The browser remains the tool; AI makes it smarter.

**Your data stays local.** History, downloads metadata, saved pages, and AI context are stored on this device. Websites cannot read them.

Part of the **PicoAI** philosophy: *Small software. Local intelligence. Private by default.*

## Build

Windows:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build.ps1
```

Linux `.deb` (Debian 12+):

```bash
./scripts/linux/build.sh
```

Stage source zip + platform binaries into `release/dist/`:

```powershell
python scripts\pack_source.py all
```
