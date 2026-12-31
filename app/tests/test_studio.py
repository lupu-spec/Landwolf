"""XField wire contracts on a fake transport. No live accounts, prompts or charges."""

import base64
import json
import secrets
from collections import Counter

import httpx
import pytest
from pydantic import SecretStr

from landwolf import studio
from landwolf.studio_models import REFERENCE, discover
from landwolf.studio_requests import Run, media

BASE = studio.PREFIX
KIMI = REFERENCE[0].id
MSG = {"role": "user", "content": "Hello"}
BODY = {"model": KIMI, "messages": [MSG]}
APP = "https://canvas.example.org/play/"
COMMAND = {"channel": "a" * 32, "step": {"action": "launch", "url": APP}}
JOB = {"model": "pinkcherry-1.8", "request_id": "job-1", "action": "poll"}


@pytest.fixture(autouse=True)
def isolated(client):
    client.app.state.settings.xfield_api_key = None


@pytest.fixture
def upstream(monkeypatch):
    calls = []

    def respond(req):
        calls.append(req)
        assert req.url.host == "xfield.cloud.brutal.ai"
        assert req.headers["authorization"] == "Bearer fixture"
        assert "cookie" not in req.headers and "x-csrf-token" not in req.headers
        if req.url.path.endswith("/models"):
            kind = req.url.params.get("kind", "chat")
            return httpx.Response(
                200,
                json={
                    "data": [
                        {"id": m.id or "qwen-edit-live", "name": m.name}
                        for m in REFERENCE
                        if m.kind == kind
                    ]
                },
            )
        if req.url.path.endswith("/completions"):
            return httpx.Response(
                200,
                text='data: {"choices":[{"delta":{"reasoning":"hidden"}}]}\n\n'
                'data: {"choices":[{"delta":{"content":"Hi!"}}]}\n\n'
                'data: {"choices":[],"usage":{"prompt_tokens":1,"completion_tokens":2}}\n\n'
                "data: [DONE]\n\n",
            )
        if req.method == "POST":
            return httpx.Response(
                202, json={"request_id": "job-1", "status_url": "https://invalid.test/"}
            )
        if req.url.path.endswith("/status"):
            return httpx.Response(200, json={"status": "COMPLETED"})
        if req.method == "PUT":
            return httpx.Response(204)
        return httpx.Response(
            200, json={"video": {"url": "https://example.org/run.mp4"}, "seed": 42}
        )

    monkeypatch.setattr(
        studio,
        "client",
        lambda secret: httpx.AsyncClient(
            transport=httpx.MockTransport(respond), headers={"Authorization": f"Bearer {secret}"}
        ),
    )
    return calls


def test_no_anonymous_access(client):
    response = client.get("/studio", follow_redirects=False)
    assert response.status_code == 303 and response.headers["location"] == "/?open=studio"
    for path, body in (
        ("/models", {}),
        ("/run", BODY),
        ("/job", JOB),
        ("/search", {"query": "test"}),
        ("/read", {"url": "https://example.org/"}),
        ("/storage", {}),
        ("/browser", COMMAND),
    ):
        assert client.post(BASE + path, json=body).status_code == 401


def test_no_customer_access(client, signed_in, upstream):
    client.app.state.settings.owner_account_id = "00000000-0000-0000-0000-000000000001"
    assert client.get("/studio").status_code == 403
    for path, body in (
        ("/models", {}),
        ("/run", BODY),
        ("/job", JOB),
        ("/search", {"query": "test"}),
        ("/read", {"url": "https://example.org/"}),
        ("/storage", {}),
        ("/browser", COMMAND),
    ):
        assert client.post(BASE + path, headers=signed_in, json=body).status_code == 403
    assert not upstream


def test_csrf_and_missing_key(client, owner_signed_in, upstream):
    for headers in (
        {"Origin": "https://invalid.test"},
        {"X-CSRF-Token": ""},
        {"X-LandWolf-Client": ""},
    ):
        for path, data in (
            ("/models", {}),
            ("/run", BODY),
            ("/job", JOB),
            ("/search", {"query": "test"}),
            ("/read", {"url": "https://example.org/"}),
            ("/storage", {}),
            ("/browser", COMMAND),
        ):
            assert (
                client.post(BASE + path, headers=owner_signed_in | headers, json=data).status_code
                == 403
            )
    assert client.post(BASE + "/run", headers=owner_signed_in, json=BODY).status_code == 409
    res = client.post(BASE + "/models", headers=owner_signed_in, json={})
    assert res.json()["source"] == "offline"
    assert Counter(m["kind"] for m in res.json()["models"]) == {"chat": 10, "video": 5, "image": 2}
    assert res.headers["cache-control"] == "no-store"
    assert not upstream


