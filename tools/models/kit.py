# Tools for building the game's models in Blender 4.5 (run it with --background --python).
# Everything is written in the game's own axes: x to the left side of the vehicle, y up, z to the front.
# A material is called "role|kind": the role is a colour the game chooses (paint, trim, hood...) or a fixed #colour, the kind is a surface in js/builder.js.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, noise
sin, cos, pi, hyp = math.sin, math.cos, math.pi, math.hypot
V = lambda p: Vector((p[0], -p[2], p[1]))

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name):
    m = bpy.data.materials.get(name)
    if not m: m = bpy.data.materials.new(name); m.use_nodes = True
    return m

parts = []; keep = [] # keep: what the lighter form leaves as it is
def obj(bm, mats, smooth=True, name='p'):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]): me.materials.append(mat(m))
    for f in me.polygons: f.use_smooth = smooth
    parts.append(o); return o

def mod(o, kind, **k):
    m = o.modifiers.new(kind, kind)
    for a, v in k.items(): setattr(m, a, v)
    return m

def bevel(o, w=.004, seg=2, angle=35):
    mod(o, 'BEVEL', width=w, segments=seg, limit_method='ANGLE', angle_limit=math.radians(angle), harden_normals=False, use_clamp_overlap=True); return o

def shell(o, t=.012, w=.003, seg=2, inner=None, rim=None, offset=-1):
    # a sheet of metal or cloth with a real, rounded edge
    m = mod(o, 'SOLIDIFY', thickness=t, offset=offset, use_even_offset=False)
    if inner: o.data.materials.append(mat(inner)); m.material_offset = len(o.data.materials) - 1
    if rim: o.data.materials.append(mat(rim)); m.material_offset_rim = len(o.data.materials) - 1
    if w: bevel(o, w, seg, 50)
    return o

def track(*k):
    # a smooth line through [where, value] points that never overshoots them (the same as in js/machines.js)
    n = len(k); d = [(k[i+1][1]-k[i][1])/(k[i+1][0]-k[i][0]) for i in range(n-1)]
    m = [d[0] if i == 0 else d[n-2] if i == n-1 else 0 if d[i-1]*d[i] <= 0 else 2*d[i-1]*d[i]/(d[i-1]+d[i]) for i in range(n)]
    def f(z):
        if z <= k[0][0]: return k[0][1]
        if z >= k[-1][0]: return k[-1][1]
        i = 0
        while z > k[i+1][0]: i += 1
        h = k[i+1][0]-k[i][0]; t = (z-k[i][0])/h; a = t*t; b = a*t
        return k[i][1]*(2*b-3*a+1)+m[i]*h*(b-2*a+t)+k[i+1][1]*(3*a-2*b)+m[i+1]*h*(b-a)
    return f
def step(a, b, x): t = max(0, min(1, (x-a)/(b-a))); return t*t*(3-2*t)

def through(pts, n):
    # n+1 points, evenly spread along a soft curve through pts (centripetal Catmull-Rom)
    P = [Vector(p) for p in pts]; P = [P[0]*2-P[1]] + P + [P[-1]*2-P[-2]]; out = []
    for i in range(1, len(P)-2):
        p0, p1, p2, p3 = P[i-1:i+3]; t = [0]
        for a, b in ((p0, p1), (p1, p2), (p2, p3)): t.append(t[-1]+max(1e-5, (b-a).length)**.5)
        for q in range(24):
            u = t[1]+(t[2]-t[1])*q/24; L = lambda a, b, x, y: a*((y-u)/(y-x))+b*((u-x)/(y-x))
            A1, A2, A3 = L(p0, p1, t[0], t[1]), L(p1, p2, t[1], t[2]), L(p2, p3, t[2], t[3]); out.append(L(L(A1, A2, t[0], t[2]), L(A2, A3, t[1], t[3]), t[1], t[2]))
    out.append(P[-2]); s = [0]
    for a, b in zip(out, out[1:]): s.append(s[-1]+(b-a).length)
    r = []; j = 0
    for i in range(n+1):
        w = s[-1]*i/n
        while j < len(s)-2 and s[j+1] < w: j += 1
        r.append(out[j].lerp(out[j+1], (w-s[j])/max(1e-9, s[j+1]-s[j])))
    return r

