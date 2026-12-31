"""Private standalone Chromium worker. Never mount on the LandWolf web application."""

import asyncio
import base64
import contextlib
import mimetypes
import os
import secrets
from collections.abc import AsyncIterator
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import unquote

import httpx
from fastapi import FastAPI, HTTPException, Request, Response
from playwright.async_api import Browser, BrowserContext, Error, Page, Route, async_playwright
from pydantic import ValidationError

from landwolf import studio_read
from landwolf.studio_visual import (
    HEIGHT,
    WIDTH,
    Command,
    Drag,
    Frame,
    Key,
    Launch,
    Point,
    TypeText,
    valid_app,
)

IDLE_SECONDS = 600
MAX_ASSET_BYTES = 64_000_000
MAX_TOTAL_BYTES = 128_000_000
MAX_ASSETS = 200
CSP = (
    "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; "
    "connect-src 'self'; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'; "
    "style-src 'self' 'unsafe-inline'"
)


class Assets:
    """Only the approved app and static assets beneath its directory can load."""

    def __init__(self, app: str, directory: Path | None) -> None:
        self.app = app
        self.root = app.rsplit("/", 1)[0] + "/"
        self.directory = directory
        self.count = self.size = 0
        self.gate = asyncio.Semaphore(3)

    def relative(self, url: str) -> str:
        if not url.startswith(self.root) or len(url) > 2048 or "?" in url or "#" in url:
            raise ValueError
        relative = unquote(url[len(self.root) :]) or "index.html"
        if (
            not relative.isprintable()
            or "\\" in relative
            or "%" in relative
            or any(p.startswith(".") or not p for p in relative.split("/"))
        ):
            raise ValueError
        return relative

    async def read(self, url: str) -> tuple[bytes, str]:
        relative = self.relative(url)
        if self.directory:
            file = (self.directory / relative).resolve(strict=True)
            if not file.is_relative_to(self.directory) or not file.is_file():
                raise ValueError
            if file.stat().st_size > MAX_ASSET_BYTES:
                raise ValueError
            body = await asyncio.to_thread(file.read_bytes)
            return body, mimetypes.guess_type(relative)[0] or "application/octet-stream"
        host, address, safe = await studio_read.destination(url, ())
        async with (
            studio_read.reader_client() as client,
            client.stream(
                "GET",
                httpx.URL(safe).copy_with(host=address),
                headers={"Host": host, "Accept": "*/*"},
                extensions={"sni_hostname": host},
            ) as response,
        ):
            if (
                response.status_code != 200
                or response.headers.get("content-encoding", "identity") != "identity"
            ):
                raise ValueError
            data = bytearray()
            async for block in response.aiter_raw():
                if len(data) + len(block) > MAX_ASSET_BYTES:
                    raise ValueError
                data.extend(block)
            return bytes(data), response.headers.get("content-type", "application/octet-stream")

    async def route(self, route: Route) -> None:
        request = route.request
        self.count += 1
        try:
            if self.count > MAX_ASSETS or request.method != "GET":
                raise ValueError
            if request.is_navigation_request() and (request.url != self.app or self.count != 1):
                raise ValueError
            async with asyncio.timeout(18), self.gate:
                data, mime = await self.read(request.url)
                self.size += len(data)
                if self.size > MAX_TOTAL_BYTES:
                    raise ValueError
                await route.fulfill(
                    body=data, content_type=mime, headers={"Content-Security-Policy": CSP}
                )
        except (HTTPException, OSError, ValueError, httpx.HTTPError, Error):
            with contextlib.suppress(Error):
                await route.abort()


