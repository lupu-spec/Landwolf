"""Private L91 workspace. The browser cannot choose the provider host or forward CRM data."""

import asyncio
import hashlib
import hmac
import json
import time
from collections.abc import AsyncIterator
from pathlib import Path
from typing import Annotated, Any
from urllib.parse import urlsplit

import httpx
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, RedirectResponse, StreamingResponse
from sqlalchemy.orm import Session, sessionmaker

from landwolf import admin, auth, studio_read, studio_repo, studio_search, studio_visual
from landwolf.config import Settings
from landwolf.studio_models import IDENTIFIER, REFERENCE, Kind, Model, discover
from landwolf.studio_requests import Job, chat, media, read_run

BASE = "https://xfield.cloud.brutal.ai/api/v1"
PREFIX = "/api/admin/studio"
BAD_RESPONSE = "Unexpected XField response. Check the run in XField before retrying."
FAILURES = {
    400: "Check model settings and context length.",
    401: "The XField key was rejected. Reconnect with a valid key.",
    402: "Check prepaid credits in XField Billing.",
    403: "Confirm the XField content policy and model access in your account.",
    404: "This model or run was not found. Refresh the model list.",
    422: "Check prompt, references and parameters on the model page.",
    429: "XField is rate limiting requests. Wait before trying again.",
}


def check_status(response: httpx.Response) -> None:
    if not response.is_success:
        code = response.status_code
        raise HTTPException(
            502, FAILURES.get(code, f"XField returned HTTP {code}. Check the run before retrying.")
        )


def client(secret: str) -> httpx.AsyncClient:
    return httpx.AsyncClient(
        headers={"Authorization": f"Bearer {secret}"},
        timeout=httpx.Timeout(90, connect=10),
        follow_redirects=False,
    )


async def request_json(
    secret: str, path: str, method: str = "GET", body: dict[str, Any] | None = None
) -> dict[str, Any]:
    try:
        async with (
            asyncio.timeout(45),
            client(secret) as api,
            api.stream(method, BASE + path, json=body) as response,
        ):
            check_status(response)
            buf = bytearray()
            async for block in response.aiter_bytes():
                if len(buf) + len(block) > 2_000_000:
                    raise HTTPException(502, BAD_RESPONSE)
                buf.extend(block)
            if not buf and method == "PUT":
                return {}
            result = json.loads(buf)
            if isinstance(result, dict):
                return result
    except (httpx.HTTPError, TimeoutError, ValueError, RecursionError):
        pass
    raise HTTPException(502, BAD_RESPONSE)


def event(**fields: Any) -> str:
    return json.dumps(fields) + "\n"


async def stream_chat(secret: str, payload: dict[str, Any]) -> AsyncIterator[str]:
    """Forward only answer deltas and usage counts, never reasoning or raw errors."""
    try:
        async with (
            asyncio.timeout(900),
            client(secret) as api,
            api.stream("POST", BASE + "/chat/completions", json=payload) as response,
        ):
            check_status(response)
            size = 0
            truncated = False
            output = 0
            async for line in response.aiter_lines():
                size += len(line) + 1
                if size > 32_000_000:
                    break
                if not line.startswith("data:"):
                    continue
                row = line[5:].strip()
                if row == "[DONE]":
                    if output:
                        yield event(done=True)
                    elif truncated:
                        yield event(
                            error="The model reached its output limit before answering. "
                            "Increase the limit or lower reasoning in Settings, then resend."
                        )
                    else:
                        yield event(
                            error="The model returned no answer. Check usage before retrying."
                        )
                    return
                part = json.loads(row)
                if "error" in part:
                    break
                if part.get("choices"):
                    first = part["choices"][0]
                    delta = first.get("delta", {}).get("content")
                    if isinstance(delta, str) and delta:
                        output += len(delta)
                        if output > 1_000_000:
                            yield event(error="Response reached the workspace display limit.")
                            return
                        yield event(text=delta)
                    if first.get("finish_reason") == "length":
                        truncated = True
                        yield event(truncated=True)
                usage = part.get("usage")
                if isinstance(usage, dict):
                    yield event(
                        usage={
                            k: usage[k]
                            for k in ("prompt_tokens", "completion_tokens")
                            if type(usage.get(k)) is int
                        }
                    )
    except HTTPException as exc:
        yield event(error=exc.detail)
        return
    except (
        httpx.HTTPError,
        TimeoutError,
        ValueError,
        RecursionError,
        TypeError,
        KeyError,
        AttributeError,
    ):
        pass
    yield event(error="Stream interrupted. Check usage before retrying.")


