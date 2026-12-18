"""Reconstruct the review PDFs and eight-painting ZIP from this checkout."""

import argparse
import base64
import hashlib
from pathlib import Path
import re
import zipfile
import zlib

from PIL import Image

HERE = Path(__file__).resolve().parent
ART = HERE.parent
SHA256 = {
    'Yew-Concepts.zip': '3975b350ba34e3cb303393216afa8b302e85064f671a2bea409c0ec96c4049a8',
    'Yew-Concepts.pdf': '79f73e011b01b6111dcc1a5ebad40f0ef488f868b16f2d113cf91f630f0e2efc',
    'Yew-Art-Direction.pdf': '286c95f9ddb691f7a83bf1f1bac36477bd942070bdcf6c20f2c411588c6e2673',
}
# Preserve the archive's entry timestamps even after a fresh checkout.
TIMES = [(23, 30, 2)] * 3 + [(22, 46, 54), (22, 49, 38), (22, 50, 26),
                              (22, 51, 12), (22, 52, 0)]
NAME = rb'([0-9a-z-]+/[A-Za-z0-9-]+[.]png)'
IMAGE = re.compile(rb'/Length [0-9]+( /Subtype /Image [^>]*>>\nstream\n)@PNG\(' + NAME + rb'\)@')


def embed(match):
    """Restore the ReportLab image stream without resizing the painting."""
    with Image.open(ART / match[2].decode('ascii')) as image:
        raw = image.convert('RGB').tobytes()
    stream = base64.a85encode(zlib.compress(raw)) + b'~>'
    return b'/Length %d' % len(stream) + match[1] + stream


def pdf(template):
    # Different zlib versions can change compressed sizes. Recalculate the
    # offsets in the classic PDF cross-reference table for this build.
    body, trailer = template.split(b'\nxref\n', 1)
    body = IMAGE.sub(embed, body) + b'\n'
    if b'@PNG(' in body:
        raise ValueError('Unresolved painting in PDF template')
    offsets = {int(m[1]): m.start() for m in re.finditer(rb'(?m)^([0-9]+) 0 obj\n', body)}
    entries = trailer.split(b'trailer\n', 1)[1].split(b'startxref\n', 1)[0]
    count = int(trailer.splitlines()[0].split()[1])
    table = [b'xref\n0 %d\n0000000000 65535 f \n' % count]
    table.extend(b'%010d 00000 n \n' % offsets[i] for i in range(1, count))
    return body + b''.join(table) + b'trailer\n' + entries + b'startxref\n%d\n' % len(body) + b'%%EOF\n'


def archive(path, template):
    names = [m[2].decode('ascii') for m in IMAGE.finditer(template)]
    if len(names) != len(TIMES):
        raise ValueError('Expected eight original concepts')
    with zipfile.ZipFile(path, 'x') as pack:
        for name, clock in zip(names, TIMES):
            source = ART / name
            entry = zipfile.ZipInfo(source.name, (2026, 12, 18, *clock))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            pack.writestr(entry, source.read_bytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path, help='Destination for the three exports')
    destination = parser.parse_args().folder
    destination.mkdir(parents=True, exist_ok=True)
    for name in SHA256:
        if (destination / name).exists():
            parser.error(f'{name} already exists. Choose a new destination.')
    for name, expected in SHA256.items():
        path = destination / name
        if name.endswith('.zip'):
            archive(path, (HERE / 'Yew-Concepts.pdf.in').read_bytes())
        else:
            data = pdf((HERE / (name + '.in')).read_bytes())
            with path.open('xb') as out:
                out.write(data)
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        status = 'original bytes' if digest == expected else 'differs from reference'
        print(f'{path}  {status}  {digest}')


if __name__ == '__main__':
    main()
