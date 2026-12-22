"""Renders the pictures in src/stills from the 3D model. Run `npx vite --port 5199` first, then: python3 tools/stills.py tools/stills.json"""
import sys,json
from playwright.sync_api import sync_playwright
J=json.loads(open(sys.argv[1]).read())
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for j in J:
        pg=b.new_page(viewport={'width':j['w'],'height':j['h']}); pg.on('pageerror',lambda e:print('E',str(e)[:500]))
        pg.goto('http://localhost:5199/lab/index.html'); pg.wait_for_function('window.ready',timeout=60000)
        pg.evaluate("T.name("+json.dumps(j.get('name',''))+")"); pg.evaluate('T.shot('+json.dumps(j['s'])+')'); pg.screenshot(path=j['o'],type='png'); pg.close()
    b.close()
