import sys
from pathlib import Path

# Ensure the local backend directory is first in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir in sys.path:
    sys.path.remove(backend_dir)
sys.path.insert(0, backend_dir)

# Purge any rogue global 'tests' package if present
if "tests" in sys.modules:
    mod = sys.modules["tests"]
    mod_file = getattr(mod, "__file__", "")
    if "site-packages" in mod_file or "Roaming" in mod_file:
        del sys.modules["tests"]

