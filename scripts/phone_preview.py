"""Preview the playable files on a home network with a random link."""
import ipaddress
import mimetypes
import secrets
import subprocess
import sys
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
HOST = subprocess.check_output(['/usr/sbin/ipconfig','getifaddr','en0'], text=True).strip()
if not ipaddress.ip_address(HOST).is_private:
    raise SystemExit("Connect to a private Wi-Fi network to preview.")
TOKEN = sys.argv[1] if len(sys.argv)==2 else secrets.token_urlsafe(18)
PREFIX = '/' + TOKEN + '/'
NETWORK = ipaddress.ip_network(HOST+'/24', strict=False)
PORT = 8198
ALLOWED = {str(Path(folder)/'index.html') for folder in (
    '', 'questions', 'quizzes', 'stages', 'play', 'progress', 'results', 'grown-ups',
    'learn/english', 'teach/clock', 'teach/duration', 'learn/humanities', 'learn/science', 'games/trail', 'learn/equations', 'learn/time', 'games/ninja-kitties')}
for folder in ('assets', 'games/ninja-kitties/assets'):
    for path in (ROOT/folder).rglob('*'):
        if path.suffix in {'.css','.js','.woff2','.webp','.png'} and path.is_file():
            ALLOWED.add(path.relative_to(ROOT).as_posix())

class Preview(BaseHTTPRequestHandler):
    def log_message(self,*args):
        """Keep the preview link and browsing history out of terminal logs."""

    def do_GET(self):
        """Serve only known player files for this preview link on the local subnet."""
        path = unquote(urlsplit(self.path).path)
        if ipaddress.ip_address(self.client_address[0]) not in NETWORK or not path.startswith(PREFIX):
            return self.send_error(404)
        name = path[len(PREFIX):]
        if not name or name.endswith('/'):
            name += 'index.html'
        target = ROOT / name
        if name not in ALLOWED or not target.resolve().is_relative_to(ROOT):
            return self.send_error(404)
        body=target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type",mimetypes.guess_type(name)[0] or 'application/octet-stream')
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("Cache-Control","no-cache")
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError,ConnectionResetError):
            pass

if __name__ == '__main__':
    with ThreadingHTTPServer((HOST,PORT),Preview) as preview:
        print(f'Open http://{HOST}:{PORT}{PREFIX} on this Wi-Fi. Stop with Ctrl+C.',flush=True)
        preview.serve_forever()
