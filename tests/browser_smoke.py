"""Exercise the built starter at a project subpath in Chromium."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.wait_for_selector("#recordlist button")
                assert page.locator(".leaflet-container").count() == 1
                assert page.locator("#query").bounding_box()["y"]<320
                assert not page.is_visible("#order")
                page.locator("#refine summary").click()
                page.locator("#order").select_option(index=1)
                assert page.locator("#recordlist button").count()>0
                page.locator("#query").fill("zzzz-no-such-match")
                page.wait_for_function("document.querySelector('#count').textContent.startsWith('0 matching')")
                page.locator("#clear").click()
                page.locator("#recordlist button").first.wait_for()
                page.locator("#recordlist button").nth(1).click()
                assert "?region=" in page.url and "id=" in page.url
                assert page.locator("#detail h2").inner_text().strip()
                with page.expect_download() as result:
                    page.click("#export")
                assert result.value.suggested_filename.endswith(".csv")
                page.select_option("#region","NS")
                page.locator("#query").fill("00008521")
                page.wait_for_function("document.querySelector('#detail h2')?.textContent.toLowerCase().includes('willow park')")
                assert "Fiscal history" in page.locator("#detail").inner_text()
                page.reload()
                page.wait_for_function("document.querySelector('#detail h2')?.textContent.toLowerCase().includes('willow park')")
                page.screenshot(path=str(screenshots / "desktop.png"))
                page.set_viewport_size({"width":390,"height":844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"))
                page.locator('.examples a[href*="C1048001"]').click()
                page.locator('#detail h2').filter(has_text='GIANT MINE').wait_for()
                assert page.locator('.annual > div').count()>10
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.locator('.record-actions a').filter(has_text='Regional guide').click()
                assert 'Northwest Territories' in page.locator('h1').inner_text()
                page.get_by_role('link',name='Search across Canada').click()
                page.locator('#shortcuts button').first.wait_for(timeout=60000)
                assert page.locator('#region').input_value()=='all'
                assert page.locator('#region option').count()==14
                page.locator('#refine summary').click()
                page.locator('#place').select_option('Port Hope')
                page.locator('#medium').select_option('Soil')
                page.locator('#order').select_option('spending')
                page.locator('#detail h2').filter(has_text='Port Hope Area').wait_for()
                assert 'place=Port+Hope' in page.url
                page.reload()
                page.locator('#detail h2').filter(has_text='Port Hope Area').wait_for(timeout=60000)
                page.locator('#shortcuts').get_by_text('Missing coordinates').click()
                assert '0 mapped' in page.locator('#count').inner_text()
                assert page.locator('#recordlist button').count()>0
                page.route('**/spillledger/data/places.json',lambda route:route.fulfill(json={
                    'retrieved':'2026-12-04','report':'2023–24','incidents':[
                        {'region':'NS','place':'Lunenburg','name':'Test vessel','date':'2021-02-08','key':'fixture'}]}))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/?region=NS&id=00012632#detail")
                page.locator('.marine-context').wait_for()
                assert 'Test vessel' in page.locator('.marine-context').inner_text()
                url = page.locator('#detail a[href*="federal-property-atlas"]').get_attribute('href')
                assert url.endswith('/compare/?region=NS&property=02672#results')
                assert 'site=00012632' in page.locator('.marine-context a').first.get_attribute('href')
                assert '15,972.36' in page.inner_text('#detail .spending')
                assert page.is_visible('#detail .eyebrow')
                for width in (320,390,1280):
                    page.set_viewport_size({"width":width,"height":844})
                    page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                    page.wait_for_selector('#recordlist button')
                    page.fill('#query','00012632')
                    assert page.locator('#detail .spending').bounding_box()['y'] < 740
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    page.press('#query','Enter')
                    assert page.evaluate("document.activeElement.id==='detail'")
                    page.locator('#detail details summary').last.click()
                    assert page.is_visible('#detail details[open] table')
                    page.get_by_role('link',name='Regional guide').click()
                    page.fill('form input[name=q]','00012632')
                    page.press('form input[name=q]','Enter')
                    page.wait_for_selector('#detail .spending')
                    assert '00012632' in page.url and 'RAILWAY WHARF' in page.inner_text('#detail h2')
                assert not errors, errors
                browser.close()
            print("Browser checks passed: map, filters, record links, CSV and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
