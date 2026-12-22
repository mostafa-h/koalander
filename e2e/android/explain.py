"""Prints each step of failed Maestro flows with its time, and the texts on screen at the failure."""
import json
import pathlib
import sys


def texts(node):
    values = node.get('attributes', {})
    own = [values[key] for key in ('text', 'accessibilityText') if values.get(key)]
    return own + [text for child in node.get('children', []) for text in texts(child)]


for path in sorted(pathlib.Path(sys.argv[1]).rglob('commands-*.json')):
    steps = json.loads(path.read_text())
    if not any(step['metadata'].get('status') == 'FAILED' for step in steps):
        continue
    print(path.name)
    for step in steps:
        meta = step['metadata']
        command = json.dumps({k: v for k, v in step['command'].items() if v}, ensure_ascii=False)
        print(meta.get('timestamp'), meta.get('duration'), meta.get('status'), command[:150])
        root = (meta.get('error') or {}).get('hierarchyRoot')
        if root:
            print('  on screen:', ' | '.join(texts(root)) or '(nothing)')
