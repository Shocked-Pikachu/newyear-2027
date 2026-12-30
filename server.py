"""新年星轨手札小组试跑服务。仅处理活动页面及匿名选词。"""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from contextlib import contextmanager
import hashlib,json,sqlite3,re,argparse
ROOT=Path(__file__).resolve().parent
DB=ROOT/'wishes8.sqlite3'
WORD_IDS = {
    '/api': list(range(112)),
    '/api/v43': [
        group * 12 + slot if slot < 12 else 112 + group * 3 + slot - 12
        for group in range(8) for slot in range(15)
    ] + [
        97, 102, 110, 136, 96, 109, 137, 138, 105, 111, 139, 140, 98, 108, 141, 142,
        106, 143, 144, 145, 101, 104, 146, 147, 99, 100, 148, 149, 103, 107, 150, 151,
    ],
}
@contextmanager
def connect():
    con=sqlite3.connect(DB,timeout=5)
    try:
        with con:
            yield con
    finally:
        con.close()
def init():
    with connect() as con:
        con.execute("CREATE TABLE IF NOT EXISTS choices(ticket TEXT NOT NULL,word INTEGER NOT NULL, PRIMARY KEY(ticket,word))")
def totals(con,ids):
    counts=dict(con.execute("SELECT word,count(*) FROM choices GROUP BY word"))
    c=[counts.get(i,0) for i in ids]
    return {'n':con.execute("SELECT count(DISTINCT ticket) FROM choices").fetchone()[0],'c':c}
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def respond(self,data,status=200,content_type='application/json; charset=utf-8'):
        if not isinstance(data,bytes):data=json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type',content_type)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        path=urlsplit(self.path).path
        if path in ('/','/live','/live/','/screen/','/newyear.html'):
            return self.respond((ROOT/'newyear.html').read_bytes(),content_type='text/html; charset=utf-8')
        static = {
            r'/art/(?:scene-[0-7]|hero2?|faculty-logo)-[0-9a-f]{12}\.webp': 'image/webp',
            r'/fonts/(?:noto-serif-sc-v(?:43|50|51)|home|lxgw-wenkai-lite-scenes|noto-serif-sc-verse)-[0-9a-f]{12}\.woff2': 'font/woff2',
            r'/data/starts-[0-9a-f]{12}\.bin': 'application/octet-stream',
        }
        for pattern,mime in static.items():
            if re.fullmatch(pattern,path):
                asset=ROOT/path.lstrip('/')
                if asset.is_file():
                    return self.respond(asset.read_bytes(),content_type=mime)
        if path=='/screen':
            self.send_response(302);self.send_header('Location','/screen/');self.end_headers();return
        if path in WORD_IDS:
            with connect() as con:
                con.execute('BEGIN')
                return self.respond(totals(con,WORD_IDS[path]))
        self.respond({},404)
    def do_POST(self):
        ids=WORD_IDS.get(urlsplit(self.path).path)
        if not ids:return self.respond({},404)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 1<=size<=512 or self.headers.get_content_type()!='application/json':raise ValueError()
            data=json.loads(self.rfile.read(size))
            if type(data)!=dict or set(data)!={'id','words'} or not re.fullmatch('[0-9a-f]{32}',data['id']):raise ValueError()
            ws=data['words']
            if type(ws)!=list or not 5<=len(ws)<=8 or any(type(i)!=int or not 0<=i<len(ids) for i in ws) or len(set(ws))!=len(ws):raise ValueError()
            ticket=hashlib.sha256(data['id'].encode()).hexdigest()
        except (ValueError,TypeError,KeyError):
            return self.respond({},400)
        with connect() as con:
            con.execute("DELETE FROM choices WHERE ticket=?",(ticket,))
            con.executemany("INSERT INTO choices(ticket,word) VALUES(?,?)",((ticket,ids[i]) for i in ws))
            result=totals(con,ids)
        self.respond(result)
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--host',default='127.0.0.1')
    ap.add_argument('--port',type=int,default=8027)
    a=ap.parse_args()
    init()
    print('浏览器打开 http://%s:%d/live/    大屏 /screen/    Ctrl+C 结束'%(a.host,a.port),flush=True)
    try:ThreadingHTTPServer((a.host,a.port),Handler).serve_forever()
    except KeyboardInterrupt:pass
