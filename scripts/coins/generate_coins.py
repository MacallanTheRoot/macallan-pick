"""Build original coin meshes, editable Blender scenes and GLB delivery files."""

import argparse
import math
import re
import sys
from pathlib import Path
from xml.etree import ElementTree

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
TAU = math.tau
N = 144
DESIGNS = {
    # Each finish records gunmetal, face, metallic shoulder, inlay and raised relief.
    'cs2': ('Tactical Challenge Coin', ['23292d', '5d6a70', '909da1', '8f704c', 'c5b594'],
            ['313e48', '574133'], ['patrol', 'ember'], 48),
    'valorant': ('Radianite Token', ['1b232c', '354757', '8b9aa7', 'b3464d', 'e58d87'],
                 ['24394a', '543039'], ['vector', 'beacon'], 8),
    'league': ('Runeterra Medallion', ['372924', '72583d', 'bb9761', '3f696d', 'e2bf82'],
               ['235265', '652d36'], ['bulwark', 'blade'], 24),
    'classic': ('Macallan Classic', ['191e20', '424748', '81765c', '98774b', 'e4c28a'],
                ['20282a', '584332'], ['macallan', 'reverse'], 16),
}
BRAND = {
    'reverse': 'M24 4 L43 18 L24 32 L5 18 Z M24 11 L14 18 L24 25 L34 18 Z M7 24 L24 37 L41 24 L41 30 L24 43 L7 30 Z',
}


def linear(hex_color):
    values = [int(hex_color[index:index + 2], 16) / 255 for index in (0, 2, 4)]
    return [v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in values]


def mat(name, hex_color, metal, rough):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    color = (*linear(hex_color), 1)
    material.diffuse_color = color
    bsdf = material.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    return material


def machining(material, key):
    """Bake the analytic machining grooves into a small tangent-space normal image."""
    size = 256
    img = bpy.data.images.new(f'{key} · machining normal', size, size, alpha=False)
    img.colorspace_settings.name = 'Non-Color'
    pixels = []
    for y in range(size):
        for x in range(size):
            dx, dy = (x + .5) / size - .5, (y + .5) / size - .5
            radius = math.hypot(dx, dy)
            if key in ('cs2', 'classic'):
                nx = .025 * math.sin(dx * 170 + dy * 29)
                ny = .24 * math.cos(dy * 746 + .35 * math.sin(dx * 48))
            elif key == 'valorant':
                nx = .042 * math.sin((dx + dy) * 464)
                ny = .13 * math.cos((dy - dx) * 426)
            else:
                mottling = math.sin(dx * 91 + math.sin(dy * 44)) * math.sin(dy * 76 - dx * 19)
                slope = .11 * math.cos(radius * 333) + .14 * mottling
                nx = slope * dx / max(radius, .04)
                ny = slope * dy / max(radius, .04)
            scale = math.sqrt(1 + nx * nx + ny * ny)
            pixels.extend((.5 + nx / scale * .5, .5 + ny / scale * .5, .5 + .5 / scale, 1))
    img.pixels.foreach_set(pixels)
    img.pack()
    tree = material.node_tree
    texture = tree.nodes.new('ShaderNodeTexImage')
    texture.image = img
    normal = tree.nodes.new('ShaderNodeNormalMap')
    normal.inputs['Strength'].default_value = .28 if key == 'valorant' else .41
    tree.links.new(texture.outputs['Color'], normal.inputs['Color'])
    tree.links.new(normal.outputs['Normal'], tree.nodes.get('Principled BSDF').inputs['Normal'])
    return img


# Canonical authoring axes are also glTF world axes. Blender is Z-up.
def blender_coord(vertex):
    x, y, z = vertex
    return x, -z, y