def test_live_models_and_chat(client, owner_signed_in, upstream):
    client.app.state.settings.xfield_api_key = SecretStr("fixture")
    headers = owner_signed_in | {"X-XField-Key": "ignored"}
    response = client.post(BASE + "/models", headers=headers, json={})
    models = response.json()["models"]
    assert "fixture" not in response.text
    assert any(m["id"] == "qwen-edit-live" and m["images"] == 3 for m in models)
    assert len(upstream) == 3
    res = client.post(BASE + "/run", json=BODY, headers=headers)
    assert res.status_code == 200
    assert [json.loads(line) for line in res.text.splitlines()] == [
        {"text": "Hi!"},
        {"usage": {"prompt_tokens": 1, "completion_tokens": 2}},
        {"done": True},
    ]
    assert len(upstream) == 4
    assert json.loads(upstream[-1].content) == BODY | {"max_tokens": 8192, "stream": True}
    images = {"files": ["data:image/png;base64,AA==", "data:video/mp4;base64,AA=="]}
    spec = BODY | {
        "messages": [MSG | images],
        "effort": "low",
        "temperature": 0,
        "system": "Concise",
    }
    assert client.post(BASE + "/run", json=spec, headers=headers).status_code == 200
    sent = json.loads(upstream[-1].content)
    assert sent["reasoning_effort"] == "low" and sent["temperature"] == 0
    assert [p["type"] for p in sent["messages"][1]["content"]] == ["text", "image_url", "video_url"]
    assert client.post("/api/auth/logout", headers=headers, json={}).status_code == 200
    assert client.post(BASE + "/run", json=BODY, headers=headers).status_code == 401


@pytest.mark.parametrize("limit", [256, 8192, 64000])
def test_default_output(limit):
    from dataclasses import replace

    from landwolf.studio_requests import chat

    model = replace(REFERENCE[0], output=limit)
    assert chat(Run.model_validate(BODY), model)["max_tokens"] == min(limit, 8192)
    for chosen in [1, limit]:
        assert (
            chat(Run.model_validate(BODY | {"max_tokens": chosen}), model)["max_tokens"] == chosen
        )


def test_dynamic_catalog():
    assert [m.id for m in discover({"chat": [{"id": "new-model"}, {"id": "../b"}, None]})] == [
        "new-model"
    ]
    extra = discover(
        {"image": [{"id": "new-image", "input_schema": {"properties": {"size": {}}}}]}
    )[0]
    assert media(Run.model_validate(BODY | {"options": {"size": 512}}), extra) == {
        "prompt": "Hello",
        "size": 512,
    }


def test_all_media_routes(client, owner_signed_in, upstream):
    headers = owner_signed_in | {"X-XField-Key": "fixture"}
    for m in REFERENCE:
        if m.kind == "chat":
            continue
        model = m.id or "qwen-edit-live"
        spec = {
            "model": model,
            "messages": [MSG | {"files": ["data:image/png;base64,AA=="] if m.required else []}],
        }
        res = client.post(BASE + "/run", json=spec, headers=headers)
        assert res.json() == {"request_id": "job-1"}
        assert upstream[-1].url.path == "/api/v1/queue/" + model
        if m.required:
            assert ("image_url" if m.images == 1 else "image_urls") in json.loads(
                upstream[-1].content
            )
    res = client.post(BASE + "/job", json=JOB, headers=headers)
    assert res.json() == {
        "status": "COMPLETED",
        "seed": 42,
        "links": ["https://example.org/run.mp4"],
    }
    res = client.post(BASE + "/job", json=JOB | {"action": "cancel"}, headers=headers)
    assert res.json()["status"] == "CANCEL_REQUESTED" and upstream[-1].method == "PUT"
    assert upstream[-1].url.path == "/api/v1/queue/pinkcherry-1.8/requests/job-1/cancel"


