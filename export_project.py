
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUTPUT = Path.home() / "Desktop" / "JyotiPath_source_for_Claude.txt"

ALLOWED = {
    ".py", ".json", ".txt", ".md",
    ".html", ".css", ".js", ".ts", ".tsx",
    ".jsx", ".yml", ".yaml", ".toml"
}

EXCLUDED_DIRS = {
    ".venv", ".git", "__pycache__",
    "node_modules", ".pytest_cache",
    "dist", "build", ".next"
}

files = []

for path in ROOT.rglob("*"):
    if not path.is_file():
        continue

    if any(part in EXCLUDED_DIRS for part in path.parts):
        continue

    if path.name == ".env" or path.name.startswith(".env."):
        continue

    if path.name == "export_project.py":
        continue

    if path.suffix.lower() not in ALLOWED:
        continue

    if path.stat().st_size > 1_000_000:
        continue

    files.append(path)

files.sort()

with OUTPUT.open("w", encoding="utf-8") as output:
    output.write("JYOTIPATH AI - COMPLETE SOURCE SNAPSHOT\n")

    for path in files:
        relative = path.relative_to(ROOT)

        output.write("\n\n" + "=" * 80 + "\n")
        output.write(f"FILE: {relative}\n")
        output.write("=" * 80 + "\n\n")
        output.write(path.read_text(encoding="utf-8"))

print("Export successful!")
print("Files exported:", len(files))
print("Location:", OUTPUT)
