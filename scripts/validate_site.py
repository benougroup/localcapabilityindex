#!/usr/bin/env python3
"""Objective: reject broken web paths, oversized GitHub files and private source URLs.
Expected output: concise validation result, or a nonzero exit with actionable failures.
Date: 2026-12-22 (Asia/Hong_Kong) | By: Codex | Created | NK-20261222-WEB-MIGRATION.
"""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import ast
import json

ROOT = Path(__file__).resolve().parents[1]
errors = []

# Objective: extract static navigation and media URLs without interpreting JavaScript.
# Expected output: the page's local href/src attributes for existence checks.
# Date: 2026-12-22 (Asia/Hong_Kong) | By: Codex | Created | NK-20261222-WEB-MIGRATION.
class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.base = ""

    # Objective: collect navigable/media references in a start tag.
    # Expected output: appended href/src strings; absent values are ignored.
    # Date: 2026-12-22 (Asia/Hong_Kong) | By: Codex | Created | NK-20261222-WEB-MIGRATION.
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if tag == 'base' and key == 'href':
                self.base = value
            elif key in ('href', 'src') and value:
                self.links.append(value)

pages = [ROOT / '404.html', ROOT / 'games/ninja-kitties/index.html']
entries = ['', 'stages', 'questions', 'quizzes', 'play', 'progress', 'grown-ups', 'results', 'learn/time', 'learn/equations', 'learn/english', 'teach/clock', 'teach/duration', 'teach/words', 'teach/review', 'learn/humanities', 'learn/science', 'games/trail']
pages.extend(ROOT / slug / 'index.html' for slug in entries)
artwork = [
    'frizzy','cave','shadow_beast','dark_wizard','dark_wizard_rush','wizard_cast','shadow_centipede',
    'hollow','shadow_spider','nightmare_horse','meadow','fat_daddy_sit','fat_daddy_eat',
    'observatory','wizard-hall','courtyard','vfx_black_hole','vfx_fireball','vfx_ice',
    'vfx_lightning','vfx_lightning_orb','vfx_puff','vfx_star',
    'flame_dark_purple','flame_light_blue','flame_red','flame_yellow'
]
artwork.extend(hero + pose for hero in ('furry','fluffy','fuzzy') for pose in ('','_walk','_power','_attack'))
for art in artwork:
    if not (ROOT / 'assets' / (art+'.webp')).is_file():
        errors.append('Missing artwork: '+art)
content = (ROOT / 'assets/bank.js').read_text()
academy = json.loads(content.split('=',1)[1].strip().rstrip(';'))
notes = (ROOT / 'assets/discover.js').read_text().split('const fieldNotes=', 1)[1].split('\n];', 1)[0] + ']'
for key, _, source, _, _, rows in ast.literal_eval(notes):
    for i, (prompt, answer, b, c, explanation) in enumerate(rows):
        if not all((source, prompt, answer, b, c, explanation)):
            errors.append(f'Incomplete learning card: {key}-{i}')
        academy['cards'].append({'id': f'cave-{key}-{i}', 'key': answer, 'options': [answer, b, c]})
ids = set()
for q in academy['cards']:
    if q['id'] in ids or q['options'].count(q['key']) != 1 or len(set(q['options'])) != len(q['options']):
        errors.append('Check choices or duplicate ID: '+q['id'])
    if q.get('figure') and q['figure'] not in academy['figures']:
        errors.append('Missing figure: '+q['id'])
    ids.add(q['id'])
for page in pages:
    if not page.exists():
        errors.append('Missing page: ' + str(page.relative_to(ROOT)))
        continue
    parser = PageLinks()
    parser.feed(page.read_text())
    for link in parser.links:
        parsed = urlsplit(link)
        if parsed.scheme or parsed.netloc or not parsed.path:
            continue
        target = (ROOT / unquote(parsed.path.lstrip('/'))) if parsed.path.startswith('/') else page.parent / parser.base / unquote(parsed.path)
        if target.is_dir():
            target /= 'index.html'
        if not target.is_file():
            errors.append(f'{page.relative_to(ROOT)} -> missing {link}')
for folder in ['hkg', 'flk', 'sgp', 'pcn', 'shn', 'sjm', 'experiments', 'premium-blogs']:
    if (ROOT / folder).exists():
        errors.append('Legacy web folder is still served: ' + folder)
for path in ROOT.rglob('*'):
    if '.git' in path.parts or not path.is_file():
        continue
    if path.stat().st_size >= 100 * 1024 * 1024:
        errors.append('File exceeds GitHub regular-file limit: ' + str(path.relative_to(ROOT)))
    if path.suffix in ('.json', '.js', '.html', '.md'):
        text = path.read_text()
        if any(value in text for value in ['drive.google.com/', 'docs.google.com/', 'codex-remote-attachments/']):
            errors.append('Private source reference in web tree: ' + str(path.relative_to(ROOT)))
manifest = json.loads((ROOT / 'games/ninja-kitties/src/asset-manifest.json').read_text())
for asset in manifest['assets']:
    if not (ROOT / 'games/ninja-kitties' / asset['path']).is_file():
        errors.append('Missing adventure asset: ' + asset['path'])
if errors:
    raise SystemExit('\n'.join(errors))
print(f'PASS: {len(pages)} web pages, {len(ids)} learning cards, {len(manifest["assets"])} RPG assets, local links, file sizes and public-source boundary.')