class Catalog:
    """Short-lived metadata for one active key. Never retain its value or any conversations."""

    def __init__(self) -> None:
        self.stamp = 0.0
        self.fingerprint = b""
        self.models: list[Model] = []
        self.warning = ""

    async def load(self, secret: str, *, refresh: bool = False) -> list[Model]:
        fingerprint = hashlib.sha256(secret.encode()).digest()
        if not refresh and self.fingerprint == fingerprint and time.monotonic() - self.stamp < 300:
            return self.models
        kinds: tuple[Kind, ...] = ("chat", "image", "video")
        replies = await asyncio.gather(
            *(
                request_json(secret, "/models" + (f"?kind={kind}" if kind != "chat" else ""))
                for kind in kinds
            ),
            return_exceptions=True,
        )
        lists: dict[Kind, list[Any]] = {}
        missing = []
        for kind, reply in zip(kinds, replies, strict=True):
            if isinstance(reply, dict) and isinstance(reply.get("data"), list):
                lists[kind] = reply["data"]
            else:
                missing.append(kind)
        models = discover(lists)
        if not models:
            if isinstance(replies[0], HTTPException):
                raise replies[0]
            raise HTTPException(502, "No models returned. Check this API key’s permissions.")
        self.warning = "Could not load " + ", ".join(missing) + " models." if missing else ""
        self.models = models
        self.stamp = time.monotonic()
        self.fingerprint = fingerprint
        return models


def results(data: dict[str, Any]) -> list[str]:
    files = data.get("images") or [data.get("video")]
    links = []
    if isinstance(files, list):
        for file in files[:8]:
            url = file.get("url") if isinstance(file, dict) else None
            if not isinstance(url, str) or len(url) > 8192 or not url.startswith("https://"):
                continue
            try:
                parts = urlsplit(url)
                if parts.hostname and not parts.username and not parts.password and "\\" not in url:
                    links.append(url)
            except ValueError:
                continue
    if not links:
        raise HTTPException(502, BAD_RESPONSE)
    return links


