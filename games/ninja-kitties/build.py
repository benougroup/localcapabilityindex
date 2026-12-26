#!/usr/bin/env python3
"""Build web HTML with separately served artwork.
Objective: retain game validation while producing a GitHub-friendly web build.
Expected output: index.html and validated relative PNG references.
Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
"""
# Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT — embed the combat-system module.
# Date: 2026-12-22 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261222-WEB-MIGRATION — external asset URLs; no gameplay changes.
import itertools
import json
import struct
import sys
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent
manifest = json.loads((ROOT / 'src/asset-manifest.json').read_text())
world_config = json.loads((ROOT / 'src/world-config.json').read_text())
question_types = json.loads((ROOT / 'src/questions/question_types_spec.json').read_text())
bank = json.loads((ROOT / 'src/questions/runtime-bank.json').read_text())
content_policy = json.loads((ROOT / 'src/questions/content-policy.json').read_text())
# Objective: Stop unreviewed question merges from silently entering Tier 1.
# Expected output: all current Tier 1 records exactly match the intentional review checkpoint and source ledger.
# Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
import hashlib
review = json.loads((ROOT / 'src/questions/tier1-review.json').read_text())['tier1']
actual_review = {q['identity']['item_id']: hashlib.sha256(json.dumps(q, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest() for q in bank['tier1']}
if len(actual_review) != len(bank['tier1']) or actual_review != review:
    raise ValueError('Tier 1 changed outside the reviewed checkpoint. Review sources and coverage before updating tier1-review.json.')
# Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261219-SCHOOL-BANK — require the reviewed adaptation ledger for newly authored school-bound Tier 1 items.
source_ledgers = [json.loads((ROOT / ('docs/' + name)).read_text()) for name in ['TIER1_PAPER_COVERAGE.json', 'TIER1_WORKSHEET_COVERAGE.json', 'SCHOOL_BANK_SOURCE_LEDGER_20261219.json']]
covered = {row['item_id'] for ledger in source_ledgers for row in ledger if row.get('status') == 'PLAYABLE'}
for q in bank['tier1']:
    provenance = q['identity'].get('provenance', {})
    if provenance.get('source_basis') in ['SCAN_REVIEWED_PAST_PAPER', 'SCAN_REVIEWED_WORKSHEET', 'SOURCE_BOUND_GAME_ADAPTATION'] and q['identity']['item_id'] not in covered:
        raise ValueError('Source-reviewed question is missing from the coverage ledger: ' + q['identity']['item_id'])
    if provenance.get('source_file_id') == '1FvyJOBCioalnDeS6x-g_Z3pBPz-ivIS1' and provenance.get('chapter') not in [1, 2, 3]:
        raise ValueError('New Science workbook scope is chapters 1–3 only.')

# Objective: Keep school-specified fact questions in Tier 1 and prevent regenerated advanced variants.
# Expected output: rejected retired IDs/declared topic descendants before any playable HTML is emitted.
# Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-DYK
for items in bank.values():
    for question in items:
        identity = question['identity']
        retired = identity['item_id'] in content_policy['blocked_item_ids']
        restricted = identity['tier'] in [2, 3] and any(identity.get('parent_tier1_ref') in topic['original_item_ids'] or identity.get('provenance', {}).get('content_topic') == topic['id'] for topic in content_policy['tier1_only_topics'])
        unlisted = any(identity.get('provenance', {}).get('content_topic') == topic['id'] and identity['item_id'] not in topic['original_item_ids'] for topic in content_policy['tier1_only_topics'])
        if retired or restricted or unlisted:
            raise ValueError('School fact topic is restricted to approved Tier 1 originals: ' + identity['item_id'])
for topic in content_policy['tier1_only_topics']:
    originals = [q['identity']['item_id'] for items in bank.values() for q in items if q['identity']['tier'] == 1 and q['identity'].get('provenance', {}).get('content_topic') == topic['id']]
    if len(originals) != len(topic['original_item_ids']) or set(originals) != set(topic['original_item_ids']):
        raise ValueError('All approved Tier 1 school facts must be present exactly once.')


# Objective: Reject ambiguous damage axes before shipping any move labels or impact code.
# Expected output: all playable moves declare delivery, school and magic eligibility; missing art remains independently validated.
# Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN
for hero, moves in world_config['combat']['moves'].items():
    for key, move in moves.items():
        if move.get('delivery') not in {'melee', 'ranged', 'support'} or move.get('school') not in {'physical', 'fire', 'ice', 'lightning'} or not isinstance(move.get('requiresMagic'), bool):
            raise ValueError('Explicit attack axes required: ' + hero + '/' + key)
        if key == 'base' and (move['school'] != 'physical' or move['requiresMagic']):
            raise ValueError('Scratch must stay physical and usable while sealed.')
        if not isinstance(move.get('damage'), int) or move['damage'] < 0:
            raise ValueError('Nonnegative authored base damage required: ' + hero + '/' + key)

# Validate authored choices before emitting any playable file: missing data never becomes a text box.
for items in bank.values():
    for question in items:
        # Validate subject/term metadata without guessing missing curriculum labels.
        # Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SUBJECT-TERM
        identity = question['identity']
        slug_pattern = r'[a-z][a-z0-9]*(?:-[a-z0-9]+)*'
        if not isinstance(identity.get('subject'), str) or not re.fullmatch(slug_pattern, identity['subject']):
            raise ValueError('A stable subject ID is required: ' + identity['item_id'])
        if 'term' not in identity or (identity['term'] is not None and (not isinstance(identity['term'], str) or not re.fullmatch(slug_pattern, identity['term']))):
            raise ValueError('A stable term ID or explicit null is required: ' + identity['item_id'])
        assessment = question['assessment']
        spec = question_types['templates'][question['presentation']['layout_template']]
        interaction = question['interaction']
        # Objective: Validate authored section trays against every accepted caption before publishing.
        # Expected output: malformed sections or unconstructible/unchecked accepted combinations fail the build.
        # Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-ENGLISH
        sections = assessment.get('caption_sections')
        if sections is not None:
            if question['presentation']['layout_template'] != 'SCENE_CAPTION_BUILDER' or not isinstance(sections, list) or len(sections) != 3 or [part.get('key') for part in sections] != ['who', 'action', 'where']:
                raise ValueError('Caption sections must be who/action/where: ' + identity['item_id'])
            for part in sections:
                if not all(isinstance(part.get(key), str) and part[key].strip() for key in ['label', 'prompt']) or not part.get('answers') or not isinstance(part.get('distractors'), list):
                    raise ValueError('Caption section labels and choices are required: ' + identity['item_id'])
                if any(not isinstance(value, str) or not value.strip() for value in part['answers'] + part['distractors']):
                    raise ValueError('Empty caption fragment: ' + identity['item_id'])
            combinations = {' '.join(parts) for parts in itertools.product(*(part['answers'] for part in sections))}
            if combinations != {assessment['target_answer'], *assessment.get('accepted_answers', [])}:
                raise ValueError('Caption accepted answers must match section combinations: ' + identity['item_id'])

        if spec['formats'].get(interaction['answer_format']) != interaction['input_mechanism']:
            raise ValueError('Unsupported answer format/input pairing: ' + question['identity']['item_id'])
        if 'stage' in question['engine_binding'] or 'pacing' not in question['engine_binding']:
            raise ValueError('Question must use stage-agnostic canonical pacing fields.')
        # Objective: compare option identities using the item assessment mode.
        # Expected output: normalized identity while preserving assessed punctuation/case.
        # Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
        def choice_key(value):
            value = unicodedata.normalize('NFKC', value).replace('’', "'").replace('‘', "'")
            if assessment.get('comparison') != 'EXACT':
                value = re.sub(r'[.,!?;:]', '', value.lower())
            return ' '.join(value.split())
        if question['presentation']['layout_template'] == 'SCHOOL_PAPER_TASK':
            task = assessment.get('paper_task', {})
            if task.get('kind') not in {'choice','bank','number','words','set','order','line','drawing','abacus','vertices','spell'} or not assessment.get('target_answer'):
                raise ValueError('Invalid reviewed paper response: '+identity['item_id'])
            if task['kind'] in {'choice','bank','set','order'} and not task.get('options'):
                raise ValueError('Paper choices missing: '+identity['item_id'])
            if task['kind'] in {'choice', 'bank'} and not any(choice_key(assessment['target_answer']) == choice_key(str(v)) for v in task['options']):
                raise ValueError('Source answer absent from options: ' + identity['item_id'])
            if task['kind'] in {'set', 'order'} and not all(v in list(map(str, task['options'])) for v in assessment['target_answer'].split(' | ')):
                raise ValueError('Source selections absent from options: ' + identity['item_id'])
            if task['kind'] == 'line' and (not task.get('geometry') or task['geometry'].get('mode') not in ['perpendicular', 'acute', 'obtuse']):
                raise ValueError('Source line geometry required: ' + identity['item_id'])
            if task['kind'] == 'drawing' and not task.get('rubric'):
                raise ValueError('Grown-up drawing rubric required: ' + identity['item_id'])
            if task['kind'] == 'spell' and not any(re.fullmatch(r"[A-Za-z .'?!]+", v) for v in [assessment['target_answer'], *assessment.get('accepted_answers', [])]):
                raise ValueError('Spelling answer cannot be built with the letter keypad: ' + identity['item_id'])
            if question['engine_binding']['pacing']['timer_mode'] != 'UNTIMED':
                raise ValueError('Paper tasks must allow reading/working time.')
            continue
        wrong = assessment.get('wrong_answers', [])
        values = [entry.get('answer', entry.get('choice_text', '')) for entry in wrong]
        keys = [choice_key(value) for value in values]
        if len(values) != 3 or any(not value for value in values) or len(set(keys)) != 3 or choice_key(assessment['target_answer']) in keys:
            raise ValueError('Three distinct calibrated distractors required: ' + question['identity']['item_id'])

embedded = {}
missing = []
for item in manifest['assets']:
    sheet = item.get('sprite_sheet')
    if sheet and (sheet['columns'] * sheet['frame_width'], sheet['rows'] * sheet['frame_height']) != (item['width'], item['height']):
        raise ValueError(f'Invalid sprite grid metadata: {item["key"]}')
    path = ROOT / item['path']
    if path.is_file():
        if path.read_bytes()[:8] != b'\x89PNG\r\n\x1a\n':
            raise ValueError(f'Expected a real PNG, not a renamed file: {path}')
        width, height = struct.unpack('>II', path.read_bytes()[16:24])
        if (width, height) != (item['width'], item['height']):
            raise ValueError(f'Wrong PNG size for {path}: {width}x{height}; expected {item["width"]}x{item["height"]}')
        web_path = item.get('web_path', item['path'])
        if not (ROOT / web_path).is_file():
            missing.append(web_path)
        embedded[item['key']] = web_path
    else:
        missing.append(item['path'])
if '--check-assets' in sys.argv and missing:
    raise SystemExit(f'Artwork incomplete: {len(missing)} files missing. See src/asset-manifest.json')
# Escaping < prevents source text from terminating the containing script element.
data = '\n'.join('const ' + name + ' = ' + json.dumps(value, ensure_ascii=False).replace('<', '\\u003c') + ';' for name, value in [
    ('QUESTION_CONTENT_POLICY', content_policy), ('QUESTION_TYPES', question_types), ('WORLD_CONFIG', world_config), ('MASTER_QUESTION_BANK', bank), ('ASSET_MANIFEST', manifest), ('EMBEDDED_ASSETS', embedded)
])
html = (ROOT / 'src/shell.html').read_text().replace('/*__DATA__*/', data).replace('/*__WORLD__*/', (ROOT / 'src/world.js').read_text()).replace('/*__QUESTION_CONTRACT__*/', (ROOT / 'src/question-contract.js').read_text()).replace('/*__QUESTION_UI__*/', (ROOT / 'src/question-ui.js').read_text()).replace('/*__AUDIO__*/', (ROOT / 'src/audio.js').read_text()).replace('/*__SPIRIT_SYSTEM__*/', (ROOT / 'src/spirit-system.js').read_text()).replace('/*__PROGRESSION__*/', (ROOT / 'src/progression.js').read_text()).replace('/*__BATTLE_RULES__*/', (ROOT / 'src/battle-rules.js').read_text()).replace('/*__CAMPAIGN__*/', (ROOT / 'src/campaign.js').read_text()).replace('/*__MAZE_ENCOUNTERS__*/', (ROOT / 'src/maze-encounters.js').read_text()).replace('/*__ELEMENTAL_MAGIC__*/', (ROOT / 'src/elemental-magic.js').read_text()).replace('/*__COMBAT_SYSTEM__*/', (ROOT / 'src/combat-system.js').read_text()).replace('/*__GAME__*/', (ROOT / 'src/game.js').read_text())
(ROOT / 'index.html').write_text(html)
print(f'Built web index.html: {sum(map(len, bank.values()))} questions; {len(embedded)}/{len(manifest["assets"])} assets referenced.')
if missing:
    print('Artwork pending: see src/asset-manifest.json and docs/NANO_BANANA_IMPLEMENTATION.md')
