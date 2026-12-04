"""RP/1 function signatures and reference semantics. Native lowering lives in runtime-expr.mjs."""
import difflib
import math
import re
from typing import NamedTuple


class Function(NamedTuple):
    params: tuple
    arg_types: tuple
    return_type: str
    variadic: bool = False

    def signature(self, name):
        return f"{name}({', '.join(self.params)}{', ...' if self.variadic else ''})"

    def accepts(self, count):
        return count >= len(self.params) if self.variadic else count == len(self.params)

    def arg_type(self, index):
        return self.arg_types[min(index, len(self.arg_types) - 1)]


FUNCTIONS = {
    "text": Function(("value",), ("any",), "text"),
    "number": Function(("value",), ("text|number",), "number"),
    "not": Function(("value",), ("boolean",), "boolean"),
    "lower": Function(("text",), ("text",), "text"),
    "upper": Function(("text",), ("text",), "text"),
    "trim": Function(("text",), ("text",), "text"),
    "length": Function(("text",), ("text",), "number"),
    "concat": Function(("first", "second"), ("any", "any"), "text", True),
    "contains": Function(("text", "part"), ("text", "text"), "boolean"),
    "remove": Function(("text", "part"), ("text", "text"), "text"),
    "replace": Function(("text", "from", "to"), ("text", "text", "text"), "text"),
    "round": Function(("number",), ("number",), "number"),
}

def suggest_functions(name):
    # A transposed pair or common spelling is usually the intended name.
    aliases = {"tolowercase": "lower", "touppercase": "upper", "strip": "trim", "math.round": "round"}
    lower = name.lower()
    matches = [aliases.get(lower), *difflib.get_close_matches(lower, sorted(FUNCTIONS), n=3, cutoff=0.6)]
    return list(dict.fromkeys(m for m in matches if m))[:3]


def _text(value):
    if type(value) is bool:
        return str(value).lower()
    if type(value) is float and value.is_integer():
        return str(int(value))
    return str(value)


# ECMAScript String.trim whitespace (not str.strip's Python-specific set).
_TRIM_SPACE = "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"


def evaluate(fn, args):
    first = args[0]
    if fn == "text": return _text(first)
    if fn == "concat": return "".join(_text(a) for a in args)
    if fn == "not": return not first
    if fn == "lower": return first.lower()
    if fn == "upper": return first.upper()
    if fn == "trim": return first.strip(_TRIM_SPACE)
    if fn == "length": return len(first.encode("utf-16-le", errors="surrogatepass")) // 2
    if fn == "contains": return args[1] in first
    if fn == "remove": return first.replace(args[1], "", 1)
    # The compiler rejects an empty search term. Axure's native loop cannot advance on it.
    if fn == "replace": return first.replace(args[1], args[2]) if args[1] else first
    if fn == "round":
        if type(first) is int or not math.isfinite(first):
            return first
        return math.floor(first + 0.5)
    if fn == "number":
        if type(first) in (int, float): return first
        value = first.strip()
        if re.fullmatch(r"0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+", value):
            return int(value, 0)
        try:
            n = float(value) if value else 0
            return 0 if math.isnan(n) else n
        except ValueError:
            return 0
    raise ValueError(f"Unknown RP/1 function: {fn}")
