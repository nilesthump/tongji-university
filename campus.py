"""Geometry for an architectural study model. Local X/Z plane, Y up, metres."""

import json
import random
import struct
from collections import defaultdict
from functools import lru_cache
from math import atan2, cos, degrees, hypot, pi, radians, sin, sqrt

import mapbox_earcut as earcut
import numpy as np
from shapely import (
    LineString,
    Point,
    Polygon,
    contains_xy,
    make_valid,
    orient_polygons,
    prepare,
    union_all,
)

WALL = dict(
    academic="#e7d8c2",
    dorm="#e7c8aa",
    brick="#bd7760",
    glass="#91b1bc",
    white="#f9f6eb",
    stone="#c9c2b5",
    hall="#ece3ce",
    lab="#d5dcd9",
    industrial="#c9d6da",
    historic="#eed2aa",
    dark="#637886",
    wood="#b88860",
)
ROOF = dict(red="#b96145", gray="#697786", blue="#587793", green="#92af71")
LAND = dict(
    grass="#b3cf92",
    park="#a5c884",
    forest="#91b677",
    sand="#e6d0a0",
    plaza="#e8ddc8",
    paving="#ddd9cd",
    parking="#bbbab2",
    water="#60b7c4",
    garden="#9fc679",
    wood="#bd9470",
    road="#9b9f9f",
    path="#f1e4cb",
    avenue="#939a9b",
    bridge="#d5c6b3",
    track="#c8755e",
    rail="#68747d",
)
LEAVES = [
    "#67985c",
    "#78a664",
    "#408969",
    "#50835b",
    "#92b958",
    "#abc45e",
    "#56956b",
    "#509361",
    "#7bab5e",
    "#608c55",
    "#95b74c",
    "#d6ad53",
]


@lru_cache(None)
def rgb(value):
    if not isinstance(value, str):
        return value
    raw = bytes.fromhex(value.lstrip("#"))
    return tuple(
        max(1, round(((a / 255 + 0.055) / 1.055) ** 2.4 * 255)) for a in raw[:3]
    ) + (255,)


def shade(c, factor):
    return tuple(min(255, round(x * factor)) for x in rgb(c)[:3]) + (255,)


def rect_points(x, z, w, d, a=0):
    ca, sa = cos(radians(a)), sin(radians(a))
    return [
        (x + u * ca - v * sa, z + v * ca + u * sa)
        for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))
    ]


def polygons(g):
    if not g.is_valid:
        g = make_valid(g)
    if g.is_empty:
        return
    if g.geom_type == "Polygon":
        if g.area > 0.0001:
            yield orient_polygons(g)
    elif g.geom_type in ("MultiPolygon", "GeometryCollection"):
        for p in g.geoms:
            yield from polygons(p)


