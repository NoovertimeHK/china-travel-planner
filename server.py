"""Local-only SQLite persistence. No public hosting or bank account connection."""
import argparse
import errno
from contextlib import contextmanager
from datetime import datetime, timezone
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import sqlite3
import uuid
import threading
import webbrowser

ROOT = Path(__file__).resolve().parent
EMPTY = dict(holdings=[], tiers={}, manual=[], wallet={}, legs=[], routeText="", demo=False)

class Store:
    def __init__(self, path):
        self.path = str(path)
        with self.connect() as db:
            db.execute("CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, state TEXT NOT NULL, version INTEGER NOT NULL, updated TEXT NOT NULL)")
            db.execute("CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, status TEXT NOT NULL, notes TEXT NOT NULL, updated TEXT NOT NULL)")

    @contextmanager
    def connect(self):
        connection = sqlite3.connect(self.path, timeout=10)
        try:
            with connection:
                yield connection
        finally:
            connection.close()

    def get(self, identity):
        with self.connect() as db:
            row = db.execute("SELECT state,version,updated FROM profiles WHERE id=?", (identity,)).fetchone()
        return dict(state=json.loads(row[0]), version=row[1], updated=row[2]) if row else dict(state=None, version=0, updated=None)

    def put(self, identity, state, version):
        if not isinstance(state, dict) or any(not isinstance(state.get(k), list) for k in ("holdings","manual","legs")):
            raise ValueError("档案格式不正确")
        for key in ("wallet","tiers"):
            if key in state and not isinstance(state[key],dict):
                raise ValueError("权益状态格式不正确")
        if len(state["manual"])>2000 or len(state["holdings"])>500 or len(state["legs"])>100:
            raise ValueError("超过本地原型单档案容量")
        encoded = json.dumps(state, ensure_ascii=False)
        stamp = datetime.now(timezone.utc).isoformat()
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT version FROM profiles WHERE id=?", (identity,)).fetchone()
            current = row[0] if row else 0
            if version != current:
                return None
            db.execute("INSERT INTO profiles VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state,version=excluded.version,updated=excluded.updated",
                       (identity, encoded, current+1, stamp))
        return dict(version=current+1, updated=stamp)

    def reviews(self):
        with self.connect() as db:
            rows = db.execute("SELECT id,status,notes,updated FROM reviews").fetchall()
        return {r[0]:dict(status=r[1],notes=r[2],updated=r[3]) for r in rows}

    def review(self, rule_id, status, notes):
        if status not in ("todo","entered","checked") or not isinstance(notes,str) or len(notes)>3000:
            raise ValueError("录入状态或备注不正确")
        stamp = datetime.now(timezone.utc).isoformat()
        with self.connect() as db:
            db.execute("INSERT INTO reviews VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,notes=excluded.notes,updated=excluded.updated",
                       (rule_id,status,notes,stamp))
        return dict(status=status,notes=notes,updated=stamp)

def make_server(host="127.0.0.1", port=8765, db_path=None):
    store=Store(db_path or ROOT/"travel-perks.sqlite3")
    catalog=json.loads((ROOT/"catalog.json").read_text(encoding="utf-8"))
    rule_ids={r["id"] for r in catalog["rules"]}
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def allowed_host(self):
            return self.headers.get("Host") in (f"127.0.0.1:{self.server.server_port}", f"localhost:{self.server.server_port}")

        def identity(self):
            cookie=SimpleCookie()
            try:
                cookie.load(self.headers.get("Cookie",""))
                identity=cookie["perks_profile"].value
                if str(uuid.UUID(identity))==identity:
                    return identity,False
            except (KeyError,ValueError):
                pass
            return str(uuid.uuid4()),True

        def reply(self, status, value, identity=None, mime="application/json; charset=utf-8"):
            body=value if isinstance(value,bytes) else json.dumps(value,ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header("Content-Type",mime)
            self.send_header("Content-Length",str(len(body)))
            self.send_header("Cache-Control","no-store")
            self.send_header("X-Content-Type-Options","nosniff")
            self.send_header("Referrer-Policy","no-referrer")
            if identity:
                self.send_header("Set-Cookie",f"perks_profile={identity}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000")
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if not self.allowed_host():
                return self.reply(403,dict(error="仅允许本机访问"))
            path=self.path.split("?")[0]
            if path=="/api/state":
                identity,new=self.identity()
                return self.reply(200,store.get(identity),identity if new else None)
            if path=="/api/admin":
                return self.reply(200,dict(catalog=catalog,reviews=store.reviews()))
            files={"/":"index.html","/index.html":"index.html","/admin":"admin.html","/admin.html":"admin.html"}
            if path in files:
                return self.reply(200,(ROOT/files[path]).read_bytes(),mime="text/html; charset=utf-8")
            return self.reply(404,dict(error="不存在此页面"))

        def do_POST(self):
            if not self.allowed_host() or self.headers.get("Origin") not in (
                    f"http://127.0.0.1:{self.server.server_port}",f"http://localhost:{self.server.server_port}"):
                return self.reply(403,dict(error="仅接受此本地页面提交"))
            if not self.headers.get("Content-Type","").startswith("application/json"):
                return self.reply(415,dict(error="请使用 JSON"))
            try:
                length=int(self.headers.get("Content-Length","0"))
                if length<=0 or length>1_000_000:
                    return self.reply(413,dict(error="档案大小超限"))
                payload=json.loads(self.rfile.read(length))
                if not isinstance(payload,dict):
                    raise ValueError("格式错误")
                path=self.path.split("?")[0]
                if path=="/api/state":
                    identity,new=self.identity()
                    result=store.put(identity,payload.get("state"),payload.get("version"))
                    return self.reply(200 if result else 409,result or dict(error="档案已在另一页更新。请导出本页备份后刷新。"),identity if new else None)
                if path=="/api/admin":
                    if payload.get("id") not in rule_ids:
                        raise ValueError("未知规则")
                    return self.reply(200,store.review(payload["id"],payload.get("status"),payload.get("notes","")))
                return self.reply(404,dict(error="未知接口"))
            except (ValueError,TypeError,KeyError):
                return self.reply(400,dict(error="请检查提交内容"))

    return ThreadingHTTPServer((host,port),Handler)

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--port",type=int,default=8765)
    parser.add_argument("--db",type=Path,help="Optional separate local database for preview testing")
    parser.add_argument("--open",action="store_true",help="Open the user page in the default browser after starting")
    args=parser.parse_args()
    try:
        instance=make_server(port=args.port,db_path=args.db)
    except OSError as error:
        if not args.open or error.errno not in (errno.EADDRINUSE,10048):
            raise
        instance=make_server(port=0,db_path=args.db)
    with instance as server:
        url=f"http://127.0.0.1:{server.server_port}/"
        print(f"用户端 {url}",flush=True)
        print(f"录入后台 {url}admin",flush=True)
        if args.open:
            opener=threading.Timer(0.5,lambda:webbrowser.open(url))
            opener.daemon=True
            opener.start()
        server.serve_forever()