def mesh_object(name, vertices, faces, materials, slots, smooth=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([blender_coord(v) for v in vertices], [], faces)
    if mesh.validate():
        raise ValueError(f'invalid mesh {name}')
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for material in materials:
        mesh.materials.append(material)
    uv = mesh.uv_layers.new(name='Coin UV').data
    for poly in mesh.polygons:
        poly.material_index = slots[poly.index]
        poly.use_smooth = smooth is not None and smooth[poly.index]
        for loop in poly.loop_indices:
            x, y, z = vertices[mesh.loops[loop].vertex_index]
            uv[loop].uv = ((x if z >= 0 else -x) * .5 + .5, y * .5 + .5)
    return obj


def profile(name, sections, materials, style=''):
    vertices, loops, faces, slots, smooth = [], [], [], [], []
    for radius, z, _ in sections:
        if radius == 0:
            loops.append([len(vertices)])
            vertices.append((0, 0, z))
            continue
        loops.append(list(range(len(vertices), len(vertices) + N)))
        for index in range(N):
            a = index * TAU / N
            flare = 0
            if radius >= .93:
                if style == 'cs2' and abs(z) <= .085:
                    flare = .012 if index % 2 == 0 else -.004
                elif style == 'valorant':
                    # Mill eight facets and narrow indexing pockets into the outer shoulder.
                    segment = (a + math.pi / 8) % (math.pi / 4) - math.pi / 8
                    profile_cut = 1 - math.cos(math.pi / 8) / math.cos(segment)
                    flare = -.80 * profile_cut - .009 * max(0, math.cos(a * 16)) ** 12
                elif style == 'league':
                    flare = .012 * math.cos(a * 8) - .009 * math.sin(a * 8) ** 2
                elif style == 'classic' and abs(z) <= .069:
                    flare = -.008 * max(0, math.cos(a * 8)) ** 16
            vertices.append(((radius + flare) * math.cos(a), (radius + flare) * math.sin(a), z))
    for segment, (a, b) in enumerate(zip(loops, loops[1:])):
        for i in range(N):
            j = (i + 1) % N
            if len(a) == 1:
                face = (a[0], b[j], b[i])
            elif len(b) == 1:
                face = (a[i], a[j], b[0])
            else:
                face = (a[i], a[j], b[j], b[i])
            faces.append(face)
            slots.append(sections[segment][2])
            smooth.append(abs(sections[segment][1]) < .109 and abs(sections[segment + 1][1]) < .109)
    return mesh_object(name, vertices, faces, materials, slots, smooth)


def disk_side(x, y, z, side):
    return side * x, y, side * z


def trim(name, outlines, side, z, rise, material):
    vertices, faces = [], []
    for outline in outlines:
        offset, count = len(vertices), len(outline)
        for level in (z, z + rise):
            vertices.extend(disk_side(x, y, level, side) for x, y in outline)
        faces.extend((tuple(offset + i for i in reversed(range(count))),
                      tuple(offset + count + i for i in range(count))))
        for i in range(count):
            j = (i + 1) % count
            faces.append((offset + i, offset + j, offset + count + j, offset + count + i))
    obj = mesh_object(name, vertices, faces, [material], [0] * len(faces))
    if any(len(face) > 4 for face in faces):
        triangulate = obj.modifiers.new('Export ornament triangles', 'TRIANGULATE')
        triangulate.min_vertices = 5
    return obj


def radial(a, r, tangent):
    return r * math.cos(a) - tangent * math.sin(a), r * math.sin(a) + tangent * math.cos(a)


def marks():
    source = (ROOT / 'src/features/cs2/emblems.ts').read_text()
    brand_path = next(ElementTree.parse(ROOT / 'public/mark.svg').getroot().iter('{http://www.w3.org/2000/svg}path')).attrib['d']
    return {**dict(re.findall(r"(\w+):\s*'([^']+)'", source)), **BRAND, 'macallan': brand_path}


def outlines(path, center):
    tokens = iter(re.findall(r'[a-zA-Z]|-?\d+(?:\.\d+)?', path))
    rings, cmd, x, y = [], 'M', 0, 0
    start = (0, 0)
    for token in tokens:
        if token.isalpha():
            cmd = token
            if cmd.upper() == 'Z':
                x, y = start
            continue
        value = float(token)
        operation = cmd.upper()
        dx, dy = (x, y) if cmd.islower() else (0, 0)
        if operation in ('M', 'L'):
            x, y = value + dx, float(next(tokens)) + dy
        elif operation == 'H':
            x = value + dx
        elif operation == 'V':
            y = value + dy
        if operation == 'M':
            start = (x, y)
            rings.append([])
            cmd = 'l' if cmd.islower() else 'L'
        rings[-1].append(((x - center[0]) * .0145, (center[1] - y) * .0145 + .035))
    return rings


def relief(name, path, side, material):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '2D'
    curve.resolution_u = 1
    curve.fill_mode = 'BOTH'
    curve.extrude = .015
    curve.bevel_depth = .005
    curve.bevel_resolution = 1
    loops = outlines(path, (20, 16) if name.endswith('Macallan') else (24, 24))
    for index, points in enumerate(loops):
        area = sum(x * points[(i+1) % len(points)][1] - y * points[(i+1) % len(points)][0]
                   for i, (x, y) in enumerate(points))
        if (area > 0) != (index == 0 or name.endswith('Macallan') or name.endswith('Reverse') and index == 2):
            points.reverse()
        spline = curve.splines.new('POLY')
        spline.points.add(len(points) - 1)
        for point, (x, y) in zip(spline.points, points):
            point.co = x, y, 0, 1
        spline.use_cyclic_u = True
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph))
    bpy.data.objects.remove(obj, do_unlink=True)
    for vertex in mesh.vertices:
        x, y, z = vertex.co
        vertex.co = blender_coord(disk_side(x, y, .138 + z, side))
    mesh.update()
    uv = mesh.uv_layers.new(name='Relief UV').data
    for loop in mesh.loops:
        x, _, y = mesh.vertices[loop.vertex_index].co
        uv[loop.index].uv = (.5 + x * side, .5 + y)
    relief_obj = bpy.data.objects.new(name, mesh)
    relief_obj.data.materials.append(material)
    bpy.context.collection.objects.link(relief_obj)
    return relief_obj


