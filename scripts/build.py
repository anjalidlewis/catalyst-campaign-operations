"""Build both standalone experiences with the Python standard library."""

import base64
import json
import os
from pathlib import Path

from artwork import mountain

ROOT = Path(__file__).resolve().parents[1]
WORKSPACE = ROOT / "apps/workspace"
LAB = ROOT / "apps/training"
FONTS = ROOT / "assets/fonts"
DIST = ROOT / "dist"

# Initialization order for the browser scripts. The router boots last.
MODULES = (
    "shared/ui", "core/campaign-store", "core/validate-campaign", "shared/identity",
    "features/audience/index", "features/production/index", "features/events/index",
    "features/campaigns/index", "features/release/index", "features/market-review/index",
    "features/timeline/index", "integrations/firebase-board", "app",
)
STYLES = (
    "styles/layout", "styles/theme", "src/features/audience/styles",
    "src/features/release/styles", "src/features/events/styles", "styles/responsive",
)
LESSONS = ("ui", "production", "event", "playbooks", "release", "home", "boot")


def read(source):
    return source.read_text(encoding="utf-8")


def encoded(source):
    return base64.b64encode(source.read_bytes()).decode("ascii")


def fonts():
    declarations = []
    for name, weight in (("400Regular", 400), ("700Bold", 700)):
        binary = encoded(FONTS / f"DMSans_{name}.woff")
        declarations.append(
            f"@font-face{{font-family:DM; font-weight:{weight};"
            f"src:url(data:font/woff;base64,{binary}) format('woff');font-display:swap}}"
        )
    return "".join(declarations)


def embed(html, name, payload, mime="application/octet-stream"):
    tag = f'<script id="{name}" type="{mime}">{payload}</script>'
    return html.replace("</body>", tag + "</body>")


def build_lab():
    style = fonts() + read(LAB / "style.css").replace("MOUNTAIN", mountain())
    code = "\n".join(read(LAB / "src" / f"{unit}.js") for unit in LESSONS)
    html = read(LAB / "index.html").replace("/*STYLE*/", style).replace("/*SCRIPT*/", code)
    html = embed(html, "font-license", read(FONTS / "OFL.txt"), "text/plain")
    html = embed(html, "masterVideo", encoded(LAB / "media/MS-V01.mp4"))
    (DIST / "training.html").write_text(html, encoding="utf-8")


def configure_hosted(html, code):
    html = html.replace("connect-src 'none'", "connect-src 'self'")
    code = code.replace("/*HOSTED*/false", "true")
    value = os.getenv("CATALYST_WEB_CONFIG")
    if not value:
        return html, code

    raw = json.loads(value)
    config = {k: raw[k] for k in ("host", "projectId", "appId", "apiKey", "authDomain")}
    project = config["projectId"]
    if (not all(config.values()) or not project.isascii()
            or not project.replace("-", "").isalnum()
            or config["authDomain"] != project + ".firebaseapp.com"):
        raise ValueError("Check your Firebase web configuration and authentication domain")
    code = code.replace("/*CONFIG*/null", json.dumps(config).replace("<", r"\u003c"))
    domain = "https://" + config["authDomain"]
    html = html.replace(
        "script-src 'unsafe-inline'",
        "script-src 'unsafe-inline' https://www.gstatic.com/firebasejs/13.5.1/ https://apis.google.com",
    ).replace(
        "connect-src 'self'",
        "connect-src 'self' https://www.gstatic.com https://apis.google.com "
        "https://identitytoolkit.googleapis.com https://securetoken.googleapis.com "
        f"https://firestore.googleapis.com https://firebase.googleapis.com {domain};"
        f"frame-src {domain} https://apis.google.com",
    )
    return html, code


def build_workspace(hosted):
    html = read(WORKSPACE / "index.template.html")
    code = "\n;\n".join(read(WORKSPACE / "src" / f"{name}.js") for name in MODULES)
    styles = fonts() + "\n".join(read(WORKSPACE / f"{name}.css") for name in STYLES)
    if hosted:
        html, code = configure_hosted(html, code)
    else:
        html = html.replace("<body>", '<body id="offline-build">')
        html = embed(html, "training-copy", encoded(DIST / "training.html"))

    html = html.replace("/*STYLE*/", styles).replace("/*SCRIPT*/", code)
    notices = read(ROOT / "LICENSE") + "\n" + read(FONTS / "OFL.txt")
    html = embed(html, "license", notices, "text/plain")
    (DIST / "combined.js").write_text(code, encoding="utf-8")
    (DIST / "index.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    DIST.mkdir(exist_ok=True)
    build_lab()
    build_workspace(os.getenv("CATALYST_HOSTED") == "1")
