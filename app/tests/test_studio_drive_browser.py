"""Explicit, single-step browser control using an isolated CRM account and tab events."""

import json

import pytest
from playwright.sync_api import expect, sync_playwright
from test_browser import browser_server as browser_server

pytestmark = pytest.mark.browser


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
def test_review_then_continue_once(browser_server):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        sent = []

        def models(route):
            response = route.fetch(headers={**route.request.headers, "x-xfield-key": ""})
            route.fulfill(json=response.json() | {"source": "server"})

        def run(route):
            sent.append(route.request.post_data_json)
            action = {"action": "click", "id": 1 if len(sent) == 1 else 42}
            text = "Review the zoning map.\n\n```landwolf\n" + json.dumps(action) + "\n```"
            route.fulfill(
                body=json.dumps({"text": text}) + '\n{"done":true}\n',
                content_type="application/x-ndjson",
            )

        page.route("**/api/admin/studio/models", models)
        page.route("**/api/admin/studio/run", run)
        page.goto(origin + "/studio")
        page.locator("#email").fill("owner-fixture@example.com")
        page.locator("#password").fill("Test-only passphrase 847!")
        page.locator("#auth-submit").click()
        expect(page.locator("#connection")).to_have_text("API connected")
        tab = {
            "url": "https://viewer.example.org/map",
            "title": "Map",
            "text": "Lot index",
            "selection": "",
            "items": [{"id": 1, "kind": "click", "label": "View map", "path": ""}],
        }
        page.evaluate(
            """data=>{
            window.steps=[];
            document.addEventListener('landwolf-drive',event=>window.steps.push(JSON.parse(event.detail)));
            document.dispatchEvent(new CustomEvent("landwolf-tab",{detail:JSON.stringify(data)}))
        }""",
            {"type": "page", "page": tab},
        )
        notes = page.get_by_label("Page text to share")
        expect(notes).to_have_value("Lot index")
        notes.fill("Edited selection")
        page.get_by_role("button", name="Use in chat").click()
        assert not sent
        page.locator("#prompt").fill("Open the map")
        page.locator("#send").click()
        card = page.locator(".drive-step")
        expect(card).to_contain_text("View map")
        assert sent[0]["browser"] is True
        assert sent[0]["pages"] == [
            {"url": tab["url"], "title": "Map", "snippet": "Edited selection"}
        ]
        assert "Lot index" not in json.dumps(sent[0])
        approve = card.get_by_role("button", name="Approve and continue")
        approve.evaluate("e=>e.click()")
        assert not page.evaluate("window.steps")
        approve.click()
        steps = page.evaluate("window.steps")
        assert len(steps) == 1 and steps[0]["action"] == "click" and steps[0]["id"] == 1
        assert len(sent) == 1
        dispatch = """data=>document.dispatchEvent(new CustomEvent("landwolf-tab",
            {detail:JSON.stringify(data)}))"""
        after = {"type": "page", "page": tab | {"text": "Updated map"}}
        page.evaluate(dispatch, after | {"requestId": "unrelated"})
        assert len(sent) == 1
        page.evaluate(dispatch, after | {"requestId": steps[0]["requestId"]})
        expect(page.locator(".assistant")).to_have_count(2)
        expect(page.locator("#send")).to_have_accessible_name("Send message")
        assert len(sent) == 2 and "Updated map" in sent[1]["messages"][-1]["content"]
        expect(card).to_have_count(0)
        page.evaluate(dispatch, after | {"requestId": steps[0]["requestId"]})
        assert len(sent) == 2 and len(page.evaluate("window.steps")) == 1
        page.locator("#prompt").fill("Use the browser to check the latest view")
        page.locator("#send").click()
        expect(page.locator(".tab-review")).to_contain_text("Updated map")
        share = page.get_by_role("button", name="Share and send")
        share.evaluate("button=>button.click()")
        assert len(sent) == 2
        page.evaluate(dispatch, after | {"page": tab | {"text": "Changed again"}})
        share.click()
        expect(page.locator("#feedback")).to_contain_text("The tab changed.")
        assert len(sent) == 2
        page.locator("#close").click()
        page.locator("#send").click()
        expect(page.locator(".tab-review")).to_contain_text("Changed again")
        share.click()
        expect(page.locator(".assistant")).to_have_count(3)
        expect(page.locator("#send")).to_have_accessible_name("Send message")
        assert len(sent) == 3 and "Changed again" in sent[-1]["messages"][-1]["content"]
        page.get_by_role("button", name="Disconnect", exact=True).click()
        expect(notes).to_have_value("")
        assert page.evaluate("window.steps.at(-1).action") == "stop"
        browser.close()


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
def test_review_public_research(browser_server):
    from test_studio_browser import connected_studio

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        sent, queries, reads, frames = [], [], [], []
        site = "https://maps.example.org/record"
        search = {"action": "search", "query": "public plans"}
        plans = [
            search,
            search,
            search,
            {"action": "open", "url": site},
            {"action": "open", "url": site + "/fail"},
            {"action": "click", "id": 1},
            {"action": "open", "url": "http://local.test"},
            {"action": "search", "query": "x" * 301},
            search | {"unsafe": "extra"},
            {"action": "scroll", "direction": "down"},
            {"action": "fill", "id": 1, "text": "unavailable"},
        ]

        def run(route):
            plan = plans[len(sent)]
            sent.append(route.request.post_data_json)
            text = "Check the record.\n\n```landwolf\n" + json.dumps(plan) + "\n```"
            route.fulfill(body=json.dumps({"text": text}) + '\n{"done":true}\n')

        def index(route):
            queries.append(route.request.post_data_json)
            route.fulfill(
                json={
                    "sources": [{"title": "Plans", "url": site, "date": "", "snippet": "Boundary"}]
                }
            )

        def read(route):
            reads.append(route.request.post_data_json)
            if len(reads) > 1:
                route.fulfill(status=502, json={})
                return
            route.fulfill(
                json={
                    "title": "Plans",
                    "url": site,
                    "text": "Verified page extract",
                    "frame_allowed": True,
                }
            )

        def preview(route):
            frames.append(route.request.url)
            route.abort()

        page.route("**/api/admin/studio/run", run)
        page.route("**/api/admin/studio/search", index)
        page.route("**/api/admin/studio/read", read)
        page.route("https://maps.example.org/**", preview)
        connected_studio(page, browser_server[0])
        approve = page.get_by_role("button", name="Approve step")
        panel = page.locator("#browser-pane")
        prompt = page.locator("#prompt")

        def ask(n):
            prompt.fill("Check records")
            page.locator("#send").click()
            expect(page.locator(".assistant")).to_have_count(n)
            expect(page.locator("#send")).to_have_accessible_name("Send message")

        ask(1)
        expect(approve).to_have_count(0)
        page.locator("#web-search").click()
        page.locator("#query").fill("maps")
        ask(2)
        expect(approve).to_be_visible()
        page.get_by_role("button", name="Dismiss", exact=True).click()
        expect(panel).not_to_be_visible()
        expect(approve).to_have_count(0)
        ask(3)
        assert "search" not in sent[-1] and sent[-1]["browser"]
        approve.evaluate("b=>b.click()")
        assert not queries and not reads
        approve.click()
        expect(panel).to_contain_text("Boundary")
        assert queries == [{"query": "public plans", "scope": "web"}] and len(sent) == 3
        ask(4)
        expect(approve).to_be_visible()
        assert not reads
        expect(page.get_by_role("button", name="Approve and continue")).to_have_count(0)
        approve.click()
        expect(panel.locator(".reader-body")).to_be_visible()
        expect(page.locator("#attachments")).to_contain_text("maps.example.org.json")
        assert reads == [{"url": site}] and not frames and len(sent) == 4
        expect(page.locator("#save-state")).to_have_text("Saved locally")
        # Observe the guard in the same task as a draft change, before encryption resolves.
        assert prompt.evaluate("""input=>{
            input.value="Included with the page";
            input.dispatchEvent(new Event("input",{bubbles:true}));
            return !window.dispatchEvent(new Event("beforeunload",{cancelable:true}));
        }""")
        expect(page.locator("#save-state")).to_have_text("Saved locally")
        assert page.evaluate("dispatchEvent(new Event('beforeunload',{cancelable:true}))")
        page.reload()
        expect(prompt).to_have_value("Included with the page")
        expect(page.locator("#attachments")).to_contain_text("maps.example.org.json")
        expect(panel.locator(".browse-address input")).to_have_value(site)
        expect(approve).to_have_count(0)
        assert reads == [{"url": site}] and not frames and len(sent) == 4
        ask(5)
        assert sent[-1]["pages"] == [
            {"url": site, "title": "Plans", "snippet": "Verified page extract"}
        ]
        assert "Verified page extract" in sent[-1]["messages"][-1]["content"]
        prompt.fill("Keep my unrelated draft")
        approve.click()
        expect(panel.locator(".pane-note")).to_contain_text("Reader unavailable")
        expect(prompt).to_have_value("Keep my unrelated draft")
        expect(page.locator(".file-chip")).to_have_count(0)
        assert len(sent) == 5 and len(reads) == 2 and not frames
        for n in range(6, len(plans) + 1):
            ask(n)
            expect(approve).to_have_count(0)
        assert len(queries) == 1 and len(reads) == 2
        browser.close()


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
@pytest.mark.parametrize("kind,width", [("chromium", 1280), ("webkit", 820)])
def test_prompt_repo_and_live_browser(browser_server, kind, width):
    from base64 import b64encode
    from pathlib import Path

    repo = "https://github.com/dumblob/benchup-editor"
    file = repo + "/blob/main/docs/help.md"
    app = "https://canvas.example.org/play/"
    sent, reads, steps = [], [], []
    plans = [
        {"action": "open", "url": file},
        {"action": "launch", "url": app},
        {"action": "tap", "x": 124, "y": 82},
        {"action": "drag", "x": 24, "y": 32, "toX": 1280, "toY": 1},
    ]

    def read(route):
        assert "x-xfield-key" not in route.request.headers
        url = route.request.post_data_json["url"]
        reads.append(url)
        if len(reads) == 1:
            route.fulfill(status=502, json={"detail": "Public repository unavailable."})
            return
        route.fulfill(
            json={
                "url": url,
                "title": "Editor",
                "text": "README\n" + file + "\n" + app if url == repo else "Select Rectangle",
                "frame_allowed": False,
            }
        )

    def models(route):
        data = route.fetch(headers={**route.request.headers, "x-xfield-key": ""}).json()
        route.fulfill(json=data | {"source": "server", "browser_app": app})

    def run(route):
        proposal = plans[len(sent)]
        sent.append(route.request.post_data_json)
        text = "Check this next step.\n\n```landwolf\n" + json.dumps(proposal) + "\n```"
        route.fulfill(body=json.dumps({"text": text}) + '\n{"done":true}\n')

    with sync_playwright() as pw:
        browser = getattr(pw, kind).launch()
        page = browser.new_page(viewport={"width": width, "height": 900})
        # Use a desktop-shaped image even when the Studio viewport is tablet-sized.
        screen = browser.new_page(viewport={"width": 1280, "height": 800})
        screen.set_content("""<body style="margin:0;background:#18212d;color:#c5d4ec">
            <div style="padding:60px 86px;font:32px system-ui">Rectangle</div>
            <div style="height:540px;background:#27374a"></div></body>""")
        image = b64encode(screen.screenshot(type="jpeg")).decode("ascii")
        screen.close()

        def worker(route):
            assert "x-xfield-key" not in route.request.headers
            data = route.request.post_data_json
            steps.append(data)
            route.fulfill(json={"revision": str(len(steps)) * 32, "image": image})

        page.route("**/api/admin/studio/models", models)
        page.route("**/api/admin/studio/run", run)
        page.route("**/api/admin/studio/read", read)
        page.route("**/api/admin/studio/browser", worker)
        page.goto(browser_server[0] + "/studio")
        page.locator("#email").fill("owner-fixture@example.com")
        page.locator("#password").fill("Test-only passphrase 847!")
        page.locator("#auth-submit").click()
        expect(page.locator("#connection")).to_have_text("API connected")
        prompt = page.locator("#prompt")
        goal = "Use the repo: " + repo + ' to generate a 12" x 4" x 2" block of wood that says DAN.'
        prompt.fill(goal)
        page.locator("#send").click()
        open_link = page.get_by_role("button", name="Open and send")
        expect(page.locator("#dialog")).to_contain_text(repo)
        open_link.evaluate("b=>b.click()")
        assert reads == sent == []
        page.get_by_role("button", name="Cancel", exact=True).click()
        expect(prompt).to_have_value(goal)
        page.locator("#send").click()
        open_link.click()
        expect(page.locator("#notice")).to_have_text("Public repository unavailable.")
        assert reads == [repo] and not sent
        expect(prompt).to_have_value(goal)
        page.locator("#send").click()
        open_link.click()
        card = page.locator(".drive-step")
        expect(card).to_contain_text(file)
        assert sent[0]["browser"] and sent[0]["max_tokens"] == 8192
        assert sent[0]["pages"][0]["url"] == repo and file in sent[0]["messages"][0]["content"]
        assert reads == [repo, repo] and not steps
        assert not page.locator("#browser-pane iframe").get_attribute("src")
        approve = card.get_by_role("button", name="Approve and continue")
        approve.click()
        expect(card).to_contain_text("Start an isolated browser")
        assert reads == [repo, repo, file] and not steps and len(sent) == 2
        assert "Select Rectangle" in sent[1]["messages"][-1]["content"]
        approve.evaluate("b=>b.click()")
        assert not steps
        approve.click()
        expect(card).to_contain_text("Click at 124, 82")
        assert steps[0]["step"] == plans[1]
        assert len(sent) == 3 and sent[2]["messages"][-1]["files"] == [
            "data:image/jpeg;base64," + image
        ]
        assert steps[0]["channel"] not in json.dumps(sent)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        Path("test-results").mkdir(exist_ok=True)
        page.screenshot(path=f"test-results/browser-approval-{kind}.png")
        prompt.fill("Keep this draft")
        approve.click()
        expect(prompt).to_have_value("Keep this draft")
        assert len(steps) == 1
        prompt.fill("")
        approve.click()
        expect(page.locator(".assistant")).to_have_count(4)
        expect(page.locator("#send")).to_have_accessible_name("Send message")
        expect(card).to_have_count(0)
        assert steps[1]["step"] == plans[2] | {"revision": "1" * 32}
        assert steps[1]["channel"] == steps[0]["channel"]
        assert len(sent) == 4 and json.dumps(sent[-1]).count(image) == 1
        if width < 880:
            page.locator("#show-browser").click()
        page.get_by_role("button", name="End session").click()
        expect(page.locator(".live-browser")).to_be_hidden()
        expect(page.locator("#save-state")).to_have_text("Saved locally")
        page.reload()
        expect(page.locator("#connection")).to_have_text("API connected")
        expect(page.locator(".live-browser")).to_be_hidden()
        assert [s["step"]["action"] for s in steps] == ["launch", "tap", "close"]
        assert len(sent) == 4 and len(reads) == 3
        browser.close()
