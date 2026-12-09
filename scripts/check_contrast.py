import re
import sys
from pathlib import Path

STYLESHEET = Path(__file__).resolve().parents[1] / "app" / "static" / "styles.css"
THEME_PATTERN = re.compile(r'html\[data-theme="([^"]+)"\]\s*\{([^}]*)\}')
VARIABLE_PATTERN = re.compile(r"--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;")
TEXT_VARIABLES = ("text", "muted", "accent-text", "input-placeholder")
BORDER_VARIABLES = ("border", "border-subtle", "control-border", "focus", "accent")


def relative_luminance(color: str) -> float:
    channels = [int(color[index : index + 2], 16) / 255 for index in (1, 3, 5)]
    linear = [
        channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4
        for channel in channels
    ]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def contrast_ratio(first: str, second: str) -> float:
    luminances = sorted(
        (relative_luminance(first), relative_luminance(second)),
        reverse=True,
    )
    return (luminances[0] + 0.05) / (luminances[1] + 0.05)


def check_theme(theme: str, declarations: str) -> list[str]:
    variables = dict(VARIABLE_PATTERN.findall(declarations))
    failures = []

    for variable in (*TEXT_VARIABLES, *BORDER_VARIABLES, "surface", "button-text", "accent"):
        if variable not in variables:
            failures.append(f"Tema {theme}: variável --{variable} ausente ou sem cor hexadecimal.")

    if "surface" not in variables:
        return failures

    for variable in TEXT_VARIABLES:
        if variable not in variables:
            continue
        ratio = contrast_ratio(variables[variable], variables["surface"])
        if ratio < 4.5:
            failures.append(
                f"Tema {theme}: --{variable} sobre --surface tem contraste "
                f"{ratio:.2f}:1 (mínimo 4,5:1)."
            )

    for variable in BORDER_VARIABLES:
        if variable not in variables:
            continue
        ratio = contrast_ratio(variables[variable], variables["surface"])
        if ratio < 3:
            failures.append(
                f"Tema {theme}: --{variable} sobre --surface tem contraste "
                f"{ratio:.2f}:1 (mínimo 3:1)."
            )

    if "button-text" in variables and "accent" in variables:
        ratio = contrast_ratio(variables["button-text"], variables["accent"])
        if ratio < 4.5:
            failures.append(
                f"Tema {theme}: --button-text sobre --accent tem contraste "
                f"{ratio:.2f}:1 (mínimo 4,5:1)."
            )

    return failures


def main() -> int:
    stylesheet = STYLESHEET.read_text(encoding="utf-8")
    themes = THEME_PATTERN.findall(stylesheet)
    if not themes:
        print("Nenhum tema CSS foi encontrado.", file=sys.stderr)
        return 1

    failures = [
        failure
        for theme, declarations in themes
        for failure in check_theme(theme, declarations)
    ]
    if failures:
        print("\n".join(failures), file=sys.stderr)
        return 1

    print(f"Contraste aprovado para {len(themes)} temas CSS.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
