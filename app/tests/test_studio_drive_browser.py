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