class Mesh:
    def __init__(self):
        self.xyz, self.col, self.idx = [], [], []

    def face(self, points, c, indices=None):
        start = len(self.xyz)
        self.xyz.extend(points)
        self.col.extend([rgb(c)] * len(points))
        if indices is None:
            for k in range(1, len(points) - 1):
                self.idx.append((start, start + k, start + k + 1))
        else:
            self.idx.extend((start + i, start + j, start + k) for i, j, k in indices)

    def surface(self, g, y, c, flip=False):
        for p in polygons(g):
            rings = [list(r.coords)[:-1] for r in [p.exterior, *p.interiors]]
            coords = [pt for ring in rings for pt in ring]
            if len(coords) == 4 and p.equals(p.convex_hull):
                self.face([(x, y, z) for x, z in (coords if flip else coords[::-1])], c)
                continue
            ends = np.cumsum(list(map(len, rings)), dtype=np.uint32)
            tri = earcut.triangulate_float64(np.array(coords), ends).reshape(-1, 3)
            if len(tri):
                self.face(
                    [(x, y, z) for x, z in coords],
                    c,
                    (tri if flip else tri[:, ::-1]).tolist(),
                )

    def solid(self, g, base, top, c, cap=None, bottom=False):
        for p in polygons(g):
            self.surface(p, top, cap or c)
            if bottom:
                self.surface(p, base, c, True)
            for r in [p.exterior, *p.interiors]:
                for (x, z), (u, v) in zip(r.coords, r.coords[1:]):
                    self.face([(x, base, z), (x, top, z), (u, top, v), (u, base, v)], c)

    def prism(self, pts, base, top, c, cap=None):
        lower = [(x, base, z) for x, z in pts]
        upper = [(x, top, z) for x, z in pts]
        self.face(upper[::-1], cap or c)
        self.face(lower, c)
        for i in range(len(pts)):
            self.face([lower[i - 1], upper[i - 1], upper[i], lower[i]], c)

    def arrays(self):
        points = np.array(self.xyz, dtype="<f4")
        tris = np.array(self.idx, dtype="<u4")
        a, b, c = points[tris].transpose(1, 0, 2)
        norm = np.cross(b - a, c - a)
        size = np.linalg.norm(norm, axis=1)
        good = size > 1e-6
        tris = tris[good]
        # Area-weight planar normals so that a thin ear near a junction
        # cannot reverse a whole road strip after conversion to float32.
        norm = norm[good]
        normals = np.zeros_like(points)
        for j in range(3):
            np.add.at(normals, tris[:, j], norm)
        lengths = np.linalg.norm(normals, axis=1)
        used = lengths > 0
        normals[used] /= lengths[used, None]
        tris = tris[used[tris].all(axis=1)]
        ids = np.cumsum(used) - 1
        return (
            points[used],
            normals[used],
            np.array(self.col, dtype="u1")[used],
            ids[tris].astype("<u4").ravel(),
        )


