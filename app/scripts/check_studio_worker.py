"""Exercise the standalone, sandboxed Chromium worker on a local canvas with no network."""

import os
import secrets
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Any

from fastapi.testclient import TestClient

from scripts.studio_browser_worker import Assets, create_worker

APP = "https://canvas.example.org/play/"
HTML = """<!doctype html>
<canvas tabindex="0" width="800" height="400"></canvas>
<script>
const c=document.querySelector("canvas"),ctx=c.getContext("2d");
c.onpointerdown=()=>{c.focus();ctx.fillRect(10,10,40,40)};
c.onpointermove=e=>{if(e.buttons)ctx.fillRect(e.offsetX,e.offsetY,10,10)};
c.onkeydown=e=>{ctx.fillStyle=e.key==="Enter"?"red":"green";ctx.fillRect(60,0,30,30)};
</script>"""


def require(ok: bool, title: str) -> None:
    if not ok:
        raise RuntimeError(title)


def check(directory: Path) -> None:
    worker_secret = secrets.token_hex(32)
    os.environ.update(
        LANDWOLF_BROWSER_BUNDLE=str(directory),
        LANDWOLF_BROWSER_SECRET=worker_secret,
        LANDWOLF_BROWSER_APP=APP,
    )
    (directory / "index.html").write_text(HTML)
    for path in ("../x", "%2e%2e/x", "a?b", "a#b", ".env", "a%5Cb"):
        try:
            Assets(APP, directory).relative(APP + path)
        except ValueError:
            continue
        raise RuntimeError("Unsafe bundle path")
    with TestClient(create_worker()) as client:
        channel = secrets.token_hex(16)

        def send(step: dict[str, Any], expected: int = 200, owner: str = channel) -> dict[str, str]:
            result = client.post(
                "/step",
                json={"channel": owner, "step": step},
                headers={"Authorization": "Bearer " + worker_secret},
            )
            require(result.status_code == expected, "Unexpected worker status on " + step["action"])
            return result.json() if expected == 200 else {}

        require(client.post("/step", json={}).status_code == 403, "Worker must require credentials")
        send({"action": "launch", "url": "https://other.example.org/"}, 409)
        launch = {"action": "launch", "url": APP}
        view = send(launch)
        send(launch, 409)
        stale = {"action": "look", "revision": view["revision"]}
        send(stale, 409, secrets.token_hex(16))
        actions: list[dict[str, Any]] = [
            {"action": "tap", "x": 35, "y": 20},
            {"action": "drag", "x": 55, "y": 95, "toX": 155, "toY": 200},
            {"action": "type", "text": "DAN"},
            {"action": "key", "key": "Enter"},
        ]
        for action in actions:
            changed = send(action | {"revision": view["revision"]})
            require(
                changed["image"] != view["image"], "Canvas did not respond to " + action["action"]
            )
            view = changed
        send(stale, 409)
        refreshed = send({"action": "look", "revision": view["revision"]})
        send({"action": "close", "revision": refreshed["revision"]}, 204)
        view = send(launch)
        send({"action": "tap", "x": 1279, "y": 799, "revision": view["revision"]}, 502)
        send({"action": "look", "revision": view["revision"]}, 409)
    print("Passed isolated launch, tap, drag, type, key, refresh, close and rejected steps")


if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        check(Path(tmp))