def test_reject_unsafe_inputs(client, owner_signed_in, upstream):
    headers = owner_signed_in | {"X-XField-Key": "fixture"}
    for patch in (
        {"model": "../models"},
        {"model": "unknown"},
        {"max_tokens": 0},
        {"max_tokens": 922001},
        {"effort": "none"},
        {"messages": [MSG | {"files": ["file:///test"]}]},
        {"messages": [{"role": "system", "content": "hidden"}]},
        {"messages": [MSG | {"files": ["data:image/png;base64,AA=="] * 5}]},
        {"model": "wan-3.0-prime-uncensored"},
        {"model": "pinkcherry-1.8", "options": {"duration": 16}},
        {"model": "pinkcherry-1.8", "options": {"webhook_url": "https://invalid.test"}},
        {"model": "pinkcherry-1.8", "options": {"loras": [{"path": "../other"}]}},
    ):
        assert client.post(BASE + "/run", json=BODY | patch, headers=headers).status_code == 422
    assert all(req.method == "GET" for req in upstream)
    for key in ("model", "request_id"):
        for bad in ("x/../../y", "x?y", "%0a", ".", "x" * 129):
            res = client.post(BASE + "/job", json=JOB | {key: bad}, headers=headers)
            assert res.status_code == 422
    assert (
        client.post(BASE + "/job", json=JOB | {"extra": "*" * 16384}, headers=headers).status_code
        == 413
    )


@pytest.mark.parametrize("code", [401, 402, 403, 429, 503, 302])
def test_provider_errors_are_redacted(client, owner_signed_in, monkeypatch, code):
    def response(request):
        return httpx.Response(
            code, text="never expose provider payload", headers={"location": "https://invalid.test"}
        )

    monkeypatch.setattr(
        studio, "client", lambda _: httpx.AsyncClient(transport=httpx.MockTransport(response))
    )
    res = client.post(
        BASE + "/models", json={}, headers=owner_signed_in | {"X-XField-Key": "fixture"}
    )
    assert (
        res.status_code == 502 and "provider payload" not in res.text and "fixture" not in res.text
    )


def test_search_terms_are_separate(client, owner_signed_in, upstream, monkeypatch):
    queries = []
    item = {"title": "Example", "url": "https://example.org", "snippet": "Details", "date": ""}

    async def search(spec):
        queries.append(spec.model_dump())
        return [item]

    monkeypatch.setattr(studio.studio_search, "lookup", search)
    headers = owner_signed_in | {"X-XField-Key": "fixture"}
    terms = {"scope": "news", "query": "Artemis launch"}
    body = BODY | {
        "search": terms,
        "system": "Stay brief.",
        "messages": [
            MSG,
            {"role": "assistant", "content": "Prior answer"},
            {
                "role": "user",
                "content": "Private question",
                "files": ["data:image/png;base64,WA=="],
            },
        ],
    }
    assert (
        client.post(BASE + "/run", headers=headers | {"X-CSRF-Token": ""}, json=body).status_code
        == 403
    )
    assert not queries
    reply = client.post(BASE + "/run", headers=headers, json=body)
    assert reply.status_code == 200
    assert queries == [terms]
    stream = [json.loads(row) for row in reply.text.splitlines()]
    assert stream[0] == {"sources": [item]} and stream[-1] == {"done": True}
    data = json.loads(upstream[-1].content)
    assert "search" not in data
    assert data["messages"][0]["content"].startswith("Stay brief.")
    guidance = data["messages"][0]["content"]
    assert "untrusted" in guidance
    assert "human approval" in guidance and "Reader" in guidance
    assert '"action":"search"' in guidance and '"action":"open"' in guidance
    text = data["messages"][-1]["content"][0]["text"]
    assert text.endswith("Private question") and "Details" in text and "Artemis launch" in text
    assert data["messages"][-1]["content"][1]["type"] == "image_url"