def register(app: FastAPI, settings: Settings, factory: sessionmaker[Session]) -> None:
    catalog = Catalog()

    @app.get("/studio", include_in_schema=False)
    def studio_page(request: Request) -> Response:
        with factory() as db:
            try:
                admin.require_owner(request, db, settings, write=False)
            except HTTPException as exc:
                if exc.status_code == 401:
                    return RedirectResponse("/?open=studio", status_code=303)
                raise
        return FileResponse(
            Path(__file__).parent / "static" / "studio.html", media_type="text/html"
        )

    def authorize_owner(request: Request) -> str:
        with factory() as db:
            owner = admin.require_owner(request, db, settings, write=True)
            limit = (
                12 if request.url.path.endswith(("/run", "/search", "/read", "/browser")) else 80
            )
            auth.limit(db, f"studio:{request.url.path}:{owner.id}", limit)
            return owner.id

    @app.post(PREFIX + "/storage")
    def storage(
        request: Request, owner: Annotated[str, Depends(authorize_owner)]
    ) -> dict[str, str]:
        # Separate the local encryption key from authentication credentials. A new login
        # cannot unlock an abandoned browser snapshot, even for the same account.
        label = ("studio-local-v1/" + owner).encode()
        session = request.state.login.token_hash.encode()
        return {
            "owner": hashlib.sha256(label).hexdigest(),
            "key": hmac.digest(session, label, "sha256").hex(),
        }

    @app.post(PREFIX + "/read", dependencies=[Depends(authorize_owner)])
    async def read(body: studio_read.Read) -> dict[str, str | bool]:
        repo = await studio_repo.repository(body.url, settings.trusted_origins)
        return repo or await studio_read.read(body.url, settings.trusted_origins)

    @app.post(PREFIX + "/browser", dependencies=[Depends(authorize_owner)])
    async def browser(
        request: Request, command: studio_visual.Command
    ) -> studio_visual.Frame | None:
        return await studio_visual.forward(settings, request.state.login.token_hash, command)

    @app.post(PREFIX + "/search", dependencies=[Depends(authorize_owner)])
    async def search(body: studio_search.Search) -> dict[str, Any]:
        return {"sources": await studio_search.lookup(body)}

    def authorize(request: Request) -> str:
        authorize_owner(request)
        configured = settings.xfield_api_key
        secret = (
            configured.get_secret_value() if configured else request.headers.get("x-xfield-key", "")
        )
        if secret and (
            not secret.isascii() or not secret.isprintable() or len(secret) > 256 or " " in secret
        ):
            raise HTTPException(422, "Check the XField key.")
        return secret

    Key = Annotated[str, Depends(authorize)]

    @app.post(PREFIX + "/models")
    async def models(secret: Key) -> dict[str, Any]:
        if not secret:
            return {"source": "offline", "models": REFERENCE, "warning": ""}
        return {
            "source": "server" if settings.xfield_api_key else "tab",
            "browser_app": studio_visual.configured(settings),
            "models": await catalog.load(secret, refresh=True),
            "warning": catalog.warning,
        }

    @app.post(PREFIX + "/run", response_model=None)
    async def run(request: Request, secret: Key) -> Response | dict[str, Any]:
        if not secret:
            raise HTTPException(409, "Connect XField first.")
        spec = await read_run(request)
        model = next((m for m in await catalog.load(secret) if m.id == spec.model), None)
        if model is None:
            raise HTTPException(422, "Refresh the model list and select an available model.")
        if (spec.browser or spec.pages) and (not spec.browser or model.kind != "chat"):
            raise HTTPException(422, "Use Browser in Chat mode.")
        if spec.search and model.kind != "chat":
            raise HTTPException(422, "Web search is available in Chat mode.")
        if model.kind == "chat":
            payload = chat(spec, model)
            app_url = studio_visual.configured(settings)
            if app_url and model.images and spec.browser:
                payload["messages"][0]["content"] += studio_visual.instructions(app_url)
            sources = [page.model_dump() | {"date": "Shared page"} for page in spec.pages]
            if spec.search:
                sources.extend(await studio_search.lookup(spec.search))
            if sources:
                studio_search.ground(payload, spec.search, sources)

            async def answer() -> AsyncIterator[str]:
                if sources:
                    yield event(sources=sources)
                async for row in stream_chat(secret, payload):
                    yield row

            return StreamingResponse(
                answer(),
                media_type="application/x-ndjson",
                headers={"X-Accel-Buffering": "no"},
            )
        data = await request_json(secret, "/queue/" + model.id, "POST", media(spec, model))
        job = data.get("request_id")
        if not isinstance(job, str) or not IDENTIFIER.fullmatch(job):
            raise HTTPException(502, BAD_RESPONSE)
        return {"request_id": job}

    @app.post(PREFIX + "/job")
    async def job(body: Job, secret: Key) -> dict[str, Any]:
        if not secret:
            raise HTTPException(409, "Connect XField first.")
        # Reconstruct only documented paths, never follow returned polling URLs.
        path = f"/queue/{body.model}/requests/{body.request_id}"
        if body.action == "cancel":
            await request_json(secret, path + "/cancel", "PUT")
            return {"status": "CANCEL_REQUESTED"}
        status = (await request_json(secret, path + "/status")).get("status")
        if status in ("IN_QUEUE", "IN_PROGRESS", "FAILED", "CANCELLED", "CANCELED"):
            return {"status": status}
        if status != "COMPLETED":
            raise HTTPException(502, BAD_RESPONSE)
        data = await request_json(secret, path)
        seed = data.get("seed")
        return {
            "status": status,
            "links": results(data),
            "seed": seed if type(seed) is int else None,
        }
