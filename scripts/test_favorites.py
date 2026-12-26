"""Exercise the favorites HTTP API in a disposable copy of the server.

Run with python3 -B scripts/test_favorites.py. No running reader is needed.
"""
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
from pathlib import Path
from threading import Barrier
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
HOST = '127.0.0.1'
API = '/api/favorites'
# Ask the OS to bind a free port in the child itself. Never attach to an
# already-running reader, even if another process is starting at the same time.
SERVE = """
import sys
sys.path.insert(0, ".")
from app import Reader, ReadingServer
with ReadingServer(('127.0.0.1', 0), Reader) as server:
    print(server.server_port, flush=True)
    server.serve_forever()
"""


class FavoritesTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix='lab-reader-test-')
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.private = self.root / 'test-private'
        # A fresh application root also isolates any fallback path if the
        # LAB_PRIVATE_DIR override regresses. Only copy the public catalog.
        shutil.copyfile(ROOT / 'app.py', self.root / 'app.py')
        (self.root / 'data').mkdir()
        catalog = self.root / 'data' / 'articles.json'
        shutil.copyfile(ROOT / 'data' / 'articles.json', catalog)
        rows = json.loads(catalog.read_text(encoding='utf-8'))
        self.ids = [row['id'] for row in rows if not row.get('listing')]
        self.assertGreaterEqual(len(self.ids), 26)
        self.unknown = '0' * 16
        self.assertNotIn(self.unknown, {row['id'] for row in rows})
        self.start()
        self.assertEqual(self.favorites(), [])

    def start(self):
        env = dict(os.environ, LAB_PRIVATE_DIR=str(self.private))
        self.process = subprocess.Popen(
            [sys.executable, '-I', '-B', '-c', SERVE], cwd=self.root, env=env,
            stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, text=True,
        )
        self.addCleanup(self.stop, self.process)
        port = self.process.stdout.readline().strip()
        self.assertTrue(port.isdigit(), f'Server startup failed: {port!r}')
        self.port = int(port)
        self.origin = f'http://{HOST}:{self.port}'

    @staticmethod
    def stop(process):
        if process.poll() is None:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)
        process.stdout.close()

    def request(self, method='GET', path=API, body=None, headers=None):
        connection = HTTPConnection(HOST, self.port, timeout=10)
        try:
            connection.request(method, path, body=body, headers=headers or {})
            response = connection.getresponse()
            return response.status, response.read()
        finally:
            connection.close()

    def favorites(self):
        status, body = self.request()
        self.assertEqual(status, 200, body)
        result = json.loads(body)
        self.assertIsInstance(result['ids'], list)
        return result['ids']

    def post(self, payload):
        headers = {'Origin': self.origin, 'Content-Type': 'application/json'}
        status, body = self.request('POST', body=json.dumps(payload), headers=headers)
        self.assertTrue(200 <= status < 300, (status, body))

    def save(self, article, saved=True):
        self.post({'id': article, 'saved': saved})

    def test_rejected_requests_leave_state_unchanged(self):
        first, other = self.ids[:2]
        self.save(first)
        valid = json.dumps({'id': other, 'saved': True})
        bad_origins = [None, 'null', 'https://example.org',
                       f'http://localhost:{self.port}', f'https://{HOST}:{self.port}',
                       f'http://{HOST}:{self.port - 1}']
        cases = [(origin, 'application/json', valid) for origin in bad_origins]
        cases += [(self.origin, mime, valid) for mime in (None, 'text/plain')]
        cases += [(self.origin, 'application/json', body) for body in (
            '{', json.dumps({'id': self.unknown, 'saved': True}),
            json.dumps({'id': other, 'saved': 'false'}),
            json.dumps({'id': other, 'saved': 1}),
            json.dumps({'import': [other, None]}),
        )]
        for origin, mime, body in cases:
            with self.subTest(origin=origin, mime=mime, body=body):
                headers = {}
                if origin is not None:
                    headers['Origin'] = origin
                if mime is not None:
                    headers['Content-Type'] = mime
                status, data = self.request('POST', body=body, headers=headers)
                self.assertTrue(400 <= status < 500, (status, data))
                self.assertEqual(self.favorites(), [first])

    def test_order_idempotence_import_and_removal(self):
        a, b, c, d = self.ids[:4]
        self.save(a)
        self.save(b)
        self.save(a)
        self.assertEqual(self.favorites(), [b, a])
        legacy = [c, self.unknown, b, d, c, a]
        self.post({'import': legacy})
        self.assertEqual(self.favorites(), [b, a, c, d])
        self.post({'import': list(reversed(legacy))})
        self.assertEqual(self.favorites(), [b, a, c, d])
        self.save(c, False)
        self.save(c, False)
        self.assertEqual(self.favorites(), [b, a, d])
        self.save(c)
        self.assertEqual(self.favorites(), [c, b, a, d])

    def test_concurrent_saves_and_removals(self):
        old, additions, later = self.ids[:2], self.ids[2:18], self.ids[18:26]
        self.post({'import': old})

        def simultaneous(changes):
            barrier = Barrier(len(changes), timeout=10)

            def worker(change):
                barrier.wait()
                self.save(*change)

            with ThreadPoolExecutor(max_workers=len(changes)) as pool:
                list(pool.map(worker, changes))

        simultaneous([(i, True) for i in additions])
        initial = self.favorites()
        self.assertCountEqual(initial, additions + old)
        self.assertEqual(initial[-2:], old)
        removed = additions[::2]
        simultaneous([(i, False) for i in removed] + [(i, True) for i in later])
        final = self.favorites()
        # The new batch has no fixed inter-thread order. Untouched IDs do.
        self.assertCountEqual(final[:len(later)], later)
        self.assertEqual(final[len(later):], [i for i in initial if i not in removed])

    def test_damaged_file_is_not_overwritten(self):
        self.save(self.ids[0])
        path = self.private / 'favorites.json'
        damaged = path.read_bytes()[:6]
        path.write_bytes(damaged)
        headers = {'Origin': self.origin, 'Content-Type': 'application/json'}
        for method, body in [('GET', None), ('POST', json.dumps({'import': self.ids[:2]}))]:
            status, _ = self.request(method, body=body, headers=headers)
            self.assertEqual(status, 500)
            self.assertEqual(path.read_bytes(), damaged)

    def test_restart_and_private_file(self):
        a, b, c = self.ids[:3]
        self.post({'import': [a, b]})
        self.save(c)
        self.save(a, False)
        self.assertEqual(self.favorites(), [c, b])
        self.assertTrue((self.private / 'favorites.json').is_file())
        for path in ('/private/favorites.json', '/test-private/favorites.json'):
            status, body = self.request(path=path)
            self.assertIn(status, (403, 404))
            self.assertNotIn(c.encode(), body)
        self.stop(self.process)
        self.start()
        self.assertEqual(self.favorites(), [c, b])


if __name__ == '__main__':
    unittest.main(verbosity=2)
