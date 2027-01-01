"""Browser journeys. Needs the built app running on :8000."""
import re
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={"width": 390, "height": 800})
    page.context.grant_permissions(["clipboard-read", "clipboard-write"])
    page.goto("http://localhost:8000")
    page.get_by_role("button", name="Analyse request").click()
    expect(page.get_by_role("alert")).to_contain_text("Paste a project request")
    page.get_by_role("button", name="Use sample").click()
    page.get_by_role("button", name="Analyse request").click()
    brief = page.get_by_label("Draft brief")
    expect(brief).to_have_value(re.compile("Deadline: To be confirmed"))
    brief.fill("Edited brief")
    page.get_by_role("button", name="Copy brief").click()
    assert page.evaluate("navigator.clipboard.readText()") == "Edited brief"
    page.get_by_role("checkbox").first.check()
    page.get_by_role("button", name="Copy questions").click()
    assert page.evaluate("navigator.clipboard.readText()").startswith("1. ")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.screenshot(path="/tmp/shot.png", full_page=True)
    page.get_by_label("Client’s request").fill("changed")
    expect(page.get_by_role("status")).to_contain_text("has changed")
    page.route("**/api/analyse", lambda r: r.abort())
    page.get_by_role("button", name="Analyse again").click()
    expect(page.get_by_role("alert")).to_contain_text("could not be analysed")
    print("All browser journeys passed")
