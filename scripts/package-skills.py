"""Publish only the reviewed single-file skills. Run via npm run skills:pack."""

import json
import re
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / '.agents' / 'skills'
OUTPUT = ROOT / 'case-assistant-skills.zip'


def main():
    names = sorted(json.loads((ROOT / 'evals' / 'skills.json').read_text(encoding='utf-8')))
    if not names or SOURCE.is_symlink() or SOURCE.parent.is_symlink():
        raise ValueError('Expected a nonempty local skill collection')
    contents = {}
    for name in names:
        if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', name):
            raise ValueError('Invalid skill name')
        path = SOURCE / name / 'SKILL.md'
        if path.parent.is_symlink() or path.is_symlink() or not path.is_file():
            raise ValueError(f'Expected a regular skill file for {name}')
        contents[f'{name}/SKILL.md'] = path.read_bytes()

    # Use a fixed timestamp, permissions, order and stored bytes for reproducible archives.
    with TemporaryDirectory(dir=OUTPUT.parent) as temp:
        archive = Path(temp) / OUTPUT.name
        with ZipFile(archive, 'w') as bundle:
            for filename, data in contents.items():
                entry = ZipInfo(filename, date_time=(1980, 1, 1, 0, 0, 0))
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                bundle.writestr(entry, data)
        with ZipFile(archive) as bundle:
            if bundle.namelist() != list(contents) or any(bundle.read(k) != v for k, v in contents.items()):
                raise ValueError('Archive verification failed')
        archive.replace(OUTPUT)
    print(f'Verified {len(contents)} standalone skills in {OUTPUT.name}')


if __name__ == '__main__':
    main()
