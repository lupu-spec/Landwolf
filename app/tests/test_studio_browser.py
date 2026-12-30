"""CRM entry, model switching, private tab state and handoff across phone and desktop."""

import json
from pathlib import Path

import pytest
from playwright.sync_api import expect, sync_playwright
from test_browser import browser_server as browser_server

pytestmark = pytest.mark.browser


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
@pytest.mark.parametrize("kind,width", [("chromium", 1440), ("webkit", 390)])
def test_studio(browser_server, kind, width):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = getattr(pw, kind).launch()
        page = browser.new_page(viewport={"width": width, "height": 900})
        page_errors = []
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.goto(origin + "/studio")
        expect(page).to_have_url(origin + "/?open=studio")
        page.get_by_label("Email address", exact=True).fill("owner-fixture@example.com")
        page.get_by_label("Password", exact=True).fill("Test-only passphrase 847!")
        page.locator("#auth-submit").click()
        expect(page).to_have_url(origin + "/studio")
        expect(page.locator("#context")).to_have_text("1M context")
        expect(page).to_have_title("LandWolf AI Studio")
        expect(page.locator("#stage")).to_have_accessible_name("LandWolf AI Studio")
        logo = page.locator("#welcome").get_by_role("img", name="LandWolf", exact=True)
        expect(logo).to_be_visible()
        expect(logo).to_have_attribute("src", "/assets/landwolf-logo.webp")
        expect(logo).to_have_js_property("naturalWidth", 1536)
        assert logo.evaluate("img => Math.abs(img.clientWidth - 3 * img.clientHeight) <= 2")
        assert "brutal" not in page.locator("body").inner_text().lower()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        output = Path("test-results")
        output.mkdir(exist_ok=True)
        page.screenshot(path=str(output / f"studio-{kind}.png"))
        page.locator("#picker").click()
        page.get_by_label("Search models").fill("5.4")
        page.locator(".model-row button").first.click()
        expect(page.locator("#model-name")).to_have_text("GLM 5.4")
        page.locator('[data-mode="image"]').click()
        expect(page.locator("#model-name")).to_have_text("Krea 2")
        page.locator('[data-mode="video"]').click()
        expect(page.locator("#model-name")).to_have_text("LTX-2.3")
        page.locator('[data-mode="chat"]').click()
        page.locator("#handoff").click()
        page.get_by_role("button", name="Import", exact=True).click()
        page.get_by_label("From ChatGPT or Codex", exact=True).fill("Review my patch")
        page.get_by_role("button", name="Add to draft").click()
        expect(page.locator("#prompt")).to_have_value("Review my patch")
        page.locator("#send").click()
        expect(page.locator("#dialog-title")).to_have_text("XField connection")
        page.locator("#close").click()
        page.locator("#handoff").click()
        with page.expect_download() as event:
            page.get_by_role("button", name="Save transcript .json").click()
        packet = json.loads(Path(event.value.path()).read_text())
        assert packet["draft"] == "Review my patch"
        page.locator("#close").click()
        if width < 800:
            page.locator("#expand").click()
        page.locator(".identity a").click()
        expect(page.get_by_role("link", name="Open LandWolf AI Studio")).to_be_visible()
        page.get_by_role("link", name="Open LandWolf AI Studio").click()
        expect(page.locator("#context")).to_have_text("1M context")
        expect(page.locator("#prompt")).to_have_value("")
        if width < 800:
            page.locator("#expand").click()
        page.locator("#logout").click()
        expect(page).to_have_url(origin + "/")
        assert not page_errors
        browser.close()


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
def test_studio_stream_and_handoff(browser_server):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        page.goto(origin + "/studio")
        page.get_by_label("Email address", exact=True).fill("owner-fixture@example.com")
        page.get_by_label("Password", exact=True).fill("Test-only passphrase 847!")
        page.locator("#auth-submit").click()
        expect(page.locator("#context")).to_have_text("1M context")
        sent = []

        def models(route):
            reply = route.fetch(headers={**route.request.headers, "x-xfield-key": ""})
            data = reply.json()
            route.fulfill(json=data | {"source": "tab"})

        def run(route):
            sent.append(route.request.post_data_json)
            route.fulfill(
                body='{"text":"<img src=x>"}\n{"text":" Done."}\n{"done":true}\n',
                content_type="application/x-ndjson",
            )

        page.route("**/api/admin/studio/models", models)
        page.route("**/api/admin/studio/run", run)
        page.locator("#connect").click()
        page.get_by_label("API key", exact=True).fill("fixture")
        page.get_by_role("button", name="Connect", exact=True).click()
        expect(page.locator("#connection")).to_have_text("API connected")
        page.locator("#prompt").fill("Initial message")
        page.locator("#send").click()
        expect(page.locator(".assistant")).to_contain_text("<img src=x> Done.")
        assert not page.locator(".assistant img").count()
        page.locator("#picker").click()
        page.locator(".model-row button").filter(has_text="GLM 5.4").click()
        page.locator("#prompt").fill("Second opinion")
        page.locator("#send").click()
        expect(page.locator(".assistant")).to_have_count(2)
        page.locator("#handoff").click()
        brief = page.get_by_label("Editable handoff").input_value()
        assert "Initial message" in brief and "Second opinion" in brief and "fixture" not in brief
        assert sent[0]["max_tokens"] == 1024
        assert sent[1]["model"] == "glm-5.4-uncensored" and len(sent[1]["messages"]) == 3
        assert "fixture" not in page.evaluate("JSON.stringify([localStorage,sessionStorage])")
        browser.close()
