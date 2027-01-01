#!/usr/bin/env python3
"""每次改了大廳的 js / css / 封面圖，推上去之前跑一次：python3 automation/bump-assets.py
把 index.html 引用的檔案網址加上「內容雜湊」?v=xxxx，瀏覽器就不會拿到快取的舊檔（Cloudflare 會讓瀏覽器快取 4 小時）。
封面圖用 bz-play.js 裡的 COVER_V（整個 lobby-img 資料夾的雜湊）。"""
import hashlib, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "遊戲")
def h(path):
    return hashlib.md5(open(os.path.join(ROOT, path), "rb").read()).hexdigest()[:8]
# 1) 封面圖雜湊寫進 bz-play.js
m = hashlib.md5()
for d, _, fs in sorted(os.walk(os.path.join(ROOT, "lobby-img"))):
    for f in sorted(fs):
        m.update(f.encode()); m.update(open(os.path.join(d, f), "rb").read())
js = open(os.path.join(ROOT, "bz-play.js"), encoding="utf-8").read()
js = re.sub(r'var COVER_V = "[^"]*";', 'var COVER_V = "%s";' % m.hexdigest()[:8], js)
open(os.path.join(ROOT, "bz-play.js"), "w", encoding="utf-8").write(js)
# 2) index.html 裡的本地 js / css 加上 ?v=
p = os.path.join(ROOT, "index.html")
s = open(p, encoding="utf-8").read()
def fix(mo):
    attr, url = mo.group(1), mo.group(2)
    base = url.split("?")[0]
    f = base[2:] if base.startswith("./") else base
    if "/" in f.strip("./") or not os.path.exists(os.path.join(ROOT, f)): return mo.group(0)
    return '%s="%s?v=%s"' % (attr, base, h(f))
s = re.sub(r'(src|href)="(\.?/?bz-[\w-]+\.(?:js|css)(?:\?v=\w+)?)"', fix, s)
open(p, "w", encoding="utf-8").write(s)
print("ok", m.hexdigest()[:8])
# 3) 每個遊戲頁面裡的 ../bz-rest.js（休息時間）也加上 ?v=
import glob
rv = h("bz-rest.js")
for gp in glob.glob(os.path.join(ROOT, "*", "*.html")):
    g = open(gp, encoding="utf-8").read()
    g2 = re.sub(r'src="\.\./bz-rest\.js(?:\?v=\w+)?"', 'src="../bz-rest.js?v=%s"' % rv, g)
    if g2 != g: open(gp, "w", encoding="utf-8").write(g2)
