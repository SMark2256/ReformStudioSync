"""Keep the scheduled Jira review working with its original script path."""

from pathlib import Path
from runpy import run_path


if __name__ == "__main__":
    repo_root = Path(__file__).resolve().parents[4]
    script = repo_root / ".agents/skills/reform-ticket/scripts/reform_ticket.py"
    run_path(str(script), run_name="__main__")