class Campus:
    def __init__(self, seed=42):
        self.rand = random.Random(seed)
        self.meshes = defaultdict(Mesh)
        self.excluded = []
        self.patches = []
        self.lines = []
        self.marks = []
        self.trees = []
        self.blocks = []
        self.planted = 0
        self.balusters, self.shrubs = [], []
        self.crosswalks = 0
        self.canopies = defaultdict(int)

    def site(self, boundary, scale, north=0):
        self.s = scale
        self.north = north
        a, b, c, d = Polygon(boundary).bounds
        self.origin = ((a + c) * 0.5, (b + d) * 0.5)
        self.boundary = self._polygon(boundary)
        self.land = self.boundary

    def _xz(self, x, z):
        return ((x - self.origin[0]) * self.s, (z - self.origin[1]) * self.s)

    def _polygon(self, points):
        return Polygon([self._xz(x, z) for x, z in points]).buffer(0)

    def mark(self, name, x, y, h):
        x, z = self._xz(x, y)
        self.marks.append(dict(name=name, x=round(x, 2), y=h, z=round(z, 2)))

    def patch(self, points, kind):
        g = self._polygon(points)
        self.patches.append((g, kind))
        if kind == "grass" and not self.land.contains(g):
            self.land = self.land.union(g)

    def rect(self, x, y, w, d, angle=0, kind="plaza"):
        self.patch(rect_points(x, y, w, d, angle), kind)

    def road(self, points, w=8, kind="road"):
        path = LineString([self._xz(x, z) for x, z in points])
        self.lines.append((path, w * self.s, kind))

    def tree(self, x, y, h=9):
        self.trees.append((*self._xz(x, y), h))

    def row(self, x1, y1, x2, y2, spacing=10, h=9):
        count = max(1, round(hypot(x2 - x1, y2 - y1) / spacing))
        for i in range(count + 1):
            self.tree(
                x1 + (x2 - x1) * i / count,
                y1 + (y2 - y1) * i / count,
                h * self.rand.uniform(0.89, 1.12),
            )

    def box(self, name, x, y, w, d, h, angle=0, color="#ffffff", base=0):
        p = rect_points(*self._xz(x, y), w * self.s, d * self.s, angle)
        layer = "detail" if "斑马线" in name else "buildings"
        self.meshes[layer, name].prism(p, base, base + h, color)
        self.excluded.append(Polygon(p))

    def cyl(self, name, x, y, r, h, color="#ffffff", base=0, n=24):
        g = Point(*self._xz(x, y)).buffer(r * self.s, quad_segs=max(2, round(n / 4)))
        self.meshes["buildings", name].solid(g, base, base + h, color, bottom=True)
        self.excluded.append(g)

    def b(self, name, x, y, w, d, h, angle=0, style="academic", roof="flat", base=0):
        pts = rect_points(x, y, w, d, angle)
        self.poly(name, pts, h, style, roof, base)
        if roof in ("red", "gray", "blue"):
            if d > w:
                w, d, angle = d, w, angle + 90
            cx, cz = self._xz(x, y)
            w, d = w * self.s + 0.85, d * self.s + 0.85
            q = rect_points(cx, cz, w, d, angle)
            m = self.meshes["buildings", name]
            low = base + h + 0.18
            high = low + min(d * 0.2, 5.2)
            m.prism(q, low - 0.23, low, shade(ROOF[roof], 0.76))
            u, v = (
                cos(radians(angle)) * (w - d * 0.62) * 0.5,
                sin(radians(angle)) * (w - d * 0.62) * 0.5,
            )
            l, r = (cx - u, high, cz - v), (cx + u, high, cz + v)
            a, b, c, e = [(xx, low, zz) for xx, zz in q]
            for face, col in zip(
                [[b, a, l, r], [c, b, r], [e, c, r, l], [a, e, l]], [1, 0.93, 1, 0.9]
            ):
                m.face(face, shade(ROOF[roof], col))

    def poly(self, name, points, h, style="academic", roof="flat", base=0):
        g = self._polygon(points)
        self.excluded.append(g)
        self.blocks.append((name, g, base, h))
        m = self.meshes["buildings", name]
        color = shade(WALL.get(style, style), self.rand.uniform(0.94, 1.035))
        cap = ROOF.get(
            roof,
            "#d4d2c7"
            if style not in ("dark", "glass", "lab", "industrial")
            else "#b2bfc3",
        )
        top = base + h
        m.solid(g, base, top, color, cap, True)
        if roof in ("flat", "green") and h > 3:
            rim = g.buffer(0.26, join_style="mitre")
            # Stagger parapet heights where several joined wings share a roof.
            rise = 0.31 + (len(self.blocks) % 5) * 0.018
            m.solid(rim, top - 0.12, top + rise, "#ece9dd", "#ede9df")
            inner = g.buffer(-0.52, join_style="mitre")
            m.surface(
                inner, top + rise + 0.012, shade(cap, self.rand.uniform(0.89, 1.04))
            )
            if (
                g.area > 420
                and h >= 9
                and roof == "flat"
                and style not in ("hall", "historic")
            ):
                # Raised service core and paired vents, placed only on usable roofs.
                p = g.representative_point()
                side = min(10, sqrt(g.area) * 0.17)
                u, v = p.x, p.y
                outline = list(g.minimum_rotated_rectangle.exterior.coords)
                a, b = outline[:2]
                ang = degrees(atan2(b[1] - a[1], b[0] - a[0]))
                core = rect_points(u, v, side, side * 0.70, ang)
                if inner.contains(Polygon(core)):
                    m.prism(
                        core, top + 0.30, top + min(2.9, h * 0.2), "#c4bdb1", "#e7e4dc"
                    )
                    for s in (-1, 1):
                        vent = rect_points(
                            u + s * 0.17 * side, v, side * 0.2, side * 0.18
                        )
                        m.prism(
                            vent,
                            top + min(2.9, h * 0.2),
                            top + min(2.9, h * 0.2) + 0.36,
                            "#858b88",
                        )
        if h < 3.1:
            return
        floors = min(
            40, max(1, round(h / (5.8 if style in ("industrial", "hall") else 3.65)))
        )
        glass = style in ("glass", "dark")
        for p in polygons(g):
            for ring in [p.exterior, *p.interiors]:
                for (x, z), (xx, zz) in zip(ring.coords, ring.coords[1:]):
                    length = hypot(xx - x, zz - z)
                    if length < 3.4:
                        continue
                    ux, uz = (xx - x) / length, (zz - z) / length

                    def band(u, v, lo, hi, col, off=0.065):
                        ax, az = x + ux * u + uz * off, z + uz * u - ux * off
                        bx, bz = x + ux * v + uz * off, z + uz * v - ux * off
                        m.face(
                            [(ax, lo, az), (ax, hi, az), (bx, hi, bz), (bx, lo, bz)],
                            col,
                        )

                    band(
                        0.02,
                        length - 0.02,
                        base,
                        base + min(0.72, h * 0.1),
                        shade(color, 0.65),
                    )
                    if length < 5 and not glass:
                        continue
                    bay = (
                        4.0
                        if style in ("brick", "dorm", "historic")
                        else (13 if glass else 7.6)
                    )
                    n = max(1, round((length - 1.0) / bay))
                    edge = min(1.05, length * 0.08) if not glass else 0.26
                    step = (length - 2 * edge) / n
                    pane = "#446271" if style not in ("brick", "dark") else "#394f5e"
                    if glass:
                        band(
                            0.18, length - 0.18, base + 0.32, top - 0.3, "#517786", 0.04
                        )
                    for floor in range(floors):
                        bottom = base + floor * h / floors
                        ratio = 0.23 if not glass else 0.065
                        low = bottom + h / floors * ratio
                        high = bottom + h / floors * (0.76 if not glass else 0.9)
                        gap = (
                            0.13
                            if style in ("brick", "dorm", "historic")
                            else (0.035 if glass else 0.075)
                        )
                        for col in range(n):
                            left = edge + (col + gap) * step
                            right = edge + (col + 1 - gap) * step
                            tone = (
                                shade(pane, self.rand.uniform(0.8, 1.24))
                                if not glass
                                else shade("#759eab", self.rand.uniform(0.72, 1.09))
                            )
                            band(left, right, low, high, tone, 0.095)
                        if floor == 0 and length > 17:
                            band(
                                length * 0.5 - 1.62,
                                length * 0.5 + 1.62,
                                base + 0.02,
                                high,
                                "#364955",
                                0.13,
                            )
                        if style in ("glass", "dorm", "academic") and length > 9:
                            band(0.1, length - 0.1, high, high + 0.18, "#f1eee2", 0.115)
                    if glass and length > 7:
                        for k in range(1, n * 3):
                            mid = edge + step * k / 3
                            band(
                                mid - 0.08,
                                mid + 0.08,
                                base + 0.1,
                                top - 0.08,
                                "#dfdfd4",
                                0.13,
                            )

    def track(self, x, y, w, d, angle=0):
        """Eight-lane oval, home straight, centre pitch and striped turf."""
        if d > w:
            w, d, angle = d, w, angle + 90
        cx, cz = self._xz(x, y)
        w, d = w * self.s, d * self.s
        m = self.meshes["sports", "田径场"]
        ca, sa = cos(radians(angle)), sin(radians(angle))
        r = (w - d) / 2
        line = LineString([(cx - ca * r, cz - sa * r), (cx + ca * r, cz + sa * r)])
        field = line.buffer(d * 0.5, quad_segs=20)
        self.excluded.append(field)
        m.surface(field, 0.48, "#bd5944")
        margin = d * 0.104
        inset = line.buffer(d * 0.5 - margin, quad_segs=20)
        m.surface(inset, 0.492, "#6fa076")
        for i in range(9):
            rad = d * 0.5 - margin * i / 8
            g = line.buffer(rad, quad_segs=20)
            m.surface(g.difference(g.buffer(-0.13)), 0.508, "#f7dfbd")
        self.court(
            x,
            y,
            min(w * 0.61, r * 2 + d * 0.34) / self.s,
            d * 0.605 / self.s,
            angle,
            "football",
        )

    def court(self, x, y, w, d, angle=0, kind="basketball"):
        if d > w:
            w, d, angle = d, w, angle + 90
        cx, cz = self._xz(x, y)
        w, d = w * self.s, d * self.s
        m = self.meshes[
            "sports",
            dict(
                tennis="网球场",
                volleyball="排球场",
                football="足球场",
                basketball="篮球场",
            ).get(kind, kind),
        ]
        ca, sa = cos(radians(angle)), sin(radians(angle))

        def pos(u, v):
            return cx + ca * u - sa * v, cz + sa * u + ca * v

        def rect(a, b, u=0, v=0):
            return Polygon(rect_points(*pos(u, v), a, b, angle))

        def circle(r, u=0, v=0):
            return Point(*pos(u, v)).buffer(r, quad_segs=10)

        def line(g):
            m.surface(
                g.difference(g.buffer(-min(0.18, d * 0.009), join_style="mitre")),
                0.59,
                "#fcf6dc",
            )

        footprint = rect(w, d)
        self.excluded.append(footprint)
        m.surface(
            footprint,
            0.525,
            dict(
                basketball="#679a91",
                tennis="#498880",
                volleyball="#448a93",
                football="#6d9f59",
            ).get(kind, "#659c85"),
        )
        a, b = w * 0.90, d * 0.887
        if kind == "football":
            for i in range(0, 12, 2):
                m.surface(rect(w / 12, d, ((i + 0.5) / 12 - 0.5) * w), 0.54, "#78a863")
            line(circle(0.135 * b))
            for s in (-1, 1):
                for delta, size in [(0.154, 0.60), (0.052, 0.268)]:
                    line(rect(a * delta, b * size, s * a * (1 - delta) / 2))
                posts = [pos(s * a * 0.5, t * b * 0.055) for t in [-1, 1]]
                h = min(2.4, b * 0.05)
                for px, pz in posts:
                    m.prism(rect_points(px, pz, 0.18, 0.18), 0.55, h + 0.55, "#fffcec")
                m.prism(
                    rect_points(*pos(s * a * 0.5, 0), 0.18, b * 0.11, angle),
                    h + 0.53,
                    h + 0.71,
                    "#fffcec",
                )
        elif kind == "basketball":
            line(circle(b * 0.115))
            for s in (-1, 1):
                u = s * a * 0.297
                g = rect(a * 0.203, b * 0.318, s * a * 0.3985)
                m.surface(g, 0.54, "#cf825d")
                line(g)
                line(circle(b * 0.115, u))
                line(circle(b * 0.418, s * a * 0.446).intersection(rect(a, b)))
        elif kind == "tennis":
            m.surface(rect(a, b), 0.54, "#54869e")
            line(rect(a, b * 0.75))
            line(rect(a * 0.54, b * 0.75))
            m.surface(rect(a * 0.54, 0.115), 0.58, "#ffffff")
        else:
            m.surface(rect(a, b), 0.54, "#d69f6a")
            line(rect(a * 0.33, b))
        m.surface(rect(0.15, b), 0.575, "#fffce9")
        line(rect(a, b))

    def _terrain(self):
        from streets import bridge, surface_details

        land = self.meshes["ground", "场地 · 基座"]
        water = self.meshes["water", "河湖 · 驳岸"]
        street = self.meshes["roads", "道路 · 步道"]
        self.meshes["detail", "路面标线"]  # Keep export layer order stable.
        # Raised contour board follows the boundary, including outlying parcels.
        outline = self.land.buffer(3, quad_segs=4)
        land.solid(outline.buffer(0.9), -10, -1.6, "#c0b8a9", "#ede4d3", True)
        land.solid(outline, -1.6, 0, "#f2ebdc", "#b5cb95")
        cover = defaultdict(list)
        canopy = []
        for g, k in self.patches:
            cover[k].append(g)
            if k not in ("grass", "forest", "park", "garden", "water"):
                self.excluded.append(g)
        for path, w, k in self.lines:
            g = path.buffer(w / 2, quad_segs=5, join_style="round")
            cover[k].append(g)
            if k != "water":
                self.excluded.append(g)
            if k == "avenue":
                for side in (-1, 1):
                    row = path.offset_curve((w * 0.5 + 3.8) * side)
                    for dist in np.arange(5, row.length, 11.5):
                        point = row.interpolate(dist)
                        canopy.append((point.x, point.y, self.rand.uniform(8.4, 12.6)))
            if k == "bridge":
                bridge(self, path, w)
        cover = {k: union_all(v).intersection(outline) for k, v in cover.items()}
        # Clip at grade only. Paths under elevated volumes remain open.
        at_grade = union_all(
            [g for _, g, b, h in self.blocks if b < 1.95 and h + b > 0.6]
        )
        for key in ("road", "avenue", "path", "track", "parking", "garden"):
            if key in cover:
                cover[key] = cover[key].difference(at_grade)
        lake = cover.get("water", Polygon())
        islands = union_all(
            [
                g
                for g, k in self.patches
                if k in ("grass", "garden") and lake.contains(g.representative_point())
            ]
        )
        lake = lake.difference(islands)
        if not lake.is_empty:
            self.excluded.append(lake)
            water.surface(lake.buffer(1.9).intersection(outline), 0.178, "#c1c393")
            water.surface(lake, 0.187, "#85caca")
            water.surface(lake.buffer(-2.2), 0.20, "#57b8c0")
            water.surface(lake.buffer(-7.1), 0.21, "#46acba")
            prepare(lake)
            a, b, c, d = lake.bounds
            for _ in range(int((c - a) * (d - b) / 860)):
                x, z = self.rand.uniform(a, c), self.rand.uniform(b, d)
                r = self.rand.uniform(0.8, 4.2)
                if contains_xy(lake, x - r, z) and contains_xy(lake, x + r, z):
                    water.surface(
                        Polygon(rect_points(x, z, 2 * r, 0.39, -6)), 0.225, "#a6dfd8"
                    )
        for i, (k, g) in enumerate(cover.items()):
            col = LAND.get(k, k)
            if k == "water":
                continue
            if k in ("road", "avenue", "path", "bridge", "track", "rail"):
                y = dict(
                    road=0.32,
                    avenue=0.345,
                    path=0.265,
                    bridge=0.67,
                    track=0.406,
                    rail=0.43,
                )[k]
                if k == "bridge":
                    street.solid(g, 0.24, y, "#aaa59a", col)
                else:
                    street.surface(g, y, col)
            else:
                y = {
                    "forest": 0.031,
                    "grass": 0.049,
                    "park": 0.064,
                    "garden": 0.083,
                }.get(k, 0.11 + 0.002 * i)
                if k == "garden":
                    y = 0.382
                layer = street if k in ("plaza", "paving", "parking", "wood") else land
                layer.surface(g, y, col)
        surface_details(self, cover, lake)
        self._vegetation(cover, canopy)
        shrubs = self.meshes["trees", "灌木 · 绿篱"]
        for i, (x, z, h) in enumerate(self.shrubs):
            crown = [
                (
                    x + h * 1.21 * cos(i + k * pi * 0.4),
                    h * 0.38,
                    z + h * sin(i + k * pi * 0.4),
                )
                for k in range(5)
            ]
            crown += [(x, h + 0.16, z), (x, 0.02, z)]
            shrubs.face(
                crown,
                LEAVES[(i * 7) % 10],
                [(k, 5, (k + 1) % 5) for k in range(5)]
                + [(k, (k + 1) % 5, 6) for k in range(5)],
            )

    def _vegetation(self, cover, rows):
        # Poisson-like thinning, with denser crowns in the mapped groves.
        rand = self.rand
        blocked = union_all(self.excluded).buffer(1.9, quad_segs=2)
        plantable = self.land.buffer(-3.6).difference(blocked)
        woods = cover.get("forest", Polygon()).intersection(plantable)
        prepare(plantable)
        prepare(woods)
        bins = defaultdict(list)
        mesh = self.meshes["trees", "林木 · 行道树"]

        def plant(x, z, h, spacing):
            if not contains_xy(plantable, x, z):
                return
            i, j = int(x // 11), int(z // 11)
            if any(
                (u - x) ** 2 + (v - z) ** 2 < spacing**2
                for a in range(i - 1, i + 2)
                for b in range(j - 1, j + 2)
                for u, v in bins[a, b]
            ):
                return
            bins[i, j].append((x, z))
            self.planted += 1
            self._tree(mesh, x, z, h)

        for x, z, h in self.trees + rows:
            plant(x, z, h, 4.2)
        a, b, c, d = self.land.bounds
        for i in range(round((c - a) * (d - b) / 127)):
            x, z = rand.uniform(a, c), rand.uniform(b, d)
            grove = contains_xy(woods, x, z)
            if grove or rand.random() < 0.36:
                plant(x, z, rand.uniform(7.3, 14.5), 7.1 if grove else 9.6)

    def species(self, x, z, h):
        px, pz = x / self.s + self.origin[0], z / self.s + self.origin[1]
        if self.north == -22:
            if 337 < pz < 430 and abs(px - 233) < 6.6 and h < 8.6:
                return "cherry"
            if 312 < px < 386 and abs(pz - 269) < 7.5:
                return "plane"
        if contains_xy(self.shore, x, z) and int(17 * x + 7 * z) % 3:
            return "willow"
        if self.north == 0 and h > 10.5 and int(x + z) % 3 == 1:
            return "conifer"
        return "broad"

    def _tree(self, m, x, z, h):
        rand = self.rand
        tone = rand.choice(LEAVES)
        r = h * rand.uniform(0.29, 0.43)
        phi = rand.random() * pi

        def ring(n, radius, height, a=0):
            return [
                (
                    x + radius * cos(phi + 2 * pi * i / n + a),
                    height,
                    z + radius * sin(phi + 2 * pi * i / n + a),
                )
                for i in range(n)
            ]

        species = self.species(x, z, h)
        self.canopies[species] += 1
        if species == "cherry":
            tone = ["#f3cddd", "#efbccc", "#ffebe7"][int(z) % 3]
            r *= 1.19
        elif species == "plane":
            r *= 1.14
        elif species == "conifer":
            r *= 0.58
            tone = "#508365"
        elif species == "willow":
            tone = "#96b949"
        # Shared vertices keep a smooth, bevelled canopy without duplicating
        # every point for each face in a stand of several thousand trees.
        trunk = ring(4, h * 0.027, 0) + ring(4, h * 0.015, h * 0.49)
        m.face(
            trunk,
            "#82654c",
            [(j, j + 4, i + 4) for i, j in enumerate([3, 0, 1, 2])]
            + [(j, i + 4, i) for i, j in enumerate([3, 0, 1, 2])],
        )
        low = 0.21 if species == "willow" else 0.34
        taper = 0.55 if species == "conifer" else 1
        pts = (
            ring(6, r * (0.99 if species in ("conifer", "willow") else 0.77), low * h)
            + ring(6, r * taper, 0.61 * h, 0.34)
            + ring(6, r * 0.62 * taper, 0.875 * h, 0.16)
            + [(x, 0.157 * h, z), (x, h, z)]
        )
        idx = []
        for i in range(6):
            j = (i - 1) % 6
            idx.extend(
                [
                    (j, i, 18),
                    (j, j + 6, i + 6),
                    (j, i + 6, i),
                    (j + 6, j + 12, i + 12),
                    (j + 6, i + 12, i + 6),
                    (j + 12, 19, i + 12),
                ]
            )
        m.face(pts, tone, idx)
        m.col[-20:] = [
            shade(tone, f) for f in [0.61] * 6 + [0.91] * 6 + [1.10] * 6 + [0.43, 1.17]
        ]

    def export(self, path):
        self._terrain()
        gltf = {
            "asset": {"version": "2.0", "generator": "Tongji Campus / campus.py"},
            "scene": 0,
            "scenes": [{"nodes": []}],
            "nodes": [],
            "meshes": [],
            "extras": {
                "north": self.north,
                "landmarks": self.marks,
                "unit": "metre",
                "metresPerPixel": self.s,
                "mapOrigin": self.origin,
                "treeCount": self.planted,
                "canopies": dict(self.canopies),
                "shrubs": len(self.shrubs),
                "paintedCrossings": self.crosswalks,
                "roadPaths": sum(
                    k in ("road", "avenue", "path", "bridge", "track")
                    for _, w, k in self.lines
                ),
                "buildingParts": len(self.blocks),
            },
            "materials": [
                {
                    "name": "Architectural model",
                    "doubleSided": True,
                    "pbrMetallicRoughness": {
                        "roughnessFactor": 0.84,
                        "metallicFactor": 0,
                    },
                }
            ],
            "bufferViews": [],
            "accessors": [],
        }
        buf = bytearray()

        def array(data, component, kind, target, position=False):
            idx = len(gltf["bufferViews"])
            gltf["bufferViews"].append(
                dict(
                    buffer=0, byteOffset=len(buf), byteLength=data.nbytes, target=target
                )
            )
            a = dict(
                bufferView=idx, componentType=component, count=len(data), type=kind
            )
            if position:
                a.update(min=data.min(axis=0).tolist(), max=data.max(axis=0).tolist())
            if component == 5121:
                a["normalized"] = True
            gltf["accessors"].append(a)
            buf.extend(data.tobytes())
            return idx

        ntri = 0
        for (layer, name), mesh in self.meshes.items():
            if not mesh.idx:
                continue
            p, n, c, t = mesh.arrays()
            if not len(t):
                continue
            attributes = {
                "POSITION": array(p, 5126, "VEC3", 34962, True),
                "NORMAL": array(n, 5126, "VEC3", 34962),
                "COLOR_0": array(c, 5121, "VEC4", 34962),
            }
            primitive = dict(
                attributes=attributes,
                indices=array(t, 5125, "SCALAR", 34963),
                material=0,
                mode=4,
            )
            idx = len(gltf["nodes"])
            gltf["meshes"].append(dict(name=name, primitives=[primitive]))
            gltf["nodes"].append(dict(name=name, mesh=idx, extras={"layer": layer}))
            gltf["scenes"][0]["nodes"].append(idx)
            ntri += len(t) // 3
        gltf["buffers"] = [dict(byteLength=len(buf))]
        js = json.dumps(gltf, ensure_ascii=False, separators=(",", ":")).encode("utf8")
        js += b" " * (-len(js) % 4)
        with open(path, "wb") as f:
            f.write(
                struct.pack(
                    "<4sIIII", b"glTF", 2, 28 + len(js) + len(buf), len(js), 0x4E4F534A
                )
            )
            f.write(js)
            f.write(struct.pack("<II", len(buf), 0x004E4942))
            f.write(buf)
        print(
            path,
            len(gltf["nodes"]),
            "nodes,",
            ntri,
            "triangles,",
            self.planted,
            "trees,",
            len(self.marks),
            "landmarks,",
            len(self.blocks),
            "architectural parts",
        )
