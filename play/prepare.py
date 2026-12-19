from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
from shutil import copy2, copytree, ignore_patterns
import sys
import json
import re

project = Path(__file__).resolve().parent
repo = project.parent
apk = Path(sys.argv[1])
if sha256(apk.read_bytes()).hexdigest() != '7bd5db4376b0c89b66856b054dbfa2e6fdf3628b4cb596e1a0dceaa4d2e7e7db':
    raise ValueError('APK risorse diverso dalla beta approvata 0.0.86')
target = project / 'generated'
with ZipFile(apk) as archive:
    for name in archive.namelist():
        if name.startswith('assets/') and not name.endswith('/'):
            dest = target / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(archive.read(name))
# Rescue portraits and their turn maps are needed only when that friend appears.
atlas_file = target / 'assets/assets/wardrobe-frames.js'
source = atlas_file.read_text(encoding='utf-8').strip()
atlas = json.loads(source.removeprefix('const TAILOR=').removesuffix(';'))
def encode(value):
    return json.dumps(value, separators=(',', ':'))
for friend, poses in atlas['companions'].items():
    motion = atlas['motion'].pop(friend)
    script = f'TAILOR.motion[{encode(friend)}]={encode(motion)};TAILOR.companions[{encode(friend)}]={encode(poses)};'
    (atlas_file.parent / f'poses-{friend}.js').write_text(script, encoding='utf-8')
atlas['companions'] = {}
atlas_file.write_text('const TAILOR=' + encode(atlas) + ';', encoding='utf-8')
for name in ['index.html','storybook.css','album.css','feedback.js','stage.js','puzzle.js','wardrobe.js','play-shop.js','companion-magic.js']:
    copy2(repo / 'radura' / name, target / 'assets' / name)
copytree(repo / 'radura/story111', target / 'assets/story111', dirs_exist_ok=True, ignore=ignore_patterns('ink-*.webp', 'hd-*.webp', '[1235].webp'))
java = target / 'java'
java.mkdir(parents=True, exist_ok=True)
for name in ['MainActivity','JourneyStore','PlayerTransport','GamePageClient']:
    copy2(repo / (name+'.java'), java)
# Catch drift between the account actions exercised by release QA and the Android bridge.
transport = (java / 'PlayerTransport.java').read_text(encoding='utf-8')
allowed = re.search(r'path\.matches\("([^"]+)"\)', transport).group(1)
required = {'/account/code', '/recover', '/login', '/register', '/logout', '/account/delete', '/account/password'}
for route in required:
    if not re.fullmatch(allowed, route):
        raise ValueError(f'Android account bridge rejects {route}')
icons = target / 'res' / 'drawable-nodpi'
icons.mkdir(parents=True, exist_ok=True)
copy2(repo / 'radura/runa-icon.png', icons / 'launcher.png')
copy2(target / 'assets/islands/runa-sign.webp', icons / 'mochi_sign.webp')
copy2(target / 'assets/islands/overlook-0.webp', icons / 'mochi_launch_panorama.webp')