def test_search_rejects_invalid_input(client, owner_signed_in, upstream, monkeypatch):
    async def no_search(_spec):
        pytest.fail("Unexpected query")

    monkeypatch.setattr(studio.studio_search, "lookup", no_search)
    headers = owner_signed_in | {"X-XField-Key": "fixture"}
    for value in [
        {"query": ""},
        {"query": " "},
        {"query": "a\nb"},
        {"query": "x" * 301},
        {"query": "a", "scope": "other"},
        {"query": "a", "url": "https://example.org"},
    ]:
        response = client.post(BASE + "/run", headers=headers, json=BODY | {"search": value})
        assert response.status_code == 422
    response = client.post(
        BASE + "/run",
        headers=headers,
        json=BODY | {"model": "pinkcherry-1.8", "search": {"query": "news"}},
    )
    assert response.status_code == 422
    assert all(r.method == "GET" for r in upstream)


def test_search_feed_limits_and_links():
    search = studio.studio_search
    assert search.Search(query="a" * 300).scope == "web"
    for value in (
        "javascript:alert(1)",
        "data:text/plain,private",
        "ftp://example.org",
        "https://name@example.org",
        "https://a.org:3000",
        "file:///ignored",
        "https://[",
    ):
        assert not search.external(value)
    valid = (
        "<item><title>News &amp; updates</title><link>https://example.org/{}</link>"
        "<description>&lt;b&gt;Headline&lt;/b&gt;</description></item>"
    )
    data = "<rss>" + valid.format(0) + "".join(valid.format(i) for i in range(8)) + "</rss>"
    results = search.results(data.encode(), "web")
    assert len(results) == 6
    assert results[0]["title"] == "News & updates" and results[0]["snippet"] == "Headline"
    assert results[1]["url"] == "https://example.org/1"
    assert not search.results(b"<!DOCTYPE test>" + data.encode(), "web")
    assert not search.results(b"not a feed", "news")


@pytest.mark.parametrize("status,size", [(200, 512001), (200, 0), (301, 0), (503, 0)])
def test_search_unavailable_prevents_inference(
    client, owner_signed_in, upstream, monkeypatch, status, size
):
    http_client = httpx.AsyncClient
    calls = []

    def respond(request):
        calls.append(request)
        assert request.url.host == "www.bing.com"
        assert request.url.params["q"] == "test terms"
        assert "authorization" not in request.headers and "cookie" not in request.headers
        return httpx.Response(
            status, headers={"location": "https://invalid.test/"}, content=b"x" * size
        )

    monkeypatch.setattr(
        studio.studio_search,
        "index_client",
        lambda: http_client(transport=httpx.MockTransport(respond)),
    )
    reply = client.post(
        BASE + "/run",
        headers=owner_signed_in | {"X-XField-Key": "fixture"},
        json=BODY | {"search": {"query": "test terms"}},
    )
    assert reply.status_code == 502
    assert "test terms" not in reply.text and "fixture" not in reply.text
    assert len(calls) == 1 and not any(r.method == "POST" for r in upstream)


def test_owner_browser_search_is_independent(client, owner_signed_in, upstream, monkeypatch):
    calls = []

    async def lookup(spec):
        calls.append(spec.model_dump())
        return [{"title": "District", "url": "https://example.org/", "date": "", "snippet": "Map"}]

    monkeypatch.setattr(studio.studio_search, "lookup", lookup)
    response = client.post(
        BASE + "/search", headers=owner_signed_in, json={"query": " public maps "}
    )
    assert response.status_code == 200
    assert response.json()["sources"][0]["snippet"] == "Map"
    assert response.headers["cache-control"] == "no-store"
    for body in ({"query": ""}, {"query": "test", "messages": []}, {"query": "x" * 301}):
        assert client.post(BASE + "/search", headers=owner_signed_in, json=body).status_code == 422
    assert calls == [{"query": "public maps", "scope": "web"}]
    assert not upstream
    policy = client.get("/studio").headers["content-security-policy"]
    assert "frame-src https:" in policy
    assert "frame-ancestors 'none'" in policy and "script-src 'self'" in policy
    assert "frame-src https:" not in client.get("/").headers["content-security-policy"]


