"""Navigate public GitHub repositories as bounded, inert Reader documents."""

import asyncio
import base64
import json
import re
from typing import Any
from urllib.parse import quote, unquote, urlsplit

import httpx
from fastapi import HTTPException

from landwolf import studio_read

REPO = re.compile(
    r"/([a-z0-9][a-z0-9-]{0,38}/[a-z0-9_.-]{1,100})"
    r"(?:/(tree|blob)/([^/]{1,255})(?:/(.{1,1000}?))?)?/?",
    re.I,
)
MISSING = "Public repository or file unavailable. Check the link or attach a local copy."
LIMIT = "GitHub limited public reads. Wait before retrying or attach a local copy."


def segment(value: str) -> str:
    name = unquote(value, errors="strict")
    if name in ("", ".", "..") or not name.isprintable() or any(c in name for c in "/\\%"):
        raise HTTPException(422, "Check the GitHub path.")
    return quote(name, safe="-._~")


async def fetch(path: str, origins: tuple[str, ...]) -> Any:
    host, ip, url = await studio_read.destination("https://api.github.com/repos/" + path, origins)
    target = httpx.URL(url).copy_with(host=ip)
    async with (
        studio_read.reader_client() as client,
        client.stream(
            "GET",
            target,
            headers={"Host": host, "Accept": "application/vnd.github+json"},
            extensions={"sni_hostname": host},
        ) as response,
    ):
        if response.status_code in {403, 429}:
            raise HTTPException(502, LIMIT)
        if response.status_code == 404:
            return None
        if response.status_code != 200:
            raise HTTPException(502, MISSING)
        return json.loads(await studio_read.bounded(response))


def document(data: Any) -> str:
    if not isinstance(data, dict) or data.get("type") != "file" or data.get("encoding") != "base64":
        raise HTTPException(502, MISSING)
    raw = base64.b64decode(data["content"].replace("\n", ""), validate=True)
    if b"\0" in raw or not raw.strip():
        raise HTTPException(502, "This file is empty or binary. Choose a text file.")
    text = raw.decode("utf-8")
    if len(text) > studio_read.MAX_TEXT:
        return text[: studio_read.MAX_TEXT - 20] + "\n[File truncated]"
    return text


def directory(repo: str, rows: Any) -> str:
    if not isinstance(rows, list):
        raise HTTPException(502, MISSING)
    lines = ["Repository entries (open one URL at a time):"]
    used = 0
    for item in rows[:100]:
        if not isinstance(item, dict) or item.get("type") not in {"dir", "file"}:
            continue
        url = item.get("html_url")
        if not isinstance(url, str) or len(url) > 2048 or not url.isprintable():
            continue
        kind = "tree" if item["type"] == "dir" else "blob"
        if not url.lower().startswith(f"https://github.com/{repo}/{kind}/".lower()):
            continue
        if used + len(url) > 11500:
            break
        lines.append(url)
        used += len(url) + 1
    if len(lines) == 1:
        raise HTTPException(502, MISSING)
    if len(lines) - 1 < len(rows):
        lines.append("[Partial listing]")
    return "\n".join(lines)


async def repository(url: str, origins: tuple[str, ...]) -> dict[str, str | bool] | None:
    if not url.lower().startswith("https://github.com/"):
        return None
    try:
        parts = urlsplit(url)
        match = REPO.fullmatch(parts.path)
        if not match:
            return None
        if parts.query or parts.fragment or not url.isprintable():
            raise HTTPException(422, "Use the GitHub URL without query or fragment.")
        name, kind, ref, path = match.groups()
        repo = name.removesuffix(".git")
        segment(repo.split("/")[1])
        suffix = "/" + "/".join(segment(p) for p in path.split("/")) if path else ""
        if kind == "blob" and not path:
            raise HTTPException(422, "Include the file path.")
        route = repo + "/contents" + suffix + ("?ref=" + segment(ref) if ref else "")
        async with asyncio.timeout(12):
            result = await fetch(route, origins)
            if kind == "blob":
                text = document(result)
            else:
                text = directory(repo, result)
                if not kind:
                    readme = await fetch(repo + "/readme", origins)
                    if readme:
                        body = document(readme)
                        available = studio_read.MAX_TEXT - len(text) - 48
                        if len(body) > available:
                            body = body[:available] + "\n[README truncated]"
                        text = "README\n" + body + "\n\n" + text
        return {
            "title": (repo + unquote(suffix))[:200],
            "url": url if kind else "https://github.com/" + repo,
            "text": text,
            "excerpt": text[:550],
            "frame_allowed": False,
        }
    except (
        ValueError,
        OSError,
        KeyError,
        TypeError,
        AttributeError,
        RecursionError,
        httpx.HTTPError,
        httpx.InvalidURL,
    ):
        raise HTTPException(502, MISSING) from None
