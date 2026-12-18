"""Serve only the static game to the directly connected IPv4 subnet for a phone test."""
import argparse
import io
import ipaddress
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

parser = argparse.ArgumentParser()
parser.add_argument("interface", type=ipaddress.IPv4Interface, help="Mac address and prefix, e.g. 192.168.1.5/24")
parser.add_argument("--phone", type=ipaddress.IPv4Address, help="Additional phone address allowed to connect")
parser.add_argument("--port", type=int, default=8767)
args = parser.parse_args()
os.chdir(Path(__file__).resolve().parents[1])
base = f"http://{args.interface.ip}:{args.port}/"
allowed = {"index.html", "art.html", "art.css", "style.css", "studio.css", "main.js",
           "checks/preview.html", "checks/studio.html", "checks/phone.html"}
for directory in ["src", "vendor"]:
    allowed.update(str(p) for p in Path(directory).glob("*.js") if not p.is_symlink())


class LAN(ThreadingHTTPServer):
    request_queue_size = 64

    def handle_error(self, request, address):
        # Mobile browsers often reset speculative connections.
        print("Connection interrupted", flush=True)

    def verify_request(self, request, address):
        ip = ipaddress.ip_address(address[0])
        return ip.is_loopback or ip in args.interface.network or ip == args.phone


class Preview(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_head(self):
        path = urlsplit(self.path).path.removeprefix("/") or "index.html"
        if path == "phone-check.html":
            self.send_response(302)
            self.send_header("Location", "/checks/phone.html?phone")
            self.end_headers()
            return None
        if path not in allowed or Path(path).is_symlink():
            if path != "favicon.ico":
                print(self.log_date_time_string(), "Unknown page requested", flush=True)
            return self.send_error(404)
        if path in ("art.html", "checks/phone.html", "index.html"):
            here = self.client_address[0] in ("127.0.0.1", str(args.interface.ip))
            print(self.log_date_time_string(), "Mac" if here else "Other device", path, flush=True)
        if path != "index.html":
            return super().send_head()
        # Set the test URL on the server only. Never persist an IP in the deployed app.
        template = Path(path).read_text()
        html = template.replace("<head>", f'<head><meta name="orbit-lan" content="{base}">', 1)
        body = html.encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        return io.BytesIO(body)


with LAN(("0.0.0.0", args.port), Preview) as server:
    print("Network test:", base+"checks/phone.html", flush=True)
    print("Studio preview:", base+"checks/preview.html?orbits=9", flush=True)
    server.serve_forever()
