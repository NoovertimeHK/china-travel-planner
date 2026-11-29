import http.cookiejar
import json
from pathlib import Path
import tempfile
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import build_opener, HTTPCookieProcessor, ProxyHandler, Request
from server import EMPTY, Store, make_server

class BackendTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name)/"test.sqlite3"
        self.server = make_server(port=0,db_path=self.db)
        self.thread = threading.Thread(target=self.server.serve_forever,daemon=True)
        self.thread.start()
        self.base=f"http://127.0.0.1:{self.server.server_port}"
        self.client=build_opener(ProxyHandler({}),HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.tmp.cleanup()

    def request(self,path,payload=None,client=None,origin=True):
        headers={}
        if payload is not None:
            headers["Content-Type"]="application/json"
            if origin:
                headers["Origin"]=self.base
        request=Request(self.base+path,data=None if payload is None else json.dumps(payload).encode(),headers=headers)
        try:
            with (client or self.client).open(request) as response:
                raw=response.read()
                return response.status,json.loads(raw) if response.headers["Content-Type"].startswith("application/json") else raw
        except HTTPError as error:
            with error:
                return error.code,json.loads(error.read())

    def test_persist_profiles_isolation_and_version_conflict(self):
        self.assertEqual(self.request("/api/state")[1]["version"],0)
        state={**EMPTY,"holdings":["hsbc","fliggy"],"tiers":{"fliggy":"F5"},"wallet":{"hsbc-air":{"remaining":3}}}
        self.assertEqual(self.request("/api/state",dict(state=state,version=0))[0],200)
        self.assertEqual(self.request("/api/state")[1]["state"],state)
        self.assertEqual(self.request("/api/state",dict(state=EMPTY,version=0))[0],409)
        other=build_opener(ProxyHandler({}),HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.assertIsNone(self.request("/api/state",client=other)[1]["state"])
        # Reopening SQLite after writes proves data is on disk, not a process dictionary.
        with Store(self.db).connect() as connection:
            self.assertEqual(connection.execute("SELECT COUNT(*) FROM profiles").fetchone()[0],1)

    def test_review_progress_is_separate_and_persistent(self):
        value=dict(id="hsbc-air",status="checked",notes="待本期场馆表二次核对")
        self.assertEqual(self.request("/api/admin",value)[0],200)
        self.assertEqual(self.request("/api/admin")[1]["reviews"]["hsbc-air"]["notes"],value["notes"])
        self.assertEqual(Store(self.db).reviews()["hsbc-air"]["status"],"checked")
        self.assertIsNone(self.request("/api/state")[1]["state"])
        self.assertEqual(self.request("/api/admin",dict(id="unknown",status="checked"))[0],400)

    def test_loopback_write_scope_and_routes(self):
        self.assertEqual(self.request("/")[0],200)
        self.assertIn("bulkCredit".encode(),self.request("/")[1])
        self.assertEqual(self.request("/admin")[0],200)
        self.assertEqual(self.request("/travel-perks.sqlite3")[0],404)
        self.assertEqual(self.request("/../server.py")[0],404)
        self.assertEqual(self.request("/api/state",dict(state=EMPTY,version=0),origin=False)[0],403)
        self.assertEqual(self.request("/api/state",dict(state=[] ,version=0))[0],400)

if __name__=="__main__":
    unittest.main(verbosity=2)