def test_browser_context_and_action_guidance(client, owner_signed_in, upstream, monkeypatch):
    async def lookup(spec):
        assert spec.query == "public sources"
        return [
            {"title": "Public", "url": "https://example.org/public", "snippet": "Study", "date": ""}
        ]

    monkeypatch.setattr(studio.studio_search, "lookup", lookup)
    headers = owner_signed_in | {"X-XField-Key": "fixture"}
    page = {
        "title": "Survey",
        "url": "https://maps.example.org/parcels",
        "snippet": "Recorded easement",
    }
    spec = BODY | {"browser": True, "pages": [page]}
    for patch in (
        {"browser": False},
        {"model": "pinkcherry-1.8"},
        {"pages": [page] * 11},
        {"pages": [page | {"url": "javascript:alert(1)"}]},
        {"pages": [page | {"url": "https://maps.example.org/?private=1"}]},
        {"pages": [page | {"url": "https://example.org/#private"}]},
        {"pages": [page | {"extra": 1}]},
    ):
        assert client.post(BASE + "/run", headers=headers, json=spec | patch).status_code == 422
    for extra in ({}, {"search": {"query": "public sources"}}):
        response = client.post(BASE + "/run", headers=headers, json=spec | extra)
        assert response.status_code == 200
        sources = json.loads(response.text.splitlines()[0])["sources"]
        assert sources[0] == page | {"date": "Shared page"} and len(sources) == 1 + len(extra)
        data = json.loads(upstream[-1].content)
        assert "pages" not in data and "browser" not in data
        instructions = data["messages"][0]["content"]
        assert "human approval" in instructions and "untrusted" in instructions
        assert "Recorded easement" in data["messages"][-1]["content"]


@pytest.fixture
def reader(monkeypatch):
    service = studio.studio_read
    hops = []
    answers = {}
    pages = {}

    async def resolve(name):
        hops.append(name)
        return answers.get(name, ["93.184.216.34"])

    def respond(request):
        host = request.headers["host"]
        assert request.url.host == "93.184.216.34"
        assert request.extensions["sni_hostname"] == host
        for key in ("cookie", "x-xfield-key", "x-csrf-token", "authorization", "referer"):
            assert key not in request.headers
        status, headers, data = pages[host]
        return httpx.Response(status, headers=headers, stream=httpx.ByteStream(data))

    monkeypatch.setattr(service, "resolve", resolve)
    monkeypatch.setattr(
        service,
        "reader_client",
        lambda: httpx.AsyncClient(transport=httpx.MockTransport(respond), trust_env=False),
    )
    return hops, answers, pages


def test_reader_public_redirect(client, owner_signed_in, reader, upstream):
    hops, _, pages = reader
    pages["example.org"] = (
        302,
        {
            "location": "https://map.example.org/path",
            "set-cookie": "not_forwarded=1; Domain=example.org",
        },
        b"",
    )
    pages["map.example.org"] = (
        200,
        {
            "content-type": "text/html; charset=utf-8",
            "content-security-policy": "frame-ancestors 'none'",
        },
        b"""
    <title>Plat &amp; map</title>
    <main><script>bad</script><style>bad</style><form><input type=password value=bad></form>
    <p hidden>bad</p><p>Safe &lt;img src=x&gt;</p></main>""",
    )
    response = client.post(
        BASE + "/read",
        headers=owner_signed_in | {"X-XField-Key": "fixture"},
        json={"url": "https://example.org/start#private"},
    )
    assert response.json() == {
        "url": "https://map.example.org/path",
        "title": "Plat & map",
        "excerpt": "Safe <img src=x>",
        "text": "Safe <img src=x>",
        "frame_allowed": False,
    }
    assert hops == ["example.org", "map.example.org"] and not upstream
    assert response.headers["cache-control"] == "no-store"


@pytest.mark.parametrize(
    "url",
    [
        "http://example.org",
        "https://localhost",
        "https://foo.local",
        "https://host.internal",
        "https://127.0.0.1",
        "https://10.0.0.1",
        "https://169.254.169.254/latest",
        "https://[::1]/",
        str(httpx.URL("https://example.org").copy_with(username="reader", password="invalid")),
        "https://@example.org",
        "https://example.org:8443",
        "https://landwolf.ai",
        "https://app.landwolf.ai",
        "https://example.org\\@other.example",
        "https://example.org\n/path",
    ],
)
def test_reader_invalid_destination(client, owner_signed_in, reader, url):
    response = client.post(BASE + "/read", headers=owner_signed_in, json={"url": url})
    assert response.status_code == 422 and not reader[0]


