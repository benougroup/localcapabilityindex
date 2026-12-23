#!/usr/bin/env python3
"""Objective: build the current adventure from its editable sources.
Expected output: validated web HTML; failures leave source questions unchanged.
Date: 2026-12-22 (Asia/Hong_Kong) | By: Codex | Created | NK-20261222-WEB-MIGRATION.
"""
from pathlib import Path
import subprocess
import sys
root = Path(__file__).resolve().parents[1]
subprocess.run([sys.executable, str(root / 'scripts/build_academy.py')], check=True)
subprocess.run([sys.executable, str(root / 'games/ninja-kitties/build.py'), '--check-assets'], check=True)
subprocess.run([sys.executable, str(root / 'scripts/validate_site.py')], check=True)
