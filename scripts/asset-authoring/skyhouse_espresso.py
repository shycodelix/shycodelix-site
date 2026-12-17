#!/usr/bin/env python3
"""Bake the original Skyhouse espresso machine. No tools ship to the browser."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

from skyhouse_roof import block, encode

OUTPUT = Path(__file__).resolve().parents[2] / "lib/penthouse/espresso-shell.json"


def bake():
    case = block(-.27, .033, -.23, .54, .47, .42)
    cup_bay = block(-.184, .055, -.26, .368, .29, .312)
    tray = block(-.235, 0, -.26, .47, .054, .363)
    upper = block(-.246, .475, -.203, .492, .065, .371)
    model = (case - cup_bay) + tray + upper
    return encode(model, 192, (-.271, -.001, -.261), (.271, .541, .191))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="check exact committed geometry")
    args = parser.parse_args()
    expected = bake()
    if args.check:
        if not OUTPUT.is_file() or OUTPUT.read_text() != expected:
            raise SystemExit("Espresso shell is stale; bake again without --check")
    else:
        OUTPUT.write_text(expected)
    print("Skyhouse espresso: closed solid; sha256", sha256(expected.encode()).hexdigest())


if __name__ == "__main__":
    main()
