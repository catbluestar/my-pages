#!/usr/bin/env python3
"""Validate the product-goal ledger; never substitute this for gameplay review."""
from pathlib import Path
import argparse
import json
import re
import sys


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--require-complete', action='store_true',
                        help='Fail if any required product goal is still open.')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    ledger = root / 'PRODUCT_GOALS.md'
    document = ledger.read_text(encoding='utf-8')
    headings = list(re.finditer(r'^## (G\d{2}) — (.+)$', document, re.M))
    errors, goals = [], []
    identifiers = [match[1] for match in headings]
    if len(identifiers) != len(set(identifiers)):
        errors.append('Duplicate required goal IDs')
    for number in range(1, 20):
        if f'G{number:02}' not in identifiers:
            errors.append(f'Missing existing goal G{number:02}; do not delete goals to close the project')
    for index, match in enumerate(headings):
        end = headings[index + 1].start() if index + 1 < len(headings) else len(document)
        section = document[match.end():end].split('\n## ', 1)[0]
        fields = {}
        for label in ['狀態', '現況', '改善做法', '下一步']:
            found = re.search(r'^' + label + r'：(.+)$', section, re.M)
            if not found or not found[1].strip():
                errors.append(f'{match[1]} missing {label}')
            fields[label] = found[1].strip() if found else ''
        status = fields['狀態']
        if status not in ['待改善', '待驗收'] and not status.startswith('已驗收（'):
            errors.append(f'{match[1]} invalid status: {status}')
        checks = re.findall(r'^- \[([ xX])\] (.+)$', section, re.M)
        if len(checks) < 2:
            errors.append(f'{match[1]} requires at least two concrete acceptance checks')
        evidence = re.search(r'^證據：(.+)$', section, re.M)
        links = re.findall(r'\[[^\]]+\]\(([^)]+)\)', evidence[1] if evidence else '')
        if not evidence or not links:
            errors.append(f'{match[1]} missing linked evidence')
        if not re.search(r'最近核對：\d{4}-\d{2}-\d{2}', section):
            errors.append(f'{match[1]} missing review date')
        closed = status.startswith('已驗收（')
        unchecked = sum(flag == ' ' for flag, _ in checks)
        if closed and unchecked:
            errors.append(f'{match[1]} says accepted but has {unchecked} unchecked conditions')
        if not closed and checks and not unchecked:
            errors.append(f'{match[1]} all conditions checked but status still open; review the evidence')
        goals.append(dict(id=match[1], title=match[2], status=status,
                          accepted=closed, checked=len(checks)-unchecked,
                          totalChecks=len(checks)))
    # Evidence must be reachable, including links outside the evidence line.
    for target in re.findall(r'\[[^\]]+\]\(([^)]+)\)', document):
        if re.match(r'^[a-zA-Z]+:', target) or target.startswith('#'):
            continue
        path = target.split('#', 1)[0]
        if not (root / path).is_file():
            errors.append(f'Broken local evidence link: {target}')
    state = json.loads((root / 'PROJECT_STATUS.json').read_text(encoding='utf-8'))
    if state.get('productGoalFile') != 'PRODUCT_GOALS.md':
        errors.append('PROJECT_STATUS.json must point to the canonical PRODUCT_GOALS.md')
    open_ids = [goal['id'] for goal in goals if not goal['accepted']]
    overall = re.search(r'^整體狀態：(.+)$', document, re.M)
    overall = overall[1].strip() if overall else ''
    if overall not in ['進行中', '已完成']:
        errors.append('Invalid or missing overall state')
    if open_ids and (overall == '已完成' or state.get('status') == 'complete'):
        errors.append('Open required goals forbid overall completion')
    if not open_ids and overall != '已完成':
        errors.append('All required goals are accepted; perform the final whole-product review and update overall state')
    blocked = args.require_complete and (bool(open_ids) or overall != '已完成')
    print(json.dumps(dict(valid=not errors, overall=overall,
        totalRequired=len(goals), acceptedWithinRecordedScope=len(goals)-len(open_ids),
        openGoalIds=open_ids, allGoalsAccepted=not open_ids,
        completionBlocked=bool(open_ids) or overall != '已完成',
        reviewIsMetadataOnly=True, goals=goals, errors=errors),
        ensure_ascii=False, indent=2))
    return 1 if errors else 2 if blocked else 0


if __name__ == '__main__':
    sys.exit(main())