def camera_at(camera, point, target):
    camera.location = blender_coord(point)
    direction = Vector(blender_coord(target)) - camera.location
    camera.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def studio(scene):
    camera_data = bpy.data.cameras.new('Studio camera')
    camera_data.type = 'ORTHO'
    camera = bpy.data.objects.new('Studio camera', camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera_at(camera, (2.85, 1.5, 5.8), (0, 0, 0))
    camera_data.ortho_scale = 2.65
    for name, power, size, color, position in [
        ('Key softbox', 590, 4.4, (1, .91, .81), (-3, 3.5, 4)),
        ('Cool fill', 240, 3.6, (.74, .85, 1), (3, 1, 3)),
        ('Edge strip', 720, 3.1, (.76, .90, 1), (1, 3, -3)),
        ('Back softbox', 380, 4.0, (1, .89, .73), (-3, .7, -4)),
    ]:
        data = bpy.data.lights.new(name, 'AREA')
        data.energy, data.shape, data.size, data.color = power, 'DISK', size, color
        light = bpy.data.objects.new(name, data)
        scene.collection.objects.link(light)
        camera_at(light, position, (0, 0, 0))
    scene.world = bpy.data.worlds.new('Studio charcoal')
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get('Background')
    background.inputs['Color'].default_value = (.058, .072, .094, 1)
    background.inputs['Strength'].default_value = .42
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'


def model(key, export_glb=True):
    title, palette, faces, emblems, count = DESIGNS[key]
    # This runs in the dedicated modeling process. No existing Blender file is used.
    scene = bpy.context.scene
    for obj in list(scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.orphans_purge(do_recursive=True)
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = '//coin-preview.png'
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = .02
    shell = mat('Dark alloy', palette[0], .91, .38)
    face = mat('Machined face metal', palette[1], .86, .44 if key == 'league' else .34)
    metal = mat('Beveled shoulder', palette[2], .93, .25)
    accent = mat('Inlay', palette[3], .31 if key in ('league', 'valorant') else .76, .32)
    insignia = mat('Struck relief', palette[4], .77, .34)
    reverse_relief = mat('Reverse relief', 'aebac3' if key in ('cs2', 'valorant') else 'e3c2aa', .73, .29)
    machining(face, key)
    materials = [shell, face, metal, accent, insignia]
    body = profile('Coin body · closed beveled rim', [
        (0, -.113, 1), (.72, -.113, 0), (.75, -.120, 0), (.79, -.120, 3),
        (.812, -.128, 2), (.837, -.123, 0), (.92, -.123, 2), (.956, -.116, 2),
        (.989, -.085, 0), (1, -.065, 0), (1, .065, 0), (.989, .085, 2),
        (.956, .116, 2), (.92, .123, 0), (.837, .123, 2), (.812, .128, 3),
        (.79, .120, 0), (.75, .120, 0), (.72, .113, 1), (0, .113, 1),
    ], materials, key)
    body['design'] = title
    body['headsAxis'], body['tailsAxis'] = '+Z', '-Z'
    body['radius'], body['displayHalfDepth'] = 1.015, .166
    for i, side in enumerate((1, -1)):
        label = 'Heads' if i == 0 else 'Tails'
        disk_mat = mat(label + ' inset', faces[i], .25 if key in ('valorant', 'league') else .67, .33)
        rings = [(0, .119, 0), (.405, .119, 2), (.431, .126, 3),
                 (.454, .121, 0), (.471, .113, 0), (0, .113, 0)]
        if side < 0:
            rings = [(rad, -z, rings[len(rings) - 2 - j][2] if j < len(rings) - 1 else 0)
                     for j, (rad, z, _) in enumerate(reversed(rings))]
        else:
            rings = [(rad, z, rings[len(rings) - 2 - j][2] if j < len(rings) - 1 else 0)
                     for j, (rad, z, _) in enumerate(reversed(rings))]
        # Profile walks from the underside center to the outward-facing center.
        if side < 0:
            rings.reverse()
            rings = [(r, z, [0, 2, 3, 0, 0, 0][j]) for j, (r, z, _) in enumerate(rings)]
        profile(label + ' badge well', rings, [disk_mat, face, metal, accent, insignia])
        marker, pattern = [], []
        for index in range(count):
            a = TAU * index / count
            major = index % max(1, count // (12 if key != 'classic' else 8)) == 0
            if key == 'valorant':
                # Narrow chevrons on Heads, clipped opposing bars on Tails.
                wide = .052
                inner, outer = (.53, .73) if i == 0 else (.608, .72)
                shape = [radial(a, inner, -wide), radial(a, outer - .026, -wide * 1.22),
                         radial(a, outer, 0), radial(a, outer - .026, wide * 1.22), radial(a, inner, wide)]
            elif key == 'league':
                if index % 3 == 0:
                    shape = [radial(a, .49, 0), radial(a, .62, -.063), radial(a, .735, 0),
                             radial(a, .62, .063)]
                else:
                    shape = [radial(a, .563, -.028), radial(a, .665, -.065),
                             radial(a, .724, -.045), radial(a, .713, -.004),
                             radial(a, .65, -.031), radial(a, .603, .006)]
            elif key == 'classic':
                if (i == 0 and index % 4) or (i == 1 and index % 2):
                    continue
                width = .04 if i == 0 else .024
                shape = [radial(a, .56, -width), radial(a, .73, -width),
                         radial(a, .73, width), radial(a, .56, width)]
            else:
                wide = .014 if major else .006
                inner = .537 if major and i == 0 else .650
                shape = [radial(a, inner, -wide), radial(a, .719, -wide),
                         radial(a, .719, wide), radial(a, inner, wide)]
            (marker if major else pattern).append(shape)
        trim(label + ' index marks', marker, side, .115, .009, accent if key != 'league' else metal)
        if pattern:
            trim(label + ' fine engraving', pattern, side, .114, .003, metal if key == 'cs2' else accent)
        relief(label + ' relief' + (' Macallan' if key == 'classic' and i == 0 else ' Reverse' if key == 'classic' else ''),
               marks()[emblems[i]], side, insignia if i == 0 else reverse_relief)
        # One and two strokes identify the respective faces without alphabet glyphs.
        trim(label + ' face index', [
            [(x-.014, -.359), (x+.014, -.359), (x+.014, -.290), (x-.014, -.290)]
            for x in ([0] if i == 0 else [-.035, .035])
        ], side, .121, .008, insignia)
    objects = [obj for obj in scene.objects if obj.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = body
    output = ROOT / 'public/coins' / f'{key}.glb'
    output.parent.mkdir(parents=True, exist_ok=True)
    if export_glb:
        bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', use_selection=True,
                                  export_animations=False, export_extras=True, export_yup=True, export_tangents=True, export_apply=True)
    studio(scene)
    paths = ROOT / 'design/coins'
    paths.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type == 'FILE_BROWSER' and space.params:
                    # Clear the default file browser's local home path before saving.
                    space.params.directory = b'/' * 128
                    space.params.directory = b'//'
    bpy.ops.wm.save_as_mainfile(filepath=str(paths / f'{key}.blend'), compress=True)
    return objects


def render_previews(key, directory):
    scene = bpy.context.scene
    views = {
        'front': ((.001, .01, 5), (0, 0, 0), 2.54),
        'back': ((-.001, .01, -5), (0, 0, 0), 2.54),
        'edge': ((4, .19, .17), (0, 0, 0), 2.5),
        'three-quarter': ((2.85, 1.55, 5.8), (0, 0, 0), 2.54),
        'material': ((2, 1.1, 5.7), (.24, .40, .09), 1.05),
    }
    directory.mkdir(parents=True, exist_ok=True)
    for name, (position, target, zoom) in views.items():
        camera_at(scene.camera, position, target)
        scene.camera.data.ortho_scale = zoom
        scene.render.filepath = str(directory / f'{key}-{name}.png')
        bpy.ops.render.render(write_still=True)


def main():
    args = argparse.ArgumentParser()
    args.add_argument('design', choices=[*DESIGNS, 'all'], nargs='?', default='all')
    args.add_argument('--renders', type=Path)
    args.add_argument('--previews-only', action='store_true', help='Render existing editable scenes without changing models')
    args.add_argument('--source-only', action='store_true', help='Refresh editable Blender files without changing the reviewed GLBs')
    options = args.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    for key in (DESIGNS if options.design == 'all' else [options.design]):
        if options.previews_only:
            bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'design/coins' / f'{key}.blend'))
        else:
            model(key, export_glb=not options.source_only)
        if options.renders:
            render_previews(key, options.renders.resolve())


if __name__ == '__main__':
    main()
