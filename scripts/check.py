"""Run from any directory. All fixtures stay local."""
from pathlib import Path
import os
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
env = dict(os.environ, CATALYST_HOSTED="0")
for command in (
    [sys.executable, "scripts/build.py"],
    ["node", "--check", "dist/combined.js"],
    ["node", "tests/workspace/workflows.cjs"],
    ["node", "tests/workspace/integration.cjs"],
    ["node", "tests/workspace/launch-board.cjs"],
    ["node", "--test", "tests/api/campaigns.test.cjs"],
):
    subprocess.run(command, cwd=ROOT, env=env, check=True)
