"""The printing press: shapes are modelled in code, rendered three times (ink, light, edges) and printed like a linocut.

One unit is one block of trees. The camera matches the board: a block is 84 x 52 px at 1x.
"""
import math, os, random, tempfile
import bpy, bmesh
import numpy as np
from mathutils import Vector, noise
from PIL import Image

CELL = (84, 52)
PX = CELL[0] / math.sqrt(2)
ELEV = math.asin(CELL[1] / CELL[0])
SCALE = 3
INK = '#231b18'
PAPER = '#f4eedd'
_mats = {}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); _mats.clear()

def rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
def _linear(h): return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in rgb(h)) + (1,)

def _emission(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    e, o = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], o.inputs[0]); return m, t, e

def ink(color):
    """A flat colour. All shading is cut into it when it is printed."""
    if color not in _mats:
        m, _, e = _emission('ink'); e.inputs[0].default_value = _linear(color); _mats[color] = m
    return _mats[color]

# ---------------------------------------------------------------- shapes
def _obj(bm, mat, loc=(0, 0, 0), rot=(0, 0, 0), sharp=35):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2: e.smooth = e.calc_face_angle(0) < math.radians(sharp)
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; me.materials.append(ink(mat) if isinstance(mat, str) else mat); return o

def box(size, loc, mat, rot=(0, 0, 0), taper=1.0):
    """loc is the middle of the base."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = taper if v.co.z > 0 else 1; v.co = Vector((v.co.x * size[0] * k, v.co.y * size[1] * k, (v.co.z + .5) * size[2]))
    return _obj(bm, mat, loc, rot)

def lathe(profile, loc, mat, n=36, rot=(0, 0, 0), sharp=35):
    """Spins (radius, height) pairs round the vertical."""
    bm = bmesh.new(); rings = []
    for r, z in profile:
        rings.append([bm.verts.new((0, 0, z))] if r < 1e-5 else [bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in (math.tau * i / n for i in range(n))])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1: bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
            else: bm.faces.new((a[i], a[j], b[j], b[i]))
    for r in (rings[0], rings[-1]):
        if len(r) > 1: bm.faces.new(r)
    return _obj(bm, mat, loc, rot, sharp)

def cyl(r, h, loc, mat, r2=None, n=24, rot=(0, 0, 0)): return lathe([(r, 0), (r if r2 is None else r2, h)], loc, mat, n, rot)

def ball(r, loc, mat, scale=(1, 1, 1), n=28, rot=(0, 0, 0), rough=0, size=1.0, seed=0):
    """rough makes it lumpy: how far the surface moves, against the radius. size is how big the lumps are."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4 if rough else 3, radius=1)
    for v in bm.verts:
        k = r * (1 + (rough * noise.noise(v.co * (1.6 / size) + Vector((seed * 7.1, seed * 3.3, seed))) * 2 if rough else 0))
        v.co = Vector((v.co.x * scale[0] * k, v.co.y * scale[1] * k, v.co.z * scale[2] * k))
    return _obj(bm, mat, loc, rot, 80)

def tube(points, r, mat, smooth=True, tip=1.0):
    """tip is how thick the far end is, against the near one."""
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.use_fill_caps = True; cu.resolution_u = 8
    s = cu.splines.new('NURBS' if smooth else 'POLY'); s.points.add(len(points) - 1)
    if smooth: s.use_endpoint_u = True; s.order_u = min(3, len(points))
    for i, (p, q) in enumerate(zip(s.points, points)): p.co = (*q, 1); p.radius = 1 + (tip - 1) * i / (len(points) - 1)
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); cu.materials.append(ink(mat)); return o

def prism(pts, h, loc, mat, rot=(0, 0, 0), top=1.0):
    """Extrudes a flat outline upwards."""
    bm = bmesh.new(); a = [bm.verts.new((x, y, 0)) for x, y in pts]; b = [bm.verts.new((x * top, y * top, h)) for x, y in pts]; n = len(pts); bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    return _obj(bm, mat, loc, rot)

def words(text, size, loc, mat, rot=(0, 0, 0), font=None, depth=.01):
    cu = bpy.data.curves.new('w', 'FONT'); cu.body = text; cu.size = size; cu.extrude = depth; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    if font: cu.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new('w', cu); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; cu.materials.append(ink(mat)); return o

