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
