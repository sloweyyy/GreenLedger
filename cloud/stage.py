"""Create an isolated Vercel build tree without local env files or nested Go modules."""

from pathlib import Path
import shutil, subprocess, sys, json

root = Path(__file__).resolve().parents[1]
dest = Path(sys.argv[1]).resolve()
dest.mkdir(parents=True, exist_ok=False)


def copy(src, rel):
    target = dest / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(root / src, target)


for f in (
    "index.html",
    "ledger.js",
    "main.jsx",
    "charts.jsx",
    "style.css",
    "package.json",
    "package-lock.json",
    "public/leaf.svg",
    "public/sprout.webp",
    "public/tokens.webp",
    ".vercel/project.json",
):
    copy("web/" + f, f)
copy("cloud/api/index.go", "api/index.go")
for folder in ("services", "shared"):
    for src in (root / folder).rglob("*.go"):
        if src.name.endswith("_test.go") or "cmd" in src.parts:
            continue
        copy(src, src.relative_to(root))
# Resolve the workspace's pinned versions for Vercel's single-module Go builder.
deps = subprocess.check_output(
    [
        "go",
        "list",
        "-deps",
        "-f",
        "{{with .Module}}{{.Path}} {{.Version}}{{end}}",
        "./cloud/api",
    ],
    cwd=root,
    text=True,
)
mods = sorted({m for m in deps.splitlines() if len(m.split()) == 2})
(dest / "go.mod").write_text(
    "module github.com/sloweyyy/GreenLedger\n\ngo 1.26.0\n\nrequire (\n"
    + "\n".join(mods)
    + "\n)\n"
)
subprocess.run(["go", "mod", "tidy"], cwd=dest, check=True)
config = {
    "framework": "vite",
    "buildCommand": "VITE_GATEWAY=hosted npm run build",
    "rewrites": [
        {"source": "/api/v1/:route*", "destination": "/api/index?route=:route*"}
    ],
}
(dest / "vercel.json").write_text(json.dumps(config))
