#!/usr/bin/env python3
"""Wrap fixed layout numbers in ms() for the given files (dimensions only).

Usage: python3 scripts/scale-styles.py <file> [<file> ...]
"""
import re
import sys

KEYS = (
    "fontSize|lineHeight|width|height|minWidth|minHeight|maxWidth|maxHeight|"
    "borderRadius|borderTopLeftRadius|borderTopRightRadius|"
    "borderBottomLeftRadius|borderBottomRightRadius|"
    "padding|paddingHorizontal|paddingVertical|paddingTop|paddingBottom|"
    "paddingLeft|paddingRight|paddingStart|paddingEnd|"
    "margin|marginHorizontal|marginVertical|marginTop|marginBottom|"
    "marginLeft|marginRight|marginStart|marginEnd|"
    "gap|rowGap|columnGap|top|bottom|left|right|translateX|translateY"
)
STYLE_RE = re.compile(
    rf"(?<![\w.])({KEYS})(\s*:\s*)(-?\d+(?:\.\d+)?)(?=\s*[,}}\n])"
)
JSX_RE = re.compile(r"\b(size|top|width|height|strokeWidth)=\{(-?\d+(?:\.\d+)?)\}")
CONST_RE = re.compile(
    r"^(\s*(?:export\s+)?const\s+(?![A-Z0-9_]*(?:PAGE|BATCH|CHUNK|GROUP)_SIZE\b)[A-Z][A-Z0-9_]*(?:SIZE|HEIGHT|WIDTH|GAP|RADIUS|PADDING|INSET|OFFSET)\s*=\s*)(-?\d+(?:\.\d+)?)(\s*;)",
    re.M,
)
IMPORT_LINE = 'import { ms } from "@/src/utils/responsive";\n'


def scale_value(key: str, raw: str) -> str | None:
    value = float(raw)
    if value == 0:
        return None
    if key in {"width", "height", "strokeWidth"} and abs(value) <= 1:
        return None
    return f"ms({raw})"


def process(path: str) -> int:
    src = open(path).read()
    changes = 0
    out_lines = []
    for line in src.splitlines(keepends=True):
        if "shadowOffset" in line or line.lstrip().startswith(("//", "*", "/*")):
            out_lines.append(line)
            continue

        def style_sub(m: re.Match) -> str:
            nonlocal changes
            repl = scale_value(m.group(1), m.group(3))
            if repl is None:
                return m.group(0)
            changes += 1
            return f"{m.group(1)}{m.group(2)}{repl}"

        def jsx_sub(m: re.Match) -> str:
            nonlocal changes
            repl = scale_value(m.group(1), m.group(2))
            if repl is None:
                return m.group(0)
            changes += 1
            return f"{m.group(1)}={{{repl}}}"

        line = STYLE_RE.sub(style_sub, line)
        line = JSX_RE.sub(jsx_sub, line)
        out_lines.append(line)
    out = "".join(out_lines)

    def const_sub(m: re.Match) -> str:
        nonlocal changes
        if float(m.group(2)) == 0:
            return m.group(0)
        changes += 1
        return f"{m.group(1)}ms({m.group(2)}){m.group(3)}"

    out = CONST_RE.sub(const_sub, out)

    if changes and not re.search(r"import\s*\{[^}]*\bms\b[^}]*\}\s*from\s*\"@/src/utils/responsive\"", out):
        if re.search(r"from\s*\"@/src/utils/responsive\"", out):
            out = re.sub(
                r"import\s*\{([^}]*)\}\s*from\s*\"@/src/utils/responsive\"",
                lambda m: f'import {{ ms, {m.group(1).strip()} }} from "@/src/utils/responsive"',
                out,
                count=1,
            )
        else:
            imports = list(re.finditer(r"^import[\s\S]*?from\s*\"[^\"]+\";?\n", out, re.M))
            pos = imports[-1].end() if imports else 0
            out = out[:pos] + IMPORT_LINE + out[pos:]

    if out != src:
        open(path, "w").write(out)
    return changes


if __name__ == "__main__":
    for p in sys.argv[1:]:
        print(f"{process(p):4d}  {p}")