def group(objects, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    """Turns or moves several shapes as one."""
    e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e)
    for o in objects: o.parent = e
    e.location = loc; e.rotation_euler = rot; e.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale; return e

# ---------------------------------------------------------------- camera and light
def stage(w, h, ox, oy, elev=ELEV, azim=45, px=PX, ground=True, scale=SCALE, sun=(-1.0, .3, 1.9)):
    """Frames w x h px with the origin at (ox, oy) from the top left. sun is right, towards us, up."""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.use_denoising = False; c.max_bounces = 2; c.use_adaptive_sampling = False
    s.render.film_transparent = True; s.render.resolution_x = int(w * scale); s.render.resolution_y = int(h * scale); s.render.resolution_percentage = 100
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; big = max(w, h); cam.data.ortho_scale = big / px
    az = math.radians(azim); d = Vector((math.cos(-az) * math.cos(elev), math.sin(-az) * math.cos(elev), math.sin(elev))); cam.location = d * 60; cam.rotation_euler = (math.pi / 2 - elev, 0, math.pi / 2 - az); cam.data.clip_end = 300
    cam.data.shift_x = (w / 2 - ox) / big; cam.data.shift_y = (oy - h / 2) / big
    right = Vector((math.cos(math.pi / 2 - az), math.sin(math.pi / 2 - az), 0)); fwd = Vector((d.x, d.y, 0)).normalized()
    l = bpy.data.lights.new('l', 'SUN'); l.energy = 2.7; l.angle = .06; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o)
    o.location = (right * sun[0] + fwd * sun[1] + Vector((0, 0, sun[2]))) * 10; o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()
    w_ = bpy.data.worlds.new('w'); s.world = w_; w_.use_nodes = True; w_.node_tree.nodes['Background'].inputs[0].default_value = (.24, .24, .24, 1)
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=40); g = bpy.context.object; g.is_shadow_catcher = True; g.name = 'ground'

def _shot(spp, override, catcher):
    s = bpy.context.scene; s.cycles.samples = spp; bpy.context.view_layer.material_override = override
    g = bpy.data.objects.get('ground')
    if g: g.hide_render = not catcher
    path = os.path.join(tempfile.gettempdir(), f'press-{os.getpid()}.png'); s.render.filepath = path; bpy.ops.render.render(write_still=True)
    out = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255; os.unlink(path); return out

# ---------------------------------------------------------------- the print
def _blur(a, n=1):
    for _ in range(n):
        p = np.pad(a, 1, mode='edge'); a = (p[1:-1, 1:-1] * 4 + p[:-2, 1:-1] * 2 + p[2:, 1:-1] * 2 + p[1:-1, :-2] * 2 + p[1:-1, 2:] * 2 + p[:-2, :-2] + p[2:, 2:] + p[:-2, 2:] + p[2:, :-2]) / 16
    return a
