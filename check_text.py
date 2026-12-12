"""Check visitor-facing copy in the source files. Run with Python 3."""

import json
import re
import sys
import unicodedata
from html.parser import HTMLParser
from pathlib import Path


ROOT = Path(__file__).resolve().parent
DATE = re.compile(r"(?<![\d/])12/12(?![\d/])")
BANNED_WORD = re.compile(r"\b(?:love|luv|ily)\b", re.IGNORECASE)
BANNED_MARKS = frozenset(",.‐‑‒–—―…‥․⋯−﹣﹘﹐﹒、。，．､｡")
EMOJI = re.compile(
    r"[\U0001F000-\U0001FAFF\u20e3\u2194-\u2199\u21a9\u21aa"
    r"\u231a\u231b\u2328\u23cf\u23e9-\u23fa\u24c2\u25aa\u25ab\u25b6\u25c0"
    r"\u25fb-\u27bf\u2934\u2935\u2b05-\u2b07\u2b1b\u2b1c\u2b50\u2b55"
    r"\u00a9\u00ae\u203c\u2049\u2122\u2139\u3030\u303d\u3297\u3299\ufe0f]"
)


def strings_in(value, path):
    if isinstance(value, str):
        yield path, value
    elif isinstance(value, list):
        for index, item in enumerate(value):
            yield from strings_in(item, f"{path}[{index}]")
    elif isinstance(value, dict):
        for key, item in value.items():
            yield from strings_in(item, f"{path}.{key}")
    else:
        raise ValueError(f"{path}: expected a string, array or object")


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate copy key {key!r}")
        result[key] = value
    return result


class VisitorText(HTMLParser):
    # These attributes carry machine-readable states and element IDs.
    ARIA_TOKENS = {
        "aria-controls", "aria-describedby", "aria-expanded", "aria-hidden",
        "aria-labelledby", "aria-pressed", "aria-live", "aria-current",
    }
    TECHNICAL_META = {"viewport", "robots"}
    TEXT_ATTRIBUTES = {"alt", "title", "placeholder", "label", "abbr"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.strings = []
        self.raw_text_tag = None

    def handle_starttag(self, tag, attributes):
        if tag in {"script", "style"}:
            self.raw_text_tag = tag

        values = dict(attributes)
        line, _ = self.getpos()
        for name, value in attributes:
            if not value:
                continue
            human_aria = name.startswith("aria-") and name not in self.ARIA_TOKENS
            human_meta = tag == "meta" and name == "content" and values.get("name") not in self.TECHNICAL_META
            input_label = tag == "input" and name == "value"
            if name in self.TEXT_ATTRIBUTES or human_aria or human_meta or input_label:
                self.strings.append((f"index.html:{line} <{tag}> {name}", value))

    def handle_endtag(self, tag):
        if tag == self.raw_text_tag:
            self.raw_text_tag = None

    def handle_data(self, data):
        if not self.raw_text_tag and data.strip():
            line, _ = self.getpos()
            self.strings.append((f"index.html:{line} text", data.strip()))


def check_string(value):
    issues = []
    for character in dict.fromkeys(value):
        if character in BANNED_MARKS or unicodedata.category(character) == "Pd":
            issues.append(f"forbidden punctuation {character!r}")
    if "/" in DATE.sub("", value):
        issues.append("a slash outside 12/12")
    if match := BANNED_WORD.search(value):
        issues.append(f"forbidden word {match.group()!r}")
    if match := EMOJI.search(value):
        issues.append(f"emoji {match.group()!r}")
    if value != value.lower():
        issues.append("uppercase text")
    return issues


def main():
    try:
        source = (ROOT / "copy.js").read_text(encoding="utf-8-sig")
        wrapper = re.fullmatch(r"\s*const\s+copy\s*=\s*(\{.*\})\s*;\s*", source, re.DOTALL)
        if not wrapper:
            raise ValueError("copy.js must contain one JSON-compatible const copy object")
        copy = json.loads(wrapper.group(1), object_pairs_hook=unique_object)
        strings = list(strings_in(copy, "copy.js"))
        if not strings:
            raise ValueError("copy.js does not contain any visitor copy")

        document = VisitorText()
        document.feed((ROOT / "index.html").read_text(encoding="utf-8-sig"))
        document.close()
        strings.extend(document.strings)
    except (OSError, ValueError) as error:
        print(f"TEXT CHECK FAILED: {error}", file=sys.stderr)
        return 1

    failures = [(location, check_string(value)) for location, value in strings]
    failures = [(location, issues) for location, issues in failures if issues]
    if failures:
        print("TEXT CHECK FAILED", file=sys.stderr)
        for location, issues in failures:
            print(f"  {location}: {'; '.join(issues)}", file=sys.stderr)
        return 1

    print(f"Text check passed ({len(strings)} visitor-facing strings).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