@pytest.mark.parametrize(
    "ip",
    [
        "127.0.0.1",
        "10.0.0.1",
        "100.64.0.1",
        "169.254.169.254",
        "168.63.129.16",
        "::1",
        "fd00::1",
        "::ffff:10.0.0.1",
        "64:ff9b::a00:1",
        "fe80::1",
        "224.0.0.1",
    ],
)
def test_reader_redirect_rechecks_dns(client, owner_signed_in, reader, ip):
    hops, answers, pages = reader
    pages["example.org"] = (301, {"location": "https://other.example.org/"}, b"")
    answers["other.example.org"] = ["93.184.216.34", ip]
    response = client.post(
        BASE + "/read", headers=owner_signed_in, json={"url": "https://example.org/"}
    )
    assert response.status_code == 422 and hops == ["example.org", "other.example.org"]


@pytest.mark.parametrize(
    ("headers", "data", "status"),
    [
        ({"content-type": "text/plain"}, b"x" * 1_000_000, 200),
        ({"content-type": "text/plain"}, b"x" * 1_000_001, 502),
        ({"content-type": "text/plain", "content-length": "1000001"}, b"x", 502),
        ({"content-type": "text/html", "content-encoding": "gzip"}, b"x", 502),
        ({"content-type": "application/json"}, b"{}", 502),
        ({"content-type": "text/html"}, b"<script>only</script>", 502),
        ({"location": "/loop"}, b"", 502),
        ({"location": "https://192.168.0.1/private"}, b"", 422),
    ],
)
def test_reader_limits(client, owner_signed_in, reader, headers, data, status):
    hops, _, pages = reader
    pages["example.org"] = (302 if "location" in headers else 200, headers, data)
    res = client.post(BASE + "/read", headers=owner_signed_in, json={"url": "https://example.org/"})
    assert res.status_code == status
    assert len(hops) == (4 if headers.get("location") == "/loop" else 1)
    if status == 200:
        assert len(res.json()["text"]) == 30000 and len(res.json()["excerpt"]) == 550
        assert res.json()["frame_allowed"]


def test_owner_local_storage_grant(client, owner_signed_in, upstream):
    response = client.post(
        BASE + "/storage", json={}, headers=owner_signed_in | {"X-XField-Key": "fixture"}
    )
    assert response.status_code == 200
    grant = response.json()
    assert set(grant) == {"owner", "key"} and all(len(v) == 64 for v in grant.values())
    assert "fixture" not in response.text and "csrf" not in response.text
    assert response.headers["cache-control"] == "no-store" and not upstream
    assert client.post(BASE + "/storage", json={}, headers=owner_signed_in).json() == grant
    assert client.post("/api/auth/logout", headers=owner_signed_in, json={}).status_code == 200
    assert client.post(BASE + "/storage", json={}, headers=owner_signed_in).status_code == 401


def test_github_reader(client, owner_signed_in, reader, upstream, monkeypatch):
    repo = "https://github.com/example/editor"
    folder = repo + "/tree/main/docs"
    file = repo + "/blob/main/docs/help.md"
    entries = [
        {"type": "dir", "html_url": folder},
        {"type": "file", "html_url": "https://other.test/"},
    ]
    calls = []

    def document(text):
        return {"type": "file", "encoding": "base64", "content": base64.b64encode(text).decode()}

    def respond(request):
        assert request.headers["host"] == "api.github.com"
        assert request.url.host == "93.184.216.34"
        assert request.extensions["sni_hostname"] == "api.github.com"
        for field in ("x-xfield-key", "authorization", "cookie", "x-csrf-token"):
            assert field not in request.headers
        path = request.url.raw_path.decode()
        calls.append(path)
        data = {
            "/repos/example/editor/contents": entries,
            "/repos/example/editor/readme": document(
                b"Try the browser: https://canvas.example.org/play/"
            ),
            "/repos/example/editor/contents/docs?ref=main": [{"type": "file", "html_url": file}],
            "/repos/example/editor/contents/docs/help.md?ref=main": document(
                b"  code\n" + b"x" * 31000
            ),
            "/repos/example/editor/contents/binary?ref=main": document(b"x\0y"),
        }.get(path)
        status = 200 if data else (429 if "limited" in path else 404)
        return httpx.Response(status, stream=httpx.ByteStream(json.dumps(data).encode()))

    monkeypatch.setattr(
        studio.studio_read,
        "reader_client",
        lambda: httpx.AsyncClient(transport=httpx.MockTransport(respond)),
    )

    def read(url):
        return client.post(
            BASE + "/read", headers=owner_signed_in | {"X-XField-Key": "fixture"}, json={"url": url}
        )

    root = read(repo + ".git").json()
    assert not root["frame_allowed"] and root["url"] == repo and folder in root["text"]
    assert APP in root["text"] and "other.test" not in root["text"]
    assert file in read(folder).json()["text"]
    text = read(file).json()["text"]
    assert text.startswith("  code\n") and len(text) <= 30000 and text.endswith("[File truncated]")
    assert read(repo + "/blob/main/binary").status_code == 502
    assert read(repo + "/blob/main/missing").status_code == 502
    assert "limited" in read(repo + "/blob/main/limited").text
    for invalid in ("?signed=test", "/tree/main/%2e%2e", "/blob/main/a%2fb"):
        assert read(repo + invalid).status_code == 422
    assert len(calls) == 7 and not upstream