class Screen:
    """Single-use revisions prevent duplicate input and cross-session continuation."""

    def __init__(self, browser: Browser, app: str, directory: Path | None) -> None:
        self.browser = browser
        self.app = app
        self.directory = directory
        self.context: BrowserContext | None = None
        self.page: Page | None = None
        self.channel = self.revision = ""
        self.lock = asyncio.Lock()
        self.timer: asyncio.TimerHandle | None = None

    async def close(self) -> None:
        if self.timer:
            self.timer.cancel()
        context = self.context
        self.channel = self.revision = ""
        self.context = self.page = None
        if context:
            with contextlib.suppress(Error):
                await context.close()

    async def expire(self, revision: str) -> None:
        async with self.lock:
            if self.revision == revision:
                await self.close()

    async def launch(self, channel: str) -> None:
        self.channel = channel
        self.context = await self.browser.new_context(
            viewport={"width": WIDTH, "height": HEIGHT},
            device_scale_factor=1,
            accept_downloads=False,
            service_workers="block",
            permissions=[],
        )
        await self.context.route("**/*", Assets(self.app, self.directory).route)
        await self.context.route_web_socket("**/*", lambda socket: socket.close())
        self.page = await self.context.new_page()
        self.context.on("page", lambda popup: popup.close())
        await self.page.goto(self.app, wait_until="load", timeout=22000)
        await self.page.wait_for_selector("canvas:visible", timeout=4500)

    async def run(self, command: Command) -> Frame | None:
        step = command.step
        async with self.lock:
            if isinstance(step, Launch):
                if step.url != self.app or self.context:
                    raise HTTPException(409)
            elif not self.page or self.channel != command.channel or self.revision != step.revision:
                raise HTTPException(409)
            self.revision = ""
            try:
                async with asyncio.timeout(29):
                    if isinstance(step, Launch):
                        await self.launch(command.channel)
                    if step.action == "close":
                        await self.close()
                        return None
                    page = self.page
                    if not page or page.url != self.app:
                        raise ValueError
                    await interact(page, command)
                    await page.wait_for_timeout(450)
                    if page.url != self.app:
                        raise ValueError
                    image = await page.screenshot(type="jpeg", quality=82, timeout=4000)
                    self.revision = secrets.token_hex(16)
                    if self.timer:
                        self.timer.cancel()
                    self.timer = asyncio.get_running_loop().call_later(
                        IDLE_SECONDS,
                        lambda rev: asyncio.create_task(self.expire(rev)),
                        self.revision,
                    )
                    return Frame(
                        revision=self.revision, image=base64.b64encode(image).decode("ascii")
                    )
            except (Error, ValueError, TimeoutError):
                await self.close()
                raise HTTPException(502) from None
            except asyncio.CancelledError:
                await self.close()
                raise


async def interact(page: Page, command: Command) -> None:
    step = command.step
    # These expressions are fixed. No selectors, scripts, key chords or browser APIs from chat.
    if isinstance(step, (Point, Drag)):
        points = [[step.x, step.y]]
        if isinstance(step, Drag):
            points.append([step.toX, step.toY])
        if not await page.evaluate(
            "pts => pts.every(([x,y]) => "
            "document.elementFromPoint(x,y) instanceof HTMLCanvasElement)",
            points,
        ):
            raise ValueError
        if isinstance(step, Point):
            await page.mouse.click(step.x, step.y)
        else:
            await page.mouse.move(step.x, step.y)
            await page.mouse.down()
            await page.mouse.move(step.toX, step.toY, steps=12)
            await page.mouse.up()
    elif isinstance(step, (TypeText, Key)):
        if not await page.evaluate("() => document.activeElement instanceof HTMLCanvasElement"):
            raise ValueError
        if isinstance(step, TypeText):
            await page.keyboard.type(step.text, delay=20)
        else:
            await page.keyboard.press(step.key)


def create_worker() -> FastAPI:
    url = os.environ["LANDWOLF_BROWSER_APP"]
    secret = os.environ["LANDWOLF_BROWSER_SECRET"]
    if not valid_app(url) or len(secret) < 32 or not secret.isascii():
        raise ValueError("Configure a static app and a separate worker secret")
    source = os.getenv("LANDWOLF_BROWSER_BUNDLE")
    directory = Path(source).resolve(strict=True) if source else None
    if directory and not directory.is_dir():
        raise ValueError("Configure a static directory")

    @contextlib.asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        async with contextlib.AsyncExitStack() as resources:
            home = resources.enter_context(TemporaryDirectory(prefix="lw-browser-"))
            driver = await resources.enter_async_context(async_playwright())
            browser = await driver.chromium.launch(
                chromium_sandbox=True,
                env={"HOME": home, "LANG": "C.UTF-8"},
                proxy={"server": "http://127.0.0.1:1", "bypass": "<-loopback>"},
                args=[
                    "--disable-quic",
                    "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
                    "--host-resolver-rules=MAP * ~NOTFOUND",
                ],
            )
            screen = Screen(browser, url, directory)
            app.state.screen = screen
            try:
                yield
            finally:
                await screen.close()
                await browser.close()

    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

    @app.post("/step", response_model=None)
    async def step(request: Request) -> Frame | Response:
        if not secrets.compare_digest(
            request.headers.get("authorization", "").encode(), ("Bearer " + secret).encode()
        ):
            raise HTTPException(403)
        body = bytearray()
        try:
            async with asyncio.timeout(5):
                async for chunk in request.stream():
                    if len(body) + len(chunk) > 8192:
                        raise HTTPException(413)
                    body.extend(chunk)
                command = Command.model_validate_json(body)
        except (TimeoutError, ValidationError):
            raise HTTPException(422) from None
        screen: Screen = request.app.state.screen
        result = await screen.run(command)
        return result or Response(status_code=204)

    return app