def sheet(rows, mats, pick=None, closed=False, grooves=(), out=None):
    # a surface through rows of points. pick(i, j, centre) -> number of the material. grooves: tests on the centre of a face; around those faces runs a real gap.
    bm = bmesh.new(); G = [[bm.verts.new(V(p)) for p in r] for r in rows]; n = len(rows[0])
    for i in range(len(rows)-1):
        for j in range(n if closed else n-1):
            q = [G[i][j], G[i][(j+1) % n], G[i+1][(j+1) % n], G[i+1][j]]; q = [v for k, v in enumerate(q) if v not in q[:k]]
            if len(q) < 3: continue
            try: f = bm.faces.new(q)
            except ValueError: continue
            if pick: f.material_index = pick(i, j, f.calc_center_median())
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.normal_update()
    if out:
        c = V(out); s = sum((f.calc_center_median()-c).dot(f.normal)*f.calc_area() for f in bm.faces)
        if s < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.normal_update()
    for test in grooves:
        F = [f for f in bm.faces if test(*(lambda c: (c.x, c.z, -c.y))(f.calc_center_median()))]
        if F: bmesh.ops.inset_region(bm, faces=F, thickness=.003, depth=-.006, use_even_offset=True); bmesh.ops.inset_region(bm, faces=F, thickness=.003, depth=.006, use_even_offset=True)
    return obj(bm, mats)

def turn(o, at=(0, 0, 0), rx=0, ry=0, rz=0):
    # turned in the game's axes, then put in place
    m = Matrix.Rotation(rz, 4, 'Y').inverted() if rz else Matrix(); m = Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ m; o.data.transform(Matrix.Translation(V(at)) @ m); return o

def box(c, size, m, r=.006, seg=2, rx=0, ry=0, rz=0, taper=None):
    # c is the middle
    bm = bmesh.new(); w, h, d = size
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, d, h, 1)))
    if taper:
        for v in bm.verts:
            if v.co.z > 0: v.co.x *= taper[0]; v.co.y *= taper[1]
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, min(size)*.49), segments=seg, profile=.5, affect='EDGES')
    return turn(obj(bm, m), c, rx, ry, rz)

