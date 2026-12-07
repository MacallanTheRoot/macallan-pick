"""Validate hand-off invariants without requiring the Blender installation."""

import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
for name in ('cs2', 'valorant', 'league', 'classic'):
    src = ROOT / 'public/coins' / f'{name}.glb'
    data = src.read_bytes()
    magic, version, length, json_size, kind = struct.unpack_from('<4sIII4s', data)
    assert (magic, version, length, kind) == (b'glTF', 2, len(data), b'JSON'), src
    doc = json.loads(data[20:20 + json_size])
    binary = 28 + json_size
    assert struct.unpack_from('<4s', data, binary - 4)[0] == b'BIN\0'
    assert len(data) < 1_000_000 and all('uri' not in image for image in doc['images'])
    nodes = {node['name']: node for node in doc['nodes']}
    main = next(node for label, node in nodes.items() if label.startswith('Coin body'))
    assert (main['extras']['headsAxis'], main['extras']['tailsAxis']) == ('+Z', '-Z')
    for label, side in [('Heads', 1), ('Tails', -1)]:
        node = next(node for key, node in nodes.items() if key.startswith(label + ' relief'))
        for primitive in doc['meshes'][node['mesh']]['primitives']:
            position = doc['accessors'][primitive['attributes']['POSITION']]
            assert min(side * position['min'][2], side * position['max'][2]) > .115, label
    prims = [primitive for mesh in doc['meshes'] for primitive in mesh['primitives']]
    assert all({'POSITION', 'NORMAL', 'TEXCOORD_0'} <= primitive['attributes'].keys() for primitive in prims)
    for primitive in prims:
        material = doc['materials'][primitive['material']]
        if 'normalTexture' in material:
            tangent = doc['accessors'][primitive['attributes']['TANGENT']]
            position = doc['accessors'][primitive['attributes']['POSITION']]
            assert tangent['type'] == 'VEC4' and tangent['count'] == position['count'], src
    vertices = sum(doc['accessors'][p['attributes']['POSITION']]['count'] for p in prims)
    triangles = sum(doc['accessors'][p['indices']]['count'] // 3 for p in prims)
    pixels = []
    for image in doc['images']:
        view = doc['bufferViews'][image['bufferView']]
        start = binary + view.get('byteOffset', 0)
        assert data[start:start + 8] == b'\x89PNG\r\n\x1a\n'
        pixels.append((struct.unpack_from('>II', data, start + 16), view['byteLength']))
    print(f'{name:9} {len(data):,} bytes | {triangles:,} triangles | {vertices:,} exported vertices | {pixels}')
