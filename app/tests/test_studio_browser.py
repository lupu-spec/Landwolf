"""CRM entry, model switching, private tab state and handoff across phone and desktop."""

import json
from pathlib import Path

import pytest
from playwright.sync_api import Error, expect, sync_playwright
from test_browser import browser_server as browser_server

pytestmark = pytest.mark.browser


def dock_popup(popup, name, pane):
    # Dock closes the clicked window. Chromium can report that close before
    # Playwright acknowledges the click. Require the close AND the visible dock.
    target = popup.get_by_role("button", name="Dock " + name, exact=True)
    expect(target).to_be_visible()
    expect(target).to_be_enabled()
    with popup.expect_event("close", timeout=5000):
        try:
            target.click()
        except Error as exc:
            if type(exc).__name__ != "TargetClosedError" or "performing click action" not in str(
                exc
            ):
                raise
    assert popup.is_closed()
    expect(pane).to_be_visible()
    expect(pane.get_by_role("button", name="Pop out " + name, exact=True)).to_be_visible()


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
        expect(page.locator("#prompt")).to_have_value("Review my patch")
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
        assert sent[0]["max_tokens"] == 8192
        assert sent[1]["model"] == "glm-5.4-uncensored" and len(sent[1]["messages"]) == 3
        assert "fixture" not in page.evaluate("JSON.stringify([localStorage,sessionStorage])")
        rows = page.evaluate(STUDIO_ROWS)
        assert len(rows) == 1 and rows[0]["fields"] == ["data", "iv"] and not rows[0]["containsKey"]
        page.unroute("**/api/admin/studio/models")
        page.reload()
        expect(page.locator(".assistant")).to_have_count(2)
        expect(page.locator("#connection")).to_have_text("Connect API")
        browser.close()


def office_example(entry, xml):
    from io import BytesIO
    from zipfile import ZIP_DEFLATED, ZipFile

    stream = BytesIO()
    with ZipFile(stream, mode="w", compression=ZIP_DEFLATED) as archive:
        archive.writestr(entry, xml)
    return stream.getvalue()