def cushion(c, size, m, pleats=0, along='z', r=.05, rx=0, crown=.02, dip=.007, seam=None, n=(40, 14)):
    # padding under leather: round edges, a crown, and sewn channels
    w, h, d = size; bm = bmesh.new(); N, K = n; P = 9
    def pt(u, v, top):
        e = lambda t: 1-abs(t)**P; edge = max(0., e(u)*e(v))**.3; x, z = u*w/2, v*d/2
        y = h/2*edge*(1 if top else -.55); 
        if top:
            y += crown*(1-u*u)*(1-v*v)
            if pleats: a = u if along == 'z' else v; k = abs(cos(a*pi*pleats/2)); y -= dip*(1-k)**5*edge
        return (x, y, z)
    S = lambda i, N: sin((i/N*2-1)*pi/2)*.6+(i/N*2-1)*.4
    A = [[bm.verts.new(V(pt(S(i, N), S(j, K), True))) for j in range(K+1)] for i in range(N+1)]; B = [[A[i][j] if i in (0, N) or j in (0, K) else bm.verts.new(V(pt(S(i, N), S(j, K), False))) for j in range(K+1)] for i in range(N+1)]
    for i in range(N):
        for j in range(K): bm.faces.new([A[i][j], A[i][j+1], A[i+1][j+1], A[i+1][j]]); bm.faces.new([B[i][j], B[i+1][j], B[i+1][j+1], B[i][j+1]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = turn(obj(bm, m), c, rx)
    if seam: # piping round the edge
        L = [Vector((sx*w/2*.985, 0, sz*d/2*.985)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; q = []
        for i in range(48): a = i/48*2*pi; f = lambda t: math.copysign(abs(t)**(2/P), t); q.append((f(cos(a))*w/2, .0, f(sin(a))*d/2))
        turn(tube(q, .0055, seam, 6, closed=True), c, rx)
    return o

def tube(pts, r, m, seg=8, closed=False, soft=0, caps=True):
    # a bent pipe. soft: number of pieces of the curve through the points
    P = [Vector(p) for p in (through(pts, soft) if soft else pts)]; n = len(P); R = r if callable(r) else lambda t: r; bm = bmesh.new(); rings = []; up = None
    for i in range(n):
        a, b = (P[i-1], P[(i+1) % n]) if closed else (P[max(0, i-1)], P[min(n-1, i+1)]); t = (b-a).normalized()
        if up is None: up = Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))
        s = t.cross(up).normalized(); up = s.cross(t).normalized(); k = R(i/max(1, n-1))
        rings.append([bm.verts.new(V(P[i]+(s*cos(q/seg*2*pi)+up*sin(q/seg*2*pi))*k)) for q in range(seg)])
    for i in range(n if closed else n-1):
        A, B = rings[i], rings[(i+1) % n]; off = 0
        if closed and i == n-1: off = min(range(seg), key=lambda o: sum((A[q].co-B[(q+o) % seg].co).length for q in range(seg)))
        for q in range(seg): bm.faces.new([A[q], A[(q+1) % seg], B[(q+1+off) % seg], B[(q+off) % seg]])
    if not closed and caps:
        for ring, end in ((rings[0], P[0]), (rings[-1], P[-1])):
            d = (P[1]-P[0] if ring is rings[0] else P[-2]-P[-1]).normalized(); k = (ring[0].co-V(end)).length; cap = [bm.verts.new(V(end)+(v.co-V(end))*.6-V(d)*k*.35) for v in ring]
            for q in range(seg): bm.faces.new([ring[q], ring[(q+1) % seg], cap[(q+1) % seg], cap[q]])
            bm.faces.new(cap)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(bm, m)

def lathe(prof, m, seg=32, at=(0, 0, 0), rx=0, ry=0, rz=0, pick=None):
    # prof: [radius, height] pairs, turned round the y axis; both ends may be open
    bm = bmesh.new(); R = []
    for r, y in prof: R.append([bm.verts.new(V((0, y, 0)))]*seg if r < 1e-6 else [bm.verts.new(V((r*sin(i/seg*2*pi), y, r*cos(i/seg*2*pi)))) for i in range(seg)])
    for k in range(len(R)-1):
        for i in range(seg):
            q = [R[k][i], R[k][(i+1) % seg], R[k+1][(i+1) % seg], R[k+1][i]]; q = [v for j, v in enumerate(q) if v not in q[:j]]
            if len(q) > 2: f = bm.faces.new(q); f.material_index = pick(k) if pick else 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj(bm, m); return turn(o, at, rx, ry, rz)

def bolt(p, axis, r=.007, m='#8d9296|chrome'):
    # axis: 'x', '-x', 'y', 'z', '-z'
    k = dict(x=dict(rz=-pi/2), y={}, z=dict(rx=pi/2)); k['-x'] = dict(rz=pi/2); k['-z'] = dict(rx=-pi/2)
    return bevel(lathe([(0, -.002), (r, -.002), (r, r*.7), (0, r*.7)], m, 6, p, **k[axis]), .0012, 1)

def mirrored(make):
    for s in (1, -1): make(s)

def finish(name, crease=38, samples=48, reach=.55, levels=(1,), ground=True, light=()):
    # one mesh: everything joined, the shade in the corners baked into its colours, sharp edges kept sharp
    sc = bpy.context.scene; deps = bpy.context.evaluated_depsgraph_get(); objs = list(parts); parts.clear(); done = []
    for o in keep: o.vertex_groups.new(name='keep').add(range(len(o.data.vertices)), 1, 'REPLACE')
    held = bool(keep); keep.clear()
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(deps)); o.modifiers.clear(); o.data = me; done.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in done: o.select_set(True)
    bpy.context.view_layer.objects.active = done[0]; bpy.ops.object.join(); o = done[0]; o.name = name; me = o.data; o.select_set(True)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bm.to_mesh(me); bm.free()
    for f in me.polygons: f.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(crease)); w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.mode = 'FACE_AREA_WITH_ANGLE'; bpy.ops.object.modifier_apply(modifier='w')
    a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a
    g = None
    if ground: bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 0, 0)); g = bpy.context.object; o.select_set(True); g.select_set(False); bpy.context.view_layer.objects.active = o
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'; sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = reach; sc.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.bake(type='AO')
    if g: bpy.data.objects.remove(g)
    A = [0.]*(len(me.vertices)*4); a.data.foreach_get('color', A)
    pale = {v for f in me.polygons if me.materials[f.material_index].name.split('|')[0] in light for v in f.vertices} # wide light surfaces take less of it, or they look stained
    for i in range(0, len(A), 4): k = max(0, min(1, A[i])); k = .30+.70*k**.85; k = 1-(1-k)*.5 if i//4 in pale else k; A[i] = A[i+1] = A[i+2] = k; A[i+3] = 1
    a.data.foreach_set('color', A); out = []
    for i, ratio in enumerate(levels):
        q = o if i == len(levels)-1 else o.copy()
        if q != o: q.data = o.data.copy(); bpy.context.scene.collection.objects.link(q)
        o.name = 'whole'; q.name = f'{name}_{i}' if i else name
        if ratio < 1: bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active = q; d = q.modifiers.new('d', 'DECIMATE'); d.ratio = ratio; d.use_collapse_triangulate = True; d.vertex_group = 'keep' if held else ''; d.invert_vertex_group = held; bpy.ops.object.modifier_apply(modifier='d')
        if ratio < 1 and light: # new smoothing: what is left of the old one bends the light on flat panels
            bpy.ops.mesh.customdata_custom_splitnormals_clear(); q.data.set_sharp_from_angle(angle=math.radians(crease)); w = q.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.mode = 'FACE_AREA'; bpy.ops.object.modifier_apply(modifier='w')
        if ratio < 1 and light: # fewer points: the shade between them would look like creases
            c = q.data.color_attributes['Color'].data; wide = {v for f in q.data.polygons if q.data.materials[f.material_index].name.split('|')[0] in light for v in f.vertices}
            for v in wide: s = 1-(1-c[v].color[0])*.3; c[v].color = (s, s, s, 1)
        print('MODEL', q.name, 'triangles', len(q.data.polygons)); out.append(q)
    return out

def export(path, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_apply=False)
