"""Public, bounded text extracts. No provider credentials or browser session."""

import asyncio
import ipaddress
import re
import socket
from urllib.parse import urljoin, urlsplit, urlunsplit

import httpx
from bs4 import BeautifulSoup
from fastapi import HTTPException
from pydantic import Field

from landwolf.schemas import Contract

MAX_BYTES = 1_000_000
MAX_TEXT = 30_000
REDIRECTS = 3
INVALID = "Reader requires a public HTTPS site without credentials or custom ports."
UNAVAILABLE = "Reader could not extract this public page. Try another source or open the site."
HOST = re.compile(r"(?:[a-z0-9-]{1,63}\.)+[a-z][a-z0-9-]{0,62}")
BLOCKED = (".local", ".localhost", ".internal", ".lan", ".home", ".arpa", ".onion")


class Read(Contract):
    url: str = Field(min_length=1, max_length=4096, repr=False)


async def resolve(host: str) -> list[str]:
    records = await asyncio.get_running_loop().getaddrinfo(
        host, 443, type=socket.SOCK_STREAM, proto=socket.IPPROTO_TCP
    )
    return [str(record[4][0]) for record in records]


def public(address: str) -> bool:
    ip = ipaddress.ip_address(address)
    if not ip.is_global or ip.is_multicast or ip.is_reserved or ip.is_loopback or ip.is_link_local:
        return False
    if isinstance(ip, ipaddress.IPv6Address):
        # Reject transition mechanisms (including mapped IPv4 and NAT64).
        return ip in ipaddress.ip_network("2000::/3") and not ip.sixtofour and not ip.teredo
    # Azure platform virtual IP is externally numbered but local to the host.
    return address != "168.63.129.16"


async def destination(url: str, origins: tuple[str, ...]) -> tuple[str, str, str]:
    if len(url) > 4096 or "\\" in url or not url.isprintable() or any(c.isspace() for c in url):
        raise HTTPException(422, INVALID)
    parts = urlsplit(url)
    host = parts.hostname or ""
    if (
        parts.scheme != "https"
        or not HOST.fullmatch(host)
        or parts.netloc.lower() not in {host, host + ":443"}
        or host.endswith(BLOCKED)
        or host == "landwolf.ai"
        or host.endswith(".landwolf.ai")
        or any(host == urlsplit(o).hostname for o in origins)
    ):
        raise HTTPException(422, INVALID)
    addresses = await resolve(host)
    if not addresses or not all(public(ip) for ip in addresses):
        raise HTTPException(422, INVALID)
    return host, addresses[0], urlunsplit(("https", host, parts.path or "/", parts.query, ""))


def reader_client() -> httpx.AsyncClient:
    # A fresh connection and empty cookie jar per hop, no environment proxy.
    return httpx.AsyncClient(
        trust_env=False,
        timeout=5,
        follow_redirects=False,
        headers={"Accept": "text/html,text/plain", "Accept-Encoding": "identity"},
    )


async def bounded(response: httpx.Response) -> bytes:
    headers = response.headers
    if (
        response.status_code != 200
        or headers.get("content-encoding", "identity").lower() != "identity"
        or int(headers.get("content-length", "0")) > MAX_BYTES
    ):
        raise HTTPException(502, UNAVAILABLE)
    body = bytearray()
    async for chunk in response.aiter_raw():
        if len(body) + len(chunk) > MAX_BYTES:
            raise HTTPException(502, UNAVAILABLE)
        body.extend(chunk)
    return bytes(body)


def extract(raw: bytes, html: bool, host: str) -> tuple[str, str]:
    text = raw.decode("utf-8", "replace")
    title = host
    if html:
        soup = BeautifulSoup(text, "html.parser")
        if soup.title:
            title = soup.title.get_text(" ", strip=True)[:200] or host
        for tag in soup.select(
            "head,title,script,style,template,noscript,svg,iframe,object,form,input,"
            "textarea,button,select,nav,footer,[hidden],[aria-hidden=true]"
        ):
            if tag.parent:
                tag.decompose()
        region = soup.find("main") or soup.find("article") or soup.body or soup
        text = region.get_text("\n", strip=True)
    text = "\n".join(" ".join(s.split()) for s in text.splitlines() if s.strip())
    if not text:
        raise HTTPException(502, UNAVAILABLE)
    return title, text[:MAX_TEXT]


async def read(url: str, origins: tuple[str, ...]) -> dict[str, str | bool]:
    try:
        async with asyncio.timeout(10):
            for hop in range(REDIRECTS + 1):
                host, address, url = await destination(url, origins)
                # Pin the validated address for TCP. Keep Host and certificate checks on
                # the original DNS name. A second lookup here would allow DNS rebinding.
                target = httpx.URL(url).copy_with(host=address)
                async with (
                    reader_client() as client,
                    client.stream(
                        "GET", target, headers={"Host": host}, extensions={"sni_hostname": host}
                    ) as response,
                ):
                    if response.has_redirect_location:
                        if hop == REDIRECTS:
                            break
                        url = urljoin(url, response.headers["location"])
                        continue
                    if response.status_code == 404:
                        raise HTTPException(502, "Page not found (404). Try another link.")
                    headers = response.headers
                    kind = headers.get("content-type", "").partition(";")[0].strip().lower()
                    if kind not in {"text/html", "text/plain"}:
                        break
                    raw = await bounded(response)
                    title, text = await asyncio.to_thread(extract, raw, kind == "text/html", host)
                    csp = headers.get("content-security-policy", "").lower()
                    return {
                        "title": title,
                        "url": url,
                        "excerpt": text[:550],
                        "text": text,
                        "frame_allowed": not headers.get("x-frame-options")
                        and not re.search(r"(?:^|[;,])\s*frame-ancestors\s+(?!\*\s*(?:;|$))", csp),
                    }
    except (ValueError, OSError, httpx.HTTPError, httpx.InvalidURL, RecursionError):
        pass
    raise HTTPException(502, UNAVAILABLE)
