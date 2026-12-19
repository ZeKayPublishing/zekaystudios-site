"""Make a game's page the studio's home page: the Featured game.

    python tools/feature.py luck-of-the-drop

index.html is then a copy of games/<game>/index.html with its links shortened for the root and <body class="... home">, which is
what shows the words "Featured Game". Never edit index.html by hand: change the game's page and run this again, then
tools/stamp_versions.py."""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
game = sys.argv[1]
t = open(os.path.join(ROOT, 'games', game, 'index.html'), 'rb').read().decode('utf-8')
t = t.replace('href="../../"', 'href="./"').replace('../../', './')
t, n = re.subn(r'<body class="', '<body class="home ', t, count=1)
assert n == 1, 'no <body class="...">'
t = re.sub(r'<title>(.*?) \| ZeKay Studios</title>', r'<title>ZeKay Studios | \1</title>', t)
t = t.replace('<meta property="og:url" content="https://zekaystudios.com/games/%s/">' % game, '<meta property="og:url" content="https://zekaystudios.com/">')
t = t.replace('<head>', '<head>\n<!-- Made by tools/feature.py from games/%s/index.html. Change that page, not this one. -->' % game, 1)
open(os.path.join(ROOT, 'index.html'), 'wb').write(t.encode('utf-8'))
print('index.html now shows', game)