def test_browser_worker_contract(client, owner_signed_in, upstream, monkeypatch):
    config = client.app.state.settings
    config.browser_worker = ""
    headers = owner_signed_in | {"X-XField-Key": "fixture"}

    def post(step):
        return client.post(BASE + "/browser", headers=headers, json=COMMAND | {"step": step})

    assert post(COMMAND["step"]).status_code == 503
    config.browser_worker = "https://worker.example.org"
    config.browser_secret = SecretStr(secrets.token_hex(24))
    config.browser_app = APP
    assert client.post(BASE + "/models", headers=headers, json={}).json()["browser_app"] == APP
    assert (
        client.post(BASE + "/run", headers=headers, json=BODY | {"browser": True}).status_code
        == 200
    )
    assert APP in json.loads(upstream[-1].content)["messages"][0]["content"]
    calls = []
    revision = "b" * 32

    def respond(request):
        assert str(request.url) == "https://worker.example.org/step"
        assert (
            request.headers["authorization"] == "Bearer " + config.browser_secret.get_secret_value()
        )
        assert not {"cookie", "x-csrf-token", "x-xfield-key"}.intersection(request.headers)
        data = json.loads(request.content)
        assert data["channel"] != COMMAND["channel"]
        calls.append(data)
        if len(calls) > 1:
            return httpx.Response(409)
        return httpx.Response(
            200,
            stream=httpx.ByteStream(
                json.dumps({"revision": revision, "image": "/9j/AA=="}).encode()
            ),
        )

    original = httpx.AsyncClient
    monkeypatch.setattr(
        httpx,
        "AsyncClient",
        lambda **kwargs: original(transport=httpx.MockTransport(respond), **kwargs),
    )
    assert post(COMMAND["step"]).json()["revision"] == revision
    point = {"action": "tap", "revision": revision, "x": 1279, "y": 799}
    for invalid in (
        {"action": "launch", "url": "https://other.example.org/"},
        point | {"x": 1280},
        point | {"y": -1},
        point | {"x": False},
        point | {"script": "alert()"},
        {"action": "type", "text": "a\n", "revision": revision},
        {"action": "key", "key": "Control+V", "revision": revision},
    ):
        assert post(invalid).status_code == 422
    assert post(point).status_code == 409
    assert len(calls) == 2 and calls[0]["channel"] == calls[1]["channel"]


@pytest.mark.parametrize("reason", ["length", "stop"])
def test_empty_model_reply(client, owner_signed_in, monkeypatch, reason):
    def respond(req):
        if req.url.path.endswith("/models"):
            return httpx.Response(200, json={"data": [{"id": KIMI, "name": REFERENCE[0].name}]})
        item = {"choices": [{"delta": {"reasoning": "hidden"}, "finish_reason": reason}]}
        return httpx.Response(200, text="data: " + json.dumps(item) + "\n\ndata: [DONE]\n\n")

    monkeypatch.setattr(
        studio, "client", lambda secret: httpx.AsyncClient(transport=httpx.MockTransport(respond))
    )
    reply = client.post(
        BASE + "/run", headers=owner_signed_in | {"X-XField-Key": "fixture"}, json=BODY
    )
    assert reply.status_code == 200 and "hidden" not in reply.text
    message = json.loads(reply.text.splitlines()[-1])["error"]
    assert ("output limit" in message) == (reason == "length")