def pdf_example():
    # A one-page selectable-text PDF, independent of any installed fonts or office program.
    stream = b"BT /F1 12 Tf 30 150 Td (LandWolf PDF notes) Tj ET"
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] "
        b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Length %d >>\nstream\n" % len(stream) + stream + b"\nendstream",
    ]
    pdf = b"%PDF-1.4\n"
    rows = b"0000000000 65535 f \n"
    for i, obj in enumerate(objects, 1):
        rows += b"%010d 00000 n \n" % len(pdf)
        pdf += b"%d 0 obj\n" % i + obj + b"\nendobj\n"
    return (
        pdf
        + b"xref\n0 6\n"
        + rows
        + b"trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n%d\n%%%%EOF" % len(pdf)
    )


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
@pytest.mark.parametrize("kind,width", [("chromium", 1440), ("webkit", 390)])
def test_studio_web_and_documents(browser_server, kind, width):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = getattr(pw, kind).launch()
        page = browser.new_page(viewport={"width": width, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        sent = []
        source = {
            "title": "Mission update",
            "snippet": "Launch window",
            "url": "https://example.org/update",
            "date": "Today",
        }

        def models(route):
            data = route.fetch(headers={**route.request.headers, "x-xfield-key": ""}).json()
            route.fulfill(json=data | {"source": "server"})

        def run(route):
            request = route.request.post_data_json
            sent.append(request)
            if request.get("search", {}).get("query") == "no results":
                route.fulfill(status=502, json={"detail": "No usable search results."})
                return
            rows = [
                {"sources": [source]},
                {
                    "text": "## Report\n\nLaunch [1]\n\n|Type|Count|\n|---|---|\n|Tests|3|\n\n"
                    "<script>ignored</script>\n\n[bad](javascript:alert)"
                },
                {"done": True},
            ]
            route.fulfill(
                body="".join(json.dumps(r) + "\n" for r in rows),
                content_type="application/x-ndjson",
            )

        page.route("**/api/admin/studio/models", models)
        page.route("**/api/admin/studio/run", run)
        page.goto(origin + "/studio")
        page.locator("#email").fill("owner-fixture@example.com")
        page.locator("#password").fill("Test-only passphrase 847!")
        page.locator("#auth-submit").click()
        expect(page.locator("#connection")).to_have_text("API connected")

        def upload(name, data):
            page.locator("#file").set_input_files(
                {"name": name, "mimeType": "application/octet-stream", "buffer": data}
            )
            size = f"{max(1, (len(data) + 999) // 1000)} KB"
            button = page.get_by_role("button", name=f"Preview {name} {size}", exact=True)
            expect(button.locator("small")).to_have_text(size)
            button.click()

        examples = [
            (
                "brief.docx",
                office_example(
                    "word/document.xml",
                    '<w:document xmlns:w="urn:word"><w:p><w:t>Private brief'
                    "</w:t></w:p></w:document>",
                ),
                "Private brief",
            ),
            (
                "prices.xlsx",
                office_example(
                    "xl/worksheets/sheet1.xml",
                    '<worksheet><row><c r="A1"><v>23500</v></c></row></worksheet>',
                ),
                "23500",
            ),
            (
                "deck.pptx",
                office_example("ppt/slides/slide1.xml", "<slide><p><t>Slide text</t></p></slide>"),
                "Slide text",
            ),
            (
                "draft.odt",
                office_example("content.xml", "<office><p>Draft text</p></office>"),
                "Draft text",
            ),
            ("readme.pdf", pdf_example(), "LandWolf PDF notes"),
        ]
        for name, data, value in examples:
            upload(name, data)
            expect(page.locator(".paper")).to_contain_text(value, timeout=12000)
            page.locator("#close").click()
        upload("invalid.docx", b"broken")
        expect(page.locator("#feedback")).not_to_be_empty()
        page.locator("#close").click()
        page.get_by_role("button", name="Remove invalid.docx").click()
        assert not sent
        page.locator("#prompt").fill("Use the brief and cite the latest news.")
        page.locator("#web-search").click()
        page.locator("#scope").select_option("news")
        page.locator("#query").fill("no results")
        page.locator("#send").click()
        expect(page.locator("#notice")).to_contain_text("No usable search results")
        expect(page.locator("#prompt")).to_have_value("Use the brief and cite the latest news.")
        expect(page.locator(".file-chip")).to_have_count(5)
        page.locator("#query").fill("Artemis launch")
        output = Path("test-results")
        output.mkdir(exist_ok=True)
        page.screenshot(path=str(output / f"studio-query-{kind}.png"))
        page.locator("#send").click()
        expect(page.locator(".citation")).to_have_attribute("href", source["url"])
        page.route(
            "**/api/admin/studio/read",
            lambda r: r.fulfill(
                json={
                    "title": source["title"],
                    "url": source["url"],
                    "frame_allowed": False,
                    "text": "Public update",
                }
            ),
        )
        page.route("https://example.org/update", lambda r: r.fulfill(body="Preview"))
        page.locator(".citation").click()
        expect(page.locator(".reader-body")).to_have_text("Public update")
        page.get_by_role("button", name="Close Browser").click()
        expect(page.locator("#web-search")).to_have_attribute("aria-pressed", "false")
        assert sent[-1]["search"] == {"scope": "news", "query": "Artemis launch"}
        assert all(v in sent[-1]["messages"][-1]["content"] for _, _, v in examples)
        assert not page.locator(".rich script,.rich a[href^='javascript']").count()
        expect(page.locator(".assistant table td").last).to_have_text("3")
        page.locator(".sources summary").click()
        expect(page.locator(".sources")).to_contain_text("Launch window")
        page.screenshot(path=str(output / f"studio-answer-{kind}.png"))
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.get_by_role("button", name="Document", exact=True).click()
        page.get_by_role("button", name="Edit", exact=True).click()
        page.get_by_label("Document text").fill("# Final report\n\nRetain <text> & numbers")
        page.get_by_role("button", name="Preview", exact=True).click()
        expect(page.locator(".paper h2")).to_have_text("Final report")
        with page.expect_download() as saved:
            page.get_by_role("button", name="Save", exact=True).click()
        assert saved.value.suggested_filename == "Response.docx"
        page.get_by_role("button", name="Close Files").click()
        upload("export.docx", saved.value.path().read_bytes())
        expect(page.locator("#dialog .paper")).to_contain_text("Retain <text> & numbers")
        page.screenshot(path=str(output / f"studio-editor-{kind}.png"))
        page.get_by_role("button", name="Replace attachment").click()
        expect(page.locator(".file-chip")).to_have_count(1)
        expect(page.locator(".file-chip")).to_contain_text("export.md")
        with page.expect_download() as sheet:
            page.get_by_role("button", name="Save Excel").click()
        upload("table.xlsx", sheet.value.path().read_bytes())
        expect(page.locator("#dialog .paper")).to_contain_text("Count")
        page.locator("#close").click()
        expect(page.locator(".file-chip")).to_have_count(2)
        page.locator("#handoff").click()
        assert source["url"] in page.get_by_label("Editable handoff").input_value()
        page.locator("#close").click()
        page.locator("#prompt").fill("Check the edits.")
        page.locator("#send").click()
        expect(page.locator(".assistant")).to_have_count(2)
        expect(page.locator("#send")).to_have_accessible_name("Send message")
        assert "search" not in sent[-1]
        assert "Private brief" not in page.evaluate("JSON.stringify([localStorage,sessionStorage])")
        assert not errors
        browser.close()


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
@pytest.mark.parametrize("kind,width", [("chromium", 1440), ("webkit", 390)])
def test_studio_panes(browser_server, kind, width):
    origin, _ = browser_server
    with sync_playwright() as pw:
        browser = getattr(pw, kind).launch()
        page = browser.new_page(viewport={"width": width, "height": 880})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.goto(origin + "/studio")
        page.locator("#email").fill("owner-fixture@example.com")
        page.locator("#password").fill("Test-only passphrase 847!")
        page.locator("#auth-submit").click()
        expect(page.locator("#context")).to_have_text("1M context")
        page.locator("#show-files").click()
        pane = page.locator("#files-pane")
        expect(pane).to_be_visible()
        if width > 880:
            before = pane.evaluate("e=>e.offsetWidth")
            pane.get_by_role("separator").press("ArrowLeft")
            assert pane.evaluate("e=>e.offsetWidth") > before
        pane.get_by_role("button", name="New document").click()
        pane.get_by_label("Document text").fill("Review the easement.")
        with page.expect_popup() as event:
            pane.get_by_role("button", name="Pop out Files").click()
        other = event.value
        expect(other.get_by_label("Document text")).to_have_value("Review the easement.")
        assert other.evaluate("window.opener===null")
        expect(other.locator(".studio-pane")).to_have_css("display", "flex")
        other.get_by_label("Document text").fill("Check frontage.")
        page.locator("#show-browser").click()
        expect(page.locator("#browser-pane")).to_be_visible()
        dock_popup(other, "Files", pane)
        expect(pane.get_by_label("Document text")).to_have_value("Check frontage.")
        pane.get_by_role("button", name="Attach to chat").click()
        expect(pane).to_contain_text("Untitled.md")
        pane.get_by_role("button", name="Close Files").click()
        expect(page.locator("#attachments")).to_contain_text("Untitled.md")
        page.locator("#show-browser").click()
        panel = page.locator("#browser-pane")
        address = panel.locator(".browse-address input")
        calls = []

        def index(route):
            calls.append(route.request.post_data_json)
            assert "x-xfield-key" not in route.request.headers
            route.fulfill(
                json={
                    "sources": [
                        {
                            "title": "County plat",
                            "url": "https://maps.example.org/plat",
                            "date": "",
                            "snippet": "Recorded plat",
                        }
                    ]
                }
            )

        page.route("**/api/admin/studio/search", index)
        page.route(
            "**/api/admin/studio/read",
            lambda r: r.fulfill(
                json={
                    "title": "Plat",
                    "url": "https://maps.example.org/plat",
                    "text": "Public plat",
                    "frame_allowed": True,
                }
            ),
        )
        page.route(
            "https://maps.example.org/**",
            lambda r: r.fulfill(content_type="text/html", body="<p>Map index</p>"),
        )
        for value in (
            "javascript:alert(1)",
            "https://user@maps.example.org",
            "http://localhost:8080",
            "127.0.0.1",
        ):
            address.fill(value)
            address.press("Enter")
            expect(panel.locator(".pane-note")).to_contain_text("public HTTPS")
        assert not calls
        address.fill("county plats")
        address.press("Enter")
        panel.get_by_role("button", name="County plat", exact=True).click()
        frame = panel.locator("iframe")
        expect(frame).to_have_attribute("sandbox", "allow-scripts")
        expect(frame).to_have_attribute("referrerpolicy", "no-referrer")
        expect(frame).to_have_attribute("src", "https://maps.example.org/plat")
        assert calls == [{"query": "county plats", "scope": "web"}]
        expect(panel.locator("a.primary")).to_have_attribute("rel", "noopener noreferrer")
        panel.get_by_role("button", name="Back", exact=True).click()
        expect(panel).to_contain_text("Recorded plat")
        with page.expect_popup() as second:
            panel.get_by_role("button", name="Pop out Browser").click()
        pop = second.value
        pop.get_by_role("button", name="Add to chat", exact=True).click()
        expect(page.locator("#prompt")).to_have_value(
            "County plat\nRecorded plat\nhttps://maps.example.org/plat"
        )
        dock_popup(pop, "Browser", panel)
        expect(panel).to_contain_text("Recorded plat")
        panel.locator(".drive-panel>summary").click()
        panel.get_by_label("Page text to share").fill("Reviewed page text")
        panel.get_by_role("button", name="Use in chat", exact=True).click()
        expect(page.locator("#attachments")).to_contain_text("Browser.json")
        assert not page.evaluate(
            "JSON.stringify([localStorage,sessionStorage]).includes('Reviewed page text')"
        )
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors
        browser.close()


def connected_studio(page, origin):
    def models(route):
        data = route.fetch(headers={**route.request.headers, "x-xfield-key": ""}).json()
        route.fulfill(json=data | {"source": "server"})

    page.route("**/api/admin/studio/models", models)
    page.goto(origin + "/studio")
    page.locator("#email").fill("owner-fixture@example.com")
    page.locator("#password").fill("Test-only passphrase 847!")
    page.locator("#auth-submit").click()
    expect(page.locator("#connection")).to_have_text("API connected")


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
def test_live_markdown_and_revisions(browser_server):
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        connected_studio(page, browser_server[0])
        page.evaluate(r"""() => {
          const fetch = window.fetch;
          window.fetch = (url, options) => {
            if (!url.endsWith('/studio/run')) return fetch(url, options);
            return new Response(new ReadableStream({start(c) {
              document.body.dataset.streamReady = "yes";
              window.push = obj => {
                c.enqueue(new TextEncoder().encode(JSON.stringify(obj)+'\n'));
                if (obj.done || obj.error) c.close();
              };
            }}));
          }
        }""")
        page.locator("#controls").click()
        expect(page.get_by_label("Max output tokens")).to_have_value("8192")
        page.locator("#close").click()
        page.locator("#file").set_input_files(
            {"name": "data.txt", "mimeType": "text/plain", "buffer": b"notes"}
        )
        prompt = page.locator("#prompt")
        prompt.fill("Original")
        send = page.locator("#send")
        send.click()
        expect(page.locator("body")).to_have_attribute("data-stream-ready", "yes")
        page.evaluate(
            "obj=>push(obj)",
            {
                "sources": [
                    {"title": "Study", "url": "https://example.org/", "date": "", "snippet": "Test"}
                ]
            },
        )
        page.evaluate(
            "obj=>push(obj)",
            {
                "text": "# Title\n\n- Study [1]\n\n<img src=x>\n\n|A|B|\n|-|-|\n|c|d|\n\n"
                "```js\nlet v"
            },
        )
        expect(page.locator(".assistant h2")).to_have_text("Title")
        expect(page.locator("li .citation")).to_have_count(1)
        expect(page.locator(".assistant table td").last).to_have_text("d")
        expect(page.locator(".assistant pre")).to_have_text("let v")
        expect(page.locator(".assistant img")).to_have_count(0)
        expect(page.locator(".assistant")).to_contain_text("<img src=x>")
        page.evaluate("obj=>push(obj)", {"text": " = 1;\n```\n\n" + "line\n\n" * 100})
        expect(page.locator(".assistant pre")).to_contain_text("let v = 1;")
        expect(send).to_have_accessible_name("Stop generation")
        log = page.locator("#messages")
        log.evaluate("e=>e.scrollTop=0")
        page.evaluate("push({text:'end'})")
        expect(page.locator(".assistant")).to_contain_text("end")
        page.evaluate("push({done:true})")
        expect(send).to_have_accessible_name("Send message")
        assert log.evaluate("e=>e.scrollTop") == 0
        prompt.fill("Follow up")
        send.click()
        page.evaluate("push({text:'Second'}); push({done:true})")
        regen = page.get_by_role("button", name="Regenerate", exact=True)
        expect(regen).to_have_count(1)
        prompt.fill("Unsent")
        regen.click()
        page.evaluate("push({error:'Service unavailable'})")
        expect(page.locator("#notice")).to_contain_text("Service unavailable")
        expect(page.locator(".assistant").last).to_contain_text("Second")
        regen.click()
        page.evaluate("push({text:'New answer'}); push({done:true})")
        expect(page.locator(".assistant")).to_have_count(2)
        expect(page.locator(".assistant").last).to_contain_text("New answer")
        expect(prompt).to_have_value("Unsent")
        expect(page.locator("#capacity")).to_contain_text("4 / 100")
        edit = page.get_by_role("button", name="Edit here").first
        edit.click()
        expect(prompt).to_have_value("Unsent")
        page.once("dialog", lambda d: d.accept())
        edit.click()
        expect(page.locator(".assistant")).to_have_count(0)
        expect(prompt).to_have_value("Original")
        expect(page.locator("#attachments")).to_contain_text("data.txt")
        expect(page.locator("#capacity")).to_contain_text("0 / 100")
        browser.close()


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
def test_reader_selection_and_page(browser_server):
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        connected_studio(page, browser_server[0])
        sent = []
        url = "https://maps.example.org/map"
        text = "Selected sentence. More text <img src=x>"

        def read(route):
            assert "x-xfield-key" not in route.request.headers
            if route.request.post_data_json["url"] != url:
                route.fulfill(status=502, json={"detail": "Unavailable"})
                return
            route.fulfill(
                json={
                    "title": "Map",
                    "text": text,
                    "url": url + "?private=1",
                    "frame_allowed": False,
                }
            )

        def run(route):
            sent.append(route.request.post_data_json)
            route.fulfill(body='{"text":"OK"}\n{"done":true}\n')

        page.route("**/api/admin/studio/run", run)
        page.route("**/api/admin/studio/read", read)
        page.route(
            "https://maps.example.org/**",
            lambda r: r.fulfill(
                content_type="text/html", headers={"X-Frame-Options": "DENY"}, body="<p>Page</p>"
            ),
        )
        page.locator("#show-browser").click()
        pane = page.locator("#browser-pane")
        address = pane.locator(".browse-address input")
        address.fill(url)
        address.press("Enter")
        body = pane.locator(".reader-body")
        expect(body).to_be_visible()
        expect(body).to_have_text(text)
        expect(body.locator("img")).to_have_count(0)
        ask = pane.get_by_role("button", name="Ask about selection")
        ask.click()
        expect(pane.locator(".pane-note")).to_contain_text("Select text")
        body.evaluate("e=>getSelection().setBaseAndExtent(e.firstChild,0,e.firstChild,18)")
        ask.click()
        expect(page.locator("#attachments")).to_contain_text("maps.example.org.json")
        assert not sent
        page.locator("#prompt").fill("Summarize")
        page.locator("#send").click()
        expect(page.locator(".assistant")).to_contain_text("OK")
        assert sent[0]["pages"] == [{"title": "Map", "url": url, "snippet": "Selected sentence."}]
        assert "More text" not in json.dumps(sent) and "private" not in json.dumps(sent)
        pane.get_by_role("button", name="Ask about this page").click()
        expect(page.locator(".file-chip")).to_have_count(1)
        assert len(sent) == 1
        page.locator("#send").click()
        expect(page.locator(".assistant")).to_have_count(2)
        expect(page.locator("#send")).to_have_accessible_name("Send message")
        assert sent[1]["pages"][0]["snippet"] == text
        address.fill(url + "2")
        address.press("Enter")
        expect(pane.locator(".pane-note")).to_contain_text("Reader unavailable")
        expect(body).not_to_be_visible()
        browser.close()


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
def test_document_revisions(browser_server):
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        connected_studio(page, browser_server[0])
        sent = []

        def run(route):
            sent.append(route.request.post_data_json)
            value = {
                1: "# Report\n\nA long introduction.",
                2: "No change is needed.",
                3: "```document\n# Revision\n\nShort.\n```",
                4: "# Revision\n\nShort.",
                5: "# Stale\n\nToo late.",
                6: "```document\nunfinished",
            }[len(sent)]
            route.fulfill(body=json.dumps({"text": value}) + '\n{"done":true}\n')

        page.route("**/api/admin/studio/run", run)

        def ask(text):
            page.locator("#prompt").fill(text)
            page.locator("#send").click()
            expect(page.locator("#send")).to_have_accessible_name("Send message")

        ask("Draft a report")
        page.get_by_role("button", name="Document", exact=True).click()
        panel = page.locator("#files-pane")
        expect(panel).to_be_visible()
        expect(page.locator("#prompt")).to_be_visible()
        paper = panel.locator(".paper")
        expect(paper).to_contain_text("A long introduction.")
        panel.get_by_role("button", name="Edit", exact=True).click()
        editor = panel.get_by_label("Document text")
        editor.fill("My edited text")
        panel.get_by_role("button", name="Revise with chat").click()
        expect(page.locator("#revision")).to_be_visible()
        ask("Any recommendations?")
        assert "My edited text" in sent[-1]["messages"][-1]["content"]
        apply = page.get_by_role("button", name="Apply revision")
        expect(apply).to_have_count(0)
        expect(editor).to_have_value("My edited text")
        ask("Shorten the introduction")
        assert "My edited text" in sent[-1]["messages"][-1]["content"]
        page.get_by_role("button", name="Dismiss revision").click()
        expect(editor).to_have_value("My edited text")
        ask("Rewrite the document")
        apply.click()
        expect(paper).to_contain_text("Short.")
        panel.get_by_role("button", name="Undo", exact=True).click()
        expect(paper).to_contain_text("My edited text")
        ask("Revise this draft")
        panel.get_by_role("button", name="Edit", exact=True).click()
        editor.fill("Later edit")
        apply.click()
        expect(page.locator("#notice")).to_contain_text("document changed")
        expect(editor).to_have_value("Later edit")
        ask("Expand this paragraph")
        expect(apply).to_have_count(0)
        expect(editor).to_have_value("Later edit")
        panel.get_by_role("button", name="Attach to chat").click()
        expect(page.locator("#attachments")).to_contain_text("Response.md")
        browser.close()


def expect_saved_work(page):
    # Playwright's wait_for_function may use eval, which Studio's CSP forbids.
    assert page.evaluate(
        "async () => { const rows = "
        + STUDIO_ROWS
        + """;
        const deadline = performance.now() + 5000;
        do {
          if ((await rows()).length === 1) return true;
          await new Promise(resolve => setTimeout(resolve, 50));
        } while (performance.now() < deadline);
        return false;
        }"""
    )


STUDIO_ROWS = """async () => {
  const db = await new Promise((resolve,reject)=>{
    const open=indexedDB.open('landwolf-studio');
    open.onsuccess=()=>resolve(open.result);
    open.onerror=()=>reject(open.error);
  });
  try {
    if(!db.objectStoreNames.contains('workspace')) return [];
    return await new Promise((resolve,reject)=>{
      const req=db.transaction('workspace').objectStore('workspace').getAll();
      req.onsuccess=()=>resolve(req.result.map(row=>({
        fields:Object.keys(row).sort(),size:row.data.byteLength,
        containsKey:JSON.stringify(row).includes('fixture') ||
           new TextDecoder().decode(row.data).includes('fixture')
      })));
      req.onerror=()=>reject(req.error);
    });
  } finally {db.close()}
}"""


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
def test_studio_local_work(browser_server):
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        connected_studio(page, browser_server[0])
        page.route(
            "**/api/admin/studio/run",
            lambda route: route.fulfill(body='{"text":"Durable answer"}\n{"done":true}\n'),
        )
        page.locator("#picker").click()
        page.locator(".model-row button").filter(has_text="GLM 5.4").click()
        page.locator("#controls").click()
        page.get_by_label("Max output tokens").fill("4096")
        page.get_by_label("System prompt").fill("Tab-only instructions")
        page.get_by_role("button", name="Save settings").click()
        prompt = page.locator("#prompt")
        prompt.fill("First turn")
        page.locator("#send").click()
        expect(page.locator(".assistant")).to_contain_text("Durable answer")
        prompt.fill("Unsent draft")
        page.locator("#web-search").click()
        page.locator("#query").fill("Public terms")
        page.locator("#show-files").click()
        panel = page.locator("#files-pane")
        panel.get_by_role("button", name="New document").click()
        editor = panel.get_by_label("Document text")
        editor.fill("Saved version")
        panel.get_by_label("Save format").select_option("tab")
        panel.get_by_role("button", name="Save", exact=True).click()
        editor.fill("Work in progress")
        expect(page.locator("#save-state")).to_have_text("Saved locally")
        page.reload()
        expect(page.locator(".assistant")).to_contain_text("Durable answer")
        expect(prompt).to_have_value("Unsent draft")
        expect(page.locator("#model-name")).to_have_text("GLM 5.4")
        expect(page.locator("#query")).to_have_value("Public terms")
        expect(editor).to_have_value("Work in progress")
        page.once("dialog", lambda d: d.accept())
        panel.get_by_role("button", name="All files").click()
        expect(panel).to_contain_text("Untitled.md")
        panel.get_by_role("button", name="Close Files").click()
        page.locator("#controls").click()
        expect(page.get_by_label("Max output tokens")).to_have_value("4096")
        expect(page.get_by_label("System prompt")).to_have_value("")
        page.locator("#close").click()
        assert len(page.evaluate(STUDIO_ROWS)) == 1
        page.locator("#clear-studio").click()
        expect(prompt).to_have_value("Unsent draft")
        page.once("dialog", lambda d: d.accept())
        with page.expect_navigation():
            page.locator("#clear-studio").click()
        expect(page.locator("#rail:not([inert])")).to_have_count(1)
        expect(prompt).to_have_value("")
        expect(page.locator("#history")).to_contain_text("No chats")
        assert not page.evaluate(STUDIO_ROWS)
        prompt.fill("Clear me on logout")
        expect_saved_work(page)
        page.locator("#logout").click()
        expect(page).to_have_url(browser_server[0] + "/")
        assert not page.evaluate(STUDIO_ROWS)
        browser.close()


@pytest.mark.parametrize("browser_server", ["nationwide_owner"], indirect=True)
def test_studio_other_owner_and_session_loss(browser_server):
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        connected_studio(page, browser_server[0])
        prompt = page.locator("#prompt")
        prompt.fill("Original owner draft")
        expect_saved_work(page)
        page.route(
            "**/api/admin/studio/storage",
            lambda r: r.fulfill(json={"owner": "b" * 64, "key": "a" * 64}),
        )
        page.reload()
        expect(page.locator("#rail:not([inert])")).to_have_count(1)
        expect(prompt).to_have_value("")
        assert not page.evaluate(STUDIO_ROWS)
        prompt.fill("Different owner")
        expect_saved_work(page)
        page.route("**/api/admin/studio/run", lambda r: r.fulfill(status=403, json={}))
        page.locator("#send").click()
        expect(page).to_have_url(browser_server[0] + "/")
        assert not page.evaluate(STUDIO_ROWS)
        browser.close()
