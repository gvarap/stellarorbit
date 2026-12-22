#!/usr/bin/env python3
"""
Cache-busting for the Stellar Orbit static site.

Adds a short content hash to every asset URL, e.g.
    /assets/css/styles.css  ->  /assets/css/styles.css?v=3f9a1c2b7e
When a file's contents change, its hash changes, so browsers fetch the new
file immediately instead of showing an old cached copy.

Run it from the site root after any change, before uploading or pushing:
    python3 tools/version-assets.py

It is safe to run repeatedly: existing ?v= values are replaced, and files that
did not change keep the same hash. Needs only Python 3 (no packages).
"""
import hashlib
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML_FILES = ["index.html", "404.html"]
CSS_FILES = ["assets/css/styles.css"]
ROOT_FILES = ["favicon.svg", "favicon-32.png", "apple-touch-icon.png"]


def short_hash(path: pathlib.Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:10]


def version_css(css_path: pathlib.Path) -> int:
    """Version url(../img/..) and url(../fonts/..) references inside a stylesheet."""
    text = css_path.read_text(encoding="utf-8")
    count = 0

    def repl(m):
        nonlocal count
        rel = m.group(2)
        target = (css_path.parent / rel).resolve()
        if not target.is_file():
            print(f"  ! missing file referenced in {css_path.name}: {rel}", file=sys.stderr)
            return m.group(0)
        count += 1
        return f'{m.group(1)}{rel}?v={short_hash(target)}{m.group(4)}'

    new = re.sub(r'(url\(["\']?)(\.\./[^"\')?#]+)(\?v=[0-9a-f]+)?(["\']?\))', repl, text)
    if new != text:
        css_path.write_text(new, encoding="utf-8")
    return count


def version_html(html_path: pathlib.Path) -> int:
    """Version /assets/... and root icon references in an HTML file."""
    text = html_path.read_text(encoding="utf-8")
    count = 0
    pattern = re.compile(
        r'(?P<pre>["\'(])(?P<host>https://stellarorbit\.in)?'
        r'(?P<path>/assets/[^"\'?)#\s]+|/(?:' + "|".join(re.escape(f) for f in ROOT_FILES) + r'))'
        r'(?P<ver>\?v=[0-9a-f]+)?(?=["\')])'
    )

    def repl(m):
        nonlocal count
        target = ROOT / m.group("path").lstrip("/")
        if not target.is_file():
            print(f"  ! missing file referenced in {html_path.name}: {m.group('path')}", file=sys.stderr)
            return m.group(0)
        count += 1
        return f'{m.group("pre")}{m.group("host") or ""}{m.group("path")}?v={short_hash(target)}'

    new = pattern.sub(repl, text)
    if new != text:
        html_path.write_text(new, encoding="utf-8")
    return count


def main() -> None:
    # Stylesheets first: their contents (and so their hashes) depend on the image/font versions inside them.
    for rel in CSS_FILES:
        p = ROOT / rel
        if p.is_file():
            print(f"{rel}: {version_css(p)} references versioned")
    for rel in HTML_FILES:
        p = ROOT / rel
        if p.is_file():
            print(f"{rel}: {version_html(p)} references versioned")


if __name__ == "__main__":
    main()
