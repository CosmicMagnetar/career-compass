from html import escape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs
import json

from compass import recommend, report

SAMPLE = Path(__file__).with_name("student.json").read_text()

class Preview(BaseHTTPRequestHandler):
    def show(self, profile):
        try:
            result = report(recommend(json.loads(profile)))
        except (ValueError, AttributeError) as error:
            result = f"Check your profile. {error}"
        page = f"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Career Compass</title>
<style>
*{{box-sizing:border-box}} body{{margin:0;background:#f3f6f1;color:#172820;font:16px system-ui,sans-serif}}
main{{max-width:1050px;margin:auto;padding:42px 22px}} h1{{font:clamp(42px,7vw,78px) Georgia;letter-spacing:-.04em;margin:0}}
.grid{{display:grid;grid-template-columns:minmax(235px,1fr) minmax(0,2fr);gap:24px;margin-top:25px}}
section,form{{background:white;border:1px solid #dce6da;border-radius:14px;padding:20px;height:fit-content}}
label{{font-weight:750}}textarea{{display:block;margin:13px 0;width:100%;min-height:225px;resize:vertical;padding:12px}}
button{{padding:11px 17px;border:0;border-radius:6px;background:#204b39;color:white;font:700 15px system-ui;cursor:pointer}}
pre{{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.55 system-ui;margin:0}}
@media(max-width:650px){{.grid{{grid-template-columns:1fr}}}}
</style><main><h1>Career Compass</h1><p>Explore roles, skill gaps, and practice projects.</p><div class="grid">
<form method="post"><label for="profile">Student profile</label>
<textarea name="profile" id="profile" required>{escape(profile)}</textarea><button>Generate roadmap</button></form>
<section aria-label="Career report"><pre>{escape(result)}</pre></section></div></main></html>"""
        data = page.encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        self.show(SAMPLE)

    def do_POST(self):
        size = int(self.headers.get("Content-Length", 0))
        if size > 32768:
            self.send_error(413)
            return
        fields = parse_qs(self.rfile.read(size).decode("utf-8"))
        self.show(fields.get("profile", ["{}"])[0])

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8782), Preview).serve_forever()
