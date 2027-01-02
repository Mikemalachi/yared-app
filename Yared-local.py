"""Optional local launcher for the public Ethiopian Orthodox music archive.
Run with Python 3.9+ from the extracted project. Ctrl+C stops the program.
Only the local browser can load this session's page or request an archive file.
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from secrets import token_hex
from urllib.parse import urlsplit, parse_qs, unquote
from urllib.request import Request, HTTPRedirectHandler, build_opener
from urllib.error import HTTPError
import webbrowser

HOST = '127.0.0.1'
PORT = 8765
BASE = '/yared/' + token_hex(16) + '/'
PAGE = Path(__file__).resolve().parent / 'www' / 'index.html'
LIMIT = 300 * 1024 * 1024


def check_url(url):
    parsed = urlsplit(url)
    if (parsed.scheme != 'https' or parsed.netloc not in
            ('ethiopianorthodox.org', 'www.ethiopianorthodox.org') or
            parsed.query or parsed.fragment or len(url) > 4096):
        raise ValueError('Only public archive audio links are supported')
    path = unquote(parsed.path)
    if (not path.startswith('/churchmusic/') or
            not path.lower().endswith(('.mp3', '.m4a', '.wav', '.ogg', '.flac', '.aac')) or
            any(seg in ('.', '..') for seg in path.split('/')) or
            any(c in path for c in ('\\', '%', '?', '#')) or
            any(ord(c) < 32 for c in path)):
        raise ValueError('Unsupported music file path')
    return url


class ArchiveRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return super().redirect_request(req, fp, code, msg, headers, check_url(newurl))


class Yared(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Do not print the requested links or session path.

    def headers_for(self, mime, size):
        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('X-Frame-Options', 'DENY')
        if size:
            self.send_header('Content-Length', str(size))
        self.end_headers()

    def do_GET(self):
        if self.headers.get('Host') != f'{HOST}:{PORT}':
            return self.send_error(403)
        if self.path == BASE:
            data = PAGE.read_bytes()
            self.headers_for('text/html; charset=utf-8', len(data))
            self.wfile.write(data)
            return
        if (urlsplit(self.path).path != BASE + 'audio' or
                self.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin'):
            return self.send_error(404)
        streaming = False
        try:
            url = check_url(parse_qs(urlsplit(self.path).query)['url'][0])
            request = Request(url, headers={'User-Agent': 'YaredHymnTracker/2.8.1',
                                            'Accept': 'audio/*,application/octet-stream'})
            with build_opener(ArchiveRedirect()).open(request, timeout=75) as res:
                size = int(res.headers.get('Content-Length', 0))
                mime = res.headers.get_content_type()
                if res.status != 200 or size > LIMIT or not (
                        mime.startswith('audio/') or mime == 'application/octet-stream'):
                    return self.send_error(415)
                self.headers_for(mime, size)
                streaming = True
                total = 0
                while True:
                    chunk = res.read(128 * 1024)
                    if not chunk:
                        return
                    total += len(chunk)
                    if total > LIMIT:
                        return
                    self.wfile.write(chunk)
        except (ValueError, KeyError):
            if not streaming:
                self.send_error(400)
        except HTTPError as e:
            if not streaming:
                self.send_error(e.code if 400 <= e.code < 600 else 502)
        except OSError:
            if not streaming:
                self.send_error(502)


def main():
    with ThreadingHTTPServer((HOST, PORT), Yared) as server:
        url = f'http://{HOST}:{PORT}{BASE}'
        print('Yared is ready. Keep this window open and press Ctrl+C to stop.', flush=True)
        print(url, flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
