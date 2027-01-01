"""Owner-only Local CAD from Studio through network-free edits and downloads."""

from pathlib import Path

import pytest
from playwright.sync_api import expect, sync_playwright
from test_browser import browser_server as browser_server

pytestmark = pytest.mark.browser


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
@pytest.mark.parametrize("kind,width", [("chromium", 1440), ("webkit", 390)])
def test_local_cad(browser_server, kind, width, tmp_path):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = getattr(pw, kind).launch()
        studio = browser.new_page(viewport={"width": width, "height": 900})
        studio.goto(origin + "/studio")
        studio.get_by_label("Email address", exact=True).fill("owner-fixture@example.com")
        studio.get_by_label("Password", exact=True).fill("Test-only passphrase 847!")
        studio.locator("#auth-submit").click()
        expect(studio.locator("#context")).to_have_text("1M context")

        def open_cad():
            if width < 800:
                studio.locator("#expand").click()
            studio.get_by_role("button", name="Local CAD").click()
            expect(studio.get_by_role("dialog", name="Local CAD")).to_be_visible()
            expect(studio).to_have_url(origin + "/studio")
            assert studio.context.pages == [studio]

        studio.locator("#prompt").fill("Keep the draft")
        assert not studio.locator("#cad-workspace iframe").count()
        requests = []
        studio.context.on("request", lambda req: requests.append(req.url))
        errors = []
        studio.on("pageerror", lambda exc: errors.append(str(exc)))
        open_cad()
        page = studio.frame_locator("#cad-workspace iframe")
        expect(studio.locator("#cad-workspace iframe")).to_have_attribute("src", "/studio/cad")
        export = page.locator("#export")
        expect(export).to_be_enabled(timeout=30000)
        assert all(url.startswith(origin + "/") and "/api/" not in url for url in requests)
        assert page.locator("html").evaluate("e => e.scrollWidth <= innerWidth")
        expect(studio.get_by_role("button", name="Back to chat")).to_be_visible()
        if kind == "chromium":
            expect(page.locator("#size")).to_have_text("304.8 × 50.8 × 101.6 mm")
        path = Path("test-results")
        path.mkdir(exist_ok=True)
        studio.screenshot(path=str(path / f"local-cad-{kind}.png"), full_page=True)
        requests.clear()
        studio.context.set_offline(True)
        page.get_by_label("Quick part").fill("12 x 4 x 2 in block saying DAN")
        page.get_by_role("button", name="Create", exact=True).click()
        expect(page.get_by_label("Label", exact=True)).to_have_value("DAN", timeout=15000)
        page.get_by_label("Length", exact=True).fill("250")
        studio.get_by_role("button", name="Back to chat").click()
        expect(studio.locator("#prompt")).to_have_value("Keep the draft")
        open_cad()
        expect(page.get_by_label("Length", exact=True)).to_have_value("250")
        expect(export).to_be_disabled()
        page.locator("#render").click()
        expect(export).to_be_enabled(timeout=15000)
        with studio.expect_download() as part:
            export.click()
        assert b"facet normal" in Path(part.value.path()).read_bytes()
        with studio.expect_download() as script:
            page.locator("#save").click()
        assert "length = 250;" in Path(script.value.path()).read_text()
        page.locator("#example").select_option("plate")
        expect(export).to_have_text("Export DXF", timeout=15000)
        expect(page.locator("#drawing")).to_be_visible()
        page.locator("#drawing").evaluate("img => img.decode()")
        with studio.expect_download() as drawing:
            export.click()
        assert b"ENTITIES" in Path(drawing.value.path()).read_bytes()
        page.locator("#code").fill("bad syntax !")
        page.locator("#render").click()
        expect(page.locator("#status")).to_contain_text("ERROR")
        expect(export).to_be_disabled()
        assert not requests
        # WebKit's emulated offline mode also disables local FileReader I/O,
        # even on a blank page. Block and record every request during import.
        if kind == "webkit":
            studio.context.route("**/*", lambda route: route.abort())
            studio.context.set_offline(False)
        model = tmp_path / "model.scad"
        model.write_text("include <BOSL2/std.scad>\ncuboid([10,20,30]);")
        page.locator("#file").set_input_files(model)
        expect(page.locator("#status")).to_contain_text("Ready", timeout=15000)
        expect(export).to_have_text("Export STL")
        expect(export).to_be_enabled()
        assert not requests
        studio.context.set_offline(False)
        if kind == "webkit":
            studio.context.unroute("**/*")
        studio.goto(origin + "/studio/cad")
        expect(studio.get_by_role("link", name="Back to AI Studio")).to_be_visible()
        expect(studio.locator("#export")).to_be_enabled(timeout=30000)
        assert not errors
        browser.close()