def _wobble(h, w, size, seed):
    """Slow noise between -1 and 1, for a hand that is not quite steady."""
    r = np.random.default_rng(seed); g = r.uniform(-1, 1, (h // size + 3, w // size + 3)).astype(np.float32)
    return np.asarray(Image.fromarray(g).resize((w + size, h + size), Image.BICUBIC))[:h, :w]
def _grow(m, n):
    for _ in range(n):
        p = np.pad(m, 1); m = np.maximum.reduce([p[1:-1, 1:-1], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]])
    return m

def smooth(lo, hi, x): t = np.clip((x - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)

def printed(albedo, light, normal, line=1, angle=-32, pitch=7.5, seed=1, outline=2, shadow=.42, hatch=1.0, tint=INK, turn=(.62, .95), calm=()):
    """Four tones: paper cut away, plain ink, hatched, black. Only the last three carry the colour. calm lists colours that are never hatched, such as skin where a face is only a few pixels wide."""
    h, w = light.shape; a = albedo[..., 3]; col = albedo[..., :3] / np.maximum(a[..., None], 1e-3); col = np.clip(col, 0, 1)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); t = math.radians(angle)
    across = xx * math.sin(t) + yy * math.cos(t) + _wobble(h, w, 46, seed) * 5 + _wobble(h, w, 13, seed + 1) * 1.1
    wave = np.sin(across * math.tau / pitch)
    dark, paper = np.array(rgb(tint), np.float32), np.array(rgb(PAPER), np.float32)
    # Highlights are gouged out as strokes, shadows are cut to lines.
    lift = smooth(.10, .34, (light - .80) + wave * .10 * hatch); cut = smooth(-.05, .08, (.47 - light) + wave * .19 * hatch)
    if calm:
        still = np.minimum.reduce([np.abs(col - np.array(rgb(c), np.float32)).max(-1) for c in calm]) < .02; still = still & (a > .5)
        lift = np.where(still, 0, lift); cut = np.where(still, .30 * smooth(.50, .30, light), cut)
    out = col * (1 - .42 * lift[..., None]) + paper * .42 * lift[..., None]
    shade = col * .42 + dark * .58
    out = out * (1 - cut[..., None]) + shade * cut[..., None]
    deep = smooth(-.02, .05, (.17 - light) + wave * .05); out = out * (1 - deep[..., None]) + dark * deep[..., None]
    if calm: out = np.where(still[..., None], col * (1 - cut[..., None]) + shade * cut[..., None], out)
    # Lines where the surface turns, the colour changes, or the shape ends.
    def edge(im):
        gx = np.abs(np.roll(im, -1, 1) - np.roll(im, 1, 1)); gy = np.abs(np.roll(im, -1, 0) - np.roll(im, 1, 0)); return (gx + gy).max(-1)
    lines = np.maximum(smooth(*turn, edge(normal[..., :3] * normal[..., 3:])), smooth(.16, .32, edge(albedo[..., :3])))
    solid = (a > .5).astype(np.float32); rim = _grow(solid, outline) - solid * (1 - (_grow(1 - solid, 1)))
    lines = _blur(_grow(lines, line - 1), 1) if line > 1 else lines
    lines *= smooth(-.85, -.3, _wobble(h, w, 19, seed + 5))
    out = out * (1 - lines[..., None]) + dark * lines[..., None]
    # The ink never takes everywhere.
    grain = np.random.default_rng(seed).uniform(0, 1, (h, w)).astype(np.float32); specks = (_blur(grain, 2) > .635).astype(np.float32) * .5
    if calm: specks = np.where(still, 0, specks)
    out = out * (1 - specks[..., None] * .5) + paper * specks[..., None] * .5
    alpha = np.maximum(a, 0); rim = _blur(np.clip(rim, 0, 1), 1); out = out * (1 - rim[..., None]) + dark * rim[..., None]; alpha = np.maximum(alpha, rim)
    return np.dstack([np.clip(out, 0, 1), alpha])

def pull(path, w, h, spp=24, denoise=2, **k):
    """Renders the scene three times and prints it. Shadows on the ground become hatching."""
    shadow = k.pop('shadow', .5); seed = k.get('seed', 1)
    normal, t, e = _emission('normal'); n = t.nodes.new('ShaderNodeNewGeometry'); v = t.nodes.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'; v.inputs[1].default_value = v.inputs[2].default_value = (.5, .5, .5)
    t.links.new(n.outputs['Normal'], v.inputs[0]); t.links.new(v.outputs[0], e.inputs[0])
    white = bpy.data.materials.new('white'); white.use_nodes = True; white.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.8, .8, .8, 1); white.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1
    ink_, edges, lit = _shot(8, None, False), _shot(8, normal, False), _shot(spp, white, True)
    light = _blur(lit[..., :3].mean(-1) / np.maximum(lit[..., 3], .02), denoise); light = np.clip(light, 0, 1)
    out = printed(ink_, light, edges, **k)
    if shadow:
        H, W = light.shape; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); s = _blur(lit[..., 3] * (ink_[..., 3] < .02), 3)
        wave = np.sin((xx * .5 + yy * .87 + _wobble(H, W, 40, seed) * 4) * math.tau / 7.5); s = smooth(.34, .52, s + wave * .17) * shadow
        a = out[..., 3]; dark = np.array(rgb(INK), np.float32); total = a + s * (1 - a)
        rgb_ = (out[..., :3] * a[..., None] + dark * (s * (1 - a))[..., None]) / np.maximum(total[..., None], 1e-3); out = np.dstack([rgb_, total])
    Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), 'RGBA').save(path)
