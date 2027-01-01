"""The same login must respect the chosen workspace and its server-side access checks."""

from pathlib import Path

import pytest
from playwright.sync_api import expect, sync_playwright
from test_browser import browser_server as browser_server

pytestmark = [
    pytest.mark.browser,
    pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True),
]


def sign_in(page, email="owner-fixture@example.com"):
    page.get_by_label("Email address", exact=True).fill(email)
    page.get_by_label("Password", exact=True).fill("Test-only passphrase 847!")
    page.locator("#auth-submit").click()


@pytest.mark.parametrize("engine,width", [("chromium", 1440), ("webkit", 390)])
def test_workspace_choice_and_owner_login(browser_server, engine, width):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width": width, "height": 920})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(origin)
        choice = page.get_by_role("group", name="Choose your workspace")
        search = choice.get_by_role("radio", name="LandWolf Property Search")
        studio = choice.get_by_role("radio", name="LandWolf AI Studio")
        logo = page.get_by_role("link", name="LandWolf home").locator("img")
        expect(logo).to_have_js_property("naturalWidth", 1536)
        assert logo.evaluate("""img => Math.abs(img.getBoundingClientRect().left
                                + img.clientWidth / 2 - innerWidth / 2) <= 1""")
        expect(page.locator("#studio-landscape")).to_have_css("position", "fixed")
        assert page.locator("#studio-landscape").evaluate("c => c.width >= innerWidth")
        expect(search).to_be_checked()
        expect(studio).not_to_be_checked()
        expect(page.locator("#auth-submit")).to_have_accessible_name("Sign in to Property Search")
        assert "brutal" not in page.locator("body").inner_text().lower()
        output = Path("test-results")
        output.mkdir(exist_ok=True)
        page.screenshot(path=output / f"landing-search-{engine}.png")
        page.get_by_role("button", name="Create account", exact=True).click()
        expect(page.locator("#registration-profile")).to_be_visible()
        page.locator("#studio-name").click()
        expect(studio).to_be_checked()
        expect(page).to_have_url(origin + "/?open=studio")
        expect(page.locator("#register-tab")).to_be_hidden()
        expect(page.locator("#registration-profile")).to_have_js_property("disabled", True)
        expect(page.locator("#signup-name")).to_be_disabled()
        expect(page.locator("#property-terms")).to_be_hidden()
        expect(page.locator("#password")).to_have_attribute("autocomplete", "current-password")
        expect(page.locator("#auth-submit")).to_have_accessible_name("Sign in to AI Studio")
        expect(page.locator("#studio-access")).to_contain_text("L91 owner account")
        page.emulate_media(color_scheme="dark")
        page.reload()
        expect(studio).to_be_checked()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path=output / f"landing-studio-{engine}.png")
        sign_in(page, "unknown-fixture@example.com")
        expect(page.locator("#auth-message")).not_to_be_empty()
        expect(studio).to_be_checked()
        expect(page.locator("#auth-submit")).to_be_enabled()
        sign_in(page)
        expect(page).to_have_url(origin + "/studio")
        expect(page.locator("#stage")).to_have_accessible_name("LandWolf AI Studio")
        assert not errors
        browser.close()


def test_change_studio_link_to_search_and_ignore_unknown_destination(browser_server):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 320, "height": 812})
        page.goto(origin + "/?open=https://example.com/")
        expect(page.locator("#property-option")).to_be_checked()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.goto(origin + "/studio")
        expect(page.locator("#studio-option")).to_be_checked()
        page.locator("#studio-option").press("ArrowLeft")
        expect(page.locator("#property-option")).to_be_checked()
        expect(page).to_have_url(origin + "/")
        expect(page.locator("#register-tab")).to_be_visible()
        sign_in(page)
        expect(page.locator(".property-card").first).to_be_visible()
        expect(page.locator("#crm-nav")).to_be_visible()
        browser.close()


def test_restricted_studio_access_can_continue_or_sign_out(browser_server):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        page.goto(origin)
        page.locator("#register-tab").click()
        page.locator("#signup-name").fill("Fixture Customer")
        page.locator("#signup-use").select_option("investing")
        customer = "landing-fixture@example.com"
        sign_in(page, customer)
        expect(page.locator(".property-card").first).to_be_visible()
        page.locator("#signout").click()
        page.locator("#studio-option").check()
        sign_in(page, customer)
        expect(page.locator("#studio-denied")).to_be_visible()
        expect(page.locator("#workspace")).to_be_hidden()
        assert page.request.get(origin + "/studio").status == 403
        page.get_by_role("link", name="Continue to Property Search").click()
        expect(page.locator(".property-card").first).to_be_visible()
        expect(page.locator("#crm-nav")).to_be_hidden()
        page.goto(origin)
        expect(page.locator(".property-card").first).to_be_visible()
        expect(page.locator("#workspace-picker")).to_be_hidden()
        expect(page.locator("#switch-workspace")).to_be_hidden()
        page.goto(origin + "/?open=studio")
        expect(page.locator("#studio-denied")).to_be_visible()
        page.locator("#signout").click()
        expect(page.locator("#auth-form")).to_be_visible()
        expect(page.locator("#property-option")).to_be_checked()
        expect(page.locator("#email")).to_have_value("")
        expect(page).to_have_url(origin + "/")
        browser.close()


