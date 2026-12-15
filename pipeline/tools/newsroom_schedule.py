"""Install or verify FlightQuant's five per-user macOS newsroom jobs."""
import argparse
import fcntl
import os
from pathlib import Path
import plistlib
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
HOME = Path.home()
AGENTS = HOME / "Library/LaunchAgents"
LOGS = HOME / "Library/Logs/FlightQuant"
CODEX = HOME / ".local/bin/codex"
DOMAIN = f"gui/{os.getuid()}"
SLOTS = {
    "morning": ("15:37", "Morning"),
    "midday": ("19:07", "Midday"),
    "evening": ("23:37", "Evening"),
    "weekend-am": ("16:07", "Weekend AM"),
    "weekend-pm": ("23:07", "Weekend PM"),
}


def job(key):
    time, label = SLOTS[key]
    hour, minute = map(int, time.split(":"))
    days = (0, 6) if label.startswith("Weekend") else range(1, 6)
    return {
        "Label": "com.flightquant.newsroom." + key,
        "WorkingDirectory": str(ROOT),
        "ProgramArguments": [sys.executable, str(Path(__file__).resolve()), "--run", key],
        "EnvironmentVariables": {"PATH": f"{HOME}/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"},
        "StartCalendarInterval": [dict(Weekday=d, Hour=hour, Minute=minute) for d in days],
        "StandardOutPath": str(LOGS / (key + ".log")),
        "StandardErrorPath": str(LOGS / (key + ".err")),
    }


def loaded(label):
    return subprocess.run(["launchctl", "print", DOMAIN + "/" + label],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0


def check(ensure=False):
    if not os.access(CODEX, os.X_OK):
        sys.exit(f"Missing Codex executable at {CODEX}")
    if ensure:
        AGENTS.mkdir(exist_ok=True, parents=True)
        LOGS.mkdir(mode=0o700, exist_ok=True, parents=True)
    for key in SLOTS:
        config = job(key)
        label = config["Label"]
        path = AGENTS / (label + ".plist")
        if ensure and not path.exists():
            with path.open("xb") as file:
                plistlib.dump(config, file)
        if not path.exists() or plistlib.loads(path.read_bytes()) != config:
            sys.exit(f"Missing or changed job: {path}")
        if ensure and not loaded(label):
            subprocess.run(["launchctl", "bootstrap", DOMAIN, str(path)], check=True)
        if not loaded(label):
            sys.exit(f"Job is not loaded: {label}")
        print(label, *SLOTS[key], "loaded", flush=True)


def run(key):
    # On wake macOS may start several missed jobs at once. One catch-up covers the gap.
    with (LOGS / "slot.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print("Another newsroom slot is active.")
            return
        time, label = SLOTS[key]
        prompt = (f"FlightQuant newsroom slot {time} {label}: read {ROOT}/pipeline/AUTORUN.md "
                  "and follow it exactly. Include the writer agents, deploy newsroom changes only, "
                  "commit locally and never push. Cover the gap since the last log entry.")
        try:
            subprocess.run([str(CODEX), "--search", "exec", "--approve-for-me", "-C", str(ROOT),
                            prompt], cwd=ROOT, check=True, stdin=subprocess.DEVNULL)
        finally:
            check(ensure=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--ensure", action="store_true")
    mode.add_argument("--run", choices=SLOTS)
    args = parser.parse_args()
    if args.run:
        run(args.run)
    else:
        check(args.ensure)
