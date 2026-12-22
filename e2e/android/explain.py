"""Prints each step of failed Maestro flows with its time, and the texts on screen at the failure."""
import json
import pathlib
import sys


def texts(node):
    """Every readable text in a saved screen, whatever the nesting."""
    if isinstance(node, list):
        return [text for child in node for text in texts(child)]
    if not isinstance(node, dict):
        return []
    own = [node[key] for key in ('text', 'accessibilityText') if isinstance(node.get(key), str) and node[key]]
    return own + [text for value in node.values() for text in texts(value)]


for path in sorted(pathlib.Path(sys.argv[1]).rglob('commands*.json')):
    steps = json.loads(path.read_text())
    if not any(step['metadata'].get('status') == 'FAILED' for step in steps):
        continue
    print(path.name)
    for step in steps:
        meta = step['metadata']
        command = json.dumps({k: v for k, v in step['command'].items() if v}, ensure_ascii=False)
        print(meta.get('timestamp'), meta.get('duration'), meta.get('status'), command[:150])

for path in sorted(pathlib.Path(sys.argv[1]).rglob('screen-hierarchy/*.json')):
    print(path.name, 'on screen:', ' | '.join(texts(json.loads(path.read_text()))) or '(nothing)')