@pytest.mark.parametrize("engine,width", [("chromium", 1440), ("webkit", 390)])
def test_owner_chooses_workspace_with_same_session(browser_server, engine, width):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width": width, "height": 880})
        errors, requests = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(origin)
        sign_in(page)
        expect(page.locator(".property-card").first).to_be_visible()
        expect(page).to_have_url(origin + "/?open=property")
        session = page.request.get(origin + "/api/session").json()
        assert session["authenticated"] and session["is_owner"]
        page.on("request", lambda req: requests.append(req.url))
        page.reload()
        expect(page.locator(".property-card").first).to_be_visible()
        output = Path("test-results")
        output.mkdir(exist_ok=True)
        switch = page.get_by_text("Switch Workspace", exact=True)
        expect(switch).to_be_visible()
        page.screenshot(path=output / f"switch-property-{engine}.png")
        requests.clear()
        switch.click()
        picker = page.get_by_role("navigation", name="Choose your workspace")
        expect(picker).to_be_visible()
        expect(page).to_have_url(origin + "/")
        expect(page.locator("#picker-email")).to_have_text(session["email"])
        expect(page.locator("#auth-form")).to_be_hidden()
        expect(page.locator("#main-nav")).to_be_hidden()
        expect(page.locator("#workspace")).to_be_hidden()
        page.reload()
        expect(picker).to_be_visible()
        assert not any("/api/source-options" in url or "/api/listings" in url for url in requests)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path=output / f"picker-{engine}.png")
        studio = picker.get_by_role("link", name="AI Studio")
        studio.focus()
        page.keyboard.press("Enter")
        expect(page).to_have_url(origin + "/studio")
        expect(page.locator("#context")).to_have_text("1M context")
        expect(page.locator("#prompt")).to_be_editable()

        def open_sidebar():
            if page.locator("#expand").is_visible():
                page.locator("#expand").click()
            expect(switch).to_be_in_viewport()

        open_sidebar()
        page.screenshot(path=output / f"switch-studio-{engine}.png")
        switch.click()
        expect(picker).to_be_visible()
        picker.get_by_role("link", name="Property Search").click()
        expect(page.locator(".property-card").first).to_be_visible()
        expect(page).to_have_url(origin + "/?open=property")
        page.goto(origin + "/?open=studio")
        expect(page).to_have_url(origin + "/studio")
        expect(page.locator("#context")).to_have_text("1M context")
        page.locator("#prompt").fill("Keep my draft")
        expect(page.locator("#prompt")).to_have_value("Keep my draft")
        open_sidebar()
        switch.click()
        expect(page.get_by_role("dialog", name="Switch workspace?")).to_be_visible()
        page.get_by_role("button", name="Stay in Studio").click()
        expect(page.locator("#prompt")).to_have_value("Keep my draft")
        open_sidebar()
        switch.click()
        with page.expect_popup() as opened:
            page.get_by_role("link", name="Open chooser in a new tab").click()
        other = opened.value
        expect(other.locator("#workspace-picker")).to_be_visible()
        other.close()
        expect(page.locator("#prompt")).to_have_value("Keep my draft")
        open_sidebar()
        switch.click()
        page.get_by_role("button", name="Leave Studio").click()
        expect(picker).to_be_visible()
        page.goto(origin + "/?open=crm")
        expect(page.locator("#crm-panel")).to_be_visible()
        page.goto(origin + "/?open=https://example.com")
        expect(picker).to_be_visible()
        assert page.url.startswith(origin + "/?")
        current = page.request.get(origin + "/api/session").json()
        assert current["authenticated"] and current["is_owner"]
        assert bool(current["csrf"] == session["csrf"])
        assert not any("/api/auth/" in url for url in requests)
        page.get_by_role("button", name="Sign out", exact=True).click()
        expect(page.locator("#auth-form")).to_be_visible()
        expect(page.locator("#picker-email")).to_be_empty()
        expect(page.locator("#workspace-picker")).to_be_hidden()
        expect(page).to_have_url(origin + "/")
        assert not page.request.get(origin + "/api/session").json()["authenticated"]
        page.reload()
        expect(page.locator("#login-tab")).to_be_visible()
        assert not errors
        browser.close()


def test_chooser_session_expiry_and_billing_return(browser_server):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 320, "height": 660})
        page.goto(origin + "/?open=studio")
        sign_in(page)
        expect(page).to_have_url(origin + "/studio")
        page.goto(origin + "/?billing=return")
        expect(page.locator(".property-card").first).to_be_visible()
        page.goto(origin)
        expect(page.locator("#workspace-picker")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.context.clear_cookies()
        page.locator("#open-studio").click()
        expect(page).to_have_url(origin + "/?open=studio")
        expect(page.locator("#studio-option")).to_be_checked()
        expect(page.locator("#auth-form")).to_be_visible()
        expect(page.locator("#workspace-picker")).to_be_hidden()
        page.route("**/api/session", lambda route: route.abort())
        page.goto(origin)
        expect(page.locator("#auth-message")).to_contain_text("Unable to reach LandWolf")
        expect(page.locator("#login-tab")).to_be_visible()
        expect(page.locator("#workspace-picker")).to_be_hidden()
        browser.close()
