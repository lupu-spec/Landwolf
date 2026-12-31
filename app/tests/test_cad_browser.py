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
        if width < 800:
            studio.locator("#expand").click()
        requests = []
        studio.context.on("request", lambda req: requests.append(req.url))
        with studio.expect_popup() as opened:
            studio.get_by_role("link", name="Local CAD").click()
        page = opened.value
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        expect(page).to_have_url(origin + "/studio/cad")
        export = page.locator("#export")
        expect(export).to_be_enabled(timeout=30000)
        assert all(url.startswith(origin + "/") and "/api/" not in url for url in requests)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if kind == "chromium":
            expect(page.locator("#size")).to_have_text("304.8 × 50.8 × 101.6 mm")
        path = Path("test-results")
        path.mkdir(exist_ok=True)
        page.screenshot(path=str(path / f"local-cad-{kind}.png"), full_page=True)
        requests.clear()
        studio.context.set_offline(True)
        page.get_by_label("Length", exact=True).fill("250")
        expect(export).to_be_disabled()
        page.locator("#render").click()
        expect(export).to_be_enabled(timeout=15000)
        with page.expect_download() as part:
            export.click()
        assert b"facet normal" in Path(part.value.path()).read_bytes()
        with page.expect_download() as script:
            page.locator("#save").click()
        assert "length = 250;" in Path(script.value.path()).read_text()
        page.locator("#example").select_option("plate")
        expect(export).to_have_text("Export DXF", timeout=15000)
        expect(page.locator("#drawing")).to_be_visible()
        page.wait_for_function("document.querySelector('#drawing').naturalWidth > 0", timeout=4000)
        with page.expect_download() as drawing:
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
        assert not errors
        browser.close()
