"""Detail campus road and landscape polygons in metres, for both renderers.

Paint, concrete margins, post spacing and plants are estimates. Junctions
are derived from the same road centrelines as the map. No external tiles.
"""

import random
from math import atan2, ceil, cos, degrees, hypot, radians, sin

import numpy as np
from shapely import Point, Polygon, contains_xy, prepare, union_all
from shapely.ops import substring

from campus import polygons, rect_points


def bridge(c, path, width):
    """Continuous coping, rail and posts. Keep ends clear for pedestrians."""
    mesh = c.meshes["detail", "桥梁 · 望柱与扶手"]
    for side in (-1, 1):
        edge = path.offset_curve((width / 2 - 0.15) * side, quad_segs=2)
        if edge.is_empty or edge.length < 1:
            continue
        toe = edge.buffer(0.118, cap_style="flat", join_style="mitre")
        c.balusters.append(toe)
        mesh.solid(toe, 0.64, 0.82, "#b3ab9b", "#d8d1bd")
        for h, r in ((1.22, 0.042), (1.74, 0.075)):
            mesh.solid(
                edge.buffer(r, cap_style="flat", join_style="mitre"),
                h - 0.045,
                h + 0.045,
                "#655d52",
                "#9e9484",
            )
        for t in np.linspace(0.07, edge.length - 0.07, ceil(edge.length / 2.65) + 1):
            p = edge.interpolate(t)
            mesh.prism(
                rect_points(p.x, p.y, 0.15, 0.15), 0.77, 1.8, "#9b9382", "#f1ebde"
            )


def surface_details(c, cover, lake):
    mesh = c.meshes["detail", "人行横道与车位"]
    shoulder = c.meshes["roads", "人行道 · 路缘"]
    curb = c.meshes["detail", "路缘石"]
    marks = c.meshes["detail", "路面标线"]
    roads = union_all([cover[k] for k in ("road", "avenue") if k in cover])
    ground = union_all([p for _, p, b, h in c.blocks if b < 1.95])
    avoid = union_all(
        [
            lake,
            ground,
            *[
                cover.get(k, Polygon())
                for k in ("bridge", "path", "rail", "track", "garden", "wood")
            ],
        ]
    )
    free = c.land.difference(avoid)
    # Sidewalks follow the union of roads, to avoid seams through crossroads.
    right = roads.simplify(0.105)
    ribbon = right.buffer(1.82, quad_segs=2).difference(right).intersection(free)
    shoulder.surface(ribbon, 0.298, "#d0ccbf")
    rim = right.buffer(0.18, quad_segs=2).difference(right).intersection(free)
    curb.surface(rim, 0.355, "#b4afa3")
    lanes = [(p, w) for p, w, k in c.lines if k in ("avenue", "road") and w >= 5]
    paint = roads.intersection(free)
    prepare(paint)
    entries = []
    for i, (path, w) in enumerate(lanes):
        if w < 7 or w > 21:
            continue
        for other, v in lanes[:i]:
            if v < 6:
                continue
            pt = path.intersection(other)
            for junction in getattr(pt, "geoms", [pt]):
                if junction.geom_type != "Point" or junction.is_empty:
                    continue
                d = path.project(junction)
                for sign in (1, -1):
                    t = d + sign * (v / 2 + 3.25)
                    if t < 4 or t > path.length - 4:
                        continue
                    a, b = path.interpolate(t - 1.6), path.interpolate(t + 1.6)
                    angle = degrees(atan2(b.y - a.y, b.x - a.x))
                    p = path.interpolate(t)
                    if any(p.distance(q) < 48 for q in entries):
                        continue
                    area = Polygon(rect_points(p.x, p.y, 3.3, w - 0.65, angle))
                    if not paint.covers(area) or other.distance(p) < v / 2 + 2.2:
                        continue
                    entries.append(p)
                    for offset in np.arange(-w * 0.5 + 0.88, w * 0.5 - 0.63, 1.03):
                        x = p.x - offset * sin(radians(angle))
                        z = p.y + offset * cos(radians(angle))
                        mesh.surface(
                            Polygon(rect_points(x, z, 3.03, 0.45, angle)),
                            0.417,
                            "#eeead9",
                        )
    c.crosswalks = len(entries)
    paint = paint.difference(union_all([p.buffer(2.3, quad_segs=3) for p in entries]))
    for path, w in lanes:
        if w < 9:
            continue
        for dist in np.arange(3, path.length - 4, 10.5):
            dash = substring(path, dist, dist + 4.6).buffer(0.096, cap_style="flat")
            marks.surface(dash.intersection(paint), 0.373, "#f5efce")
    for patch, kind in c.patches:
        if kind != "parking":
            continue
        bounds = list(patch.minimum_rotated_rectangle.exterior.coords)
        a, b = max(
            zip(bounds, bounds[1:]), key=lambda v: Point(v[0]).distance(Point(v[1]))
        )
        x, z = a
        u, v = b[0] - x, b[1] - z
        length = hypot(u, v)
        u, v = u / length, v / length
        for sign in (1, -1):
            if not patch.contains(Point(x + u - v * sign, z + v + u * sign)):
                continue
            for t in np.arange(1, length - 1, 2.55):
                xx, zz = x + t * u - 2.85 * v * sign, z + t * v + 2.85 * u * sign
                slot = Polygon(rect_points(xx, zz, 0.095, 5.08, degrees(atan2(v, u))))
                if (
                    patch.covers(slot)
                    and not slot.intersects(ground)
                    and not slot.intersects(roads)
                ):
                    mesh.surface(slot, 0.255, "#fffff0")
    # Recess planting from hard surfaces and building walls. A few dense
    # patches along the edge of lawns occupy less memory than individual stems.
    bed = union_all([g for g, k in c.patches if k in ("garden", "park", "forest")])
    bed = bed.union(lake.buffer(4).difference(lake)) if not lake.is_empty else bed
    bed = bed.intersection(c.land).difference(
        union_all(c.excluded).buffer(0.96, quad_segs=2)
    )
    bed = bed.buffer(-0.88, quad_segs=2)
    prepare(bed)
    rng = random.Random(912)
    for p in polygons(bed.simplify(0.22)):
        border = p.exterior
        for d in np.arange(0.6, border.length, 1.77):
            if rng.random() < 0.16 or (d + 83) % 42 < 20:
                continue
            pt = border.interpolate(d)
            x, z = pt.x + rng.uniform(-0.28, 0.28), pt.y + rng.uniform(-0.28, 0.28)
            if not contains_xy(bed, x, z):
                x, z = pt.x, pt.y
            c.shrubs.append(
                [round(x, 2), round(z, 2), round(rng.uniform(0.51, 0.96), 2)]
            )
    c.shore = lake.buffer(10)
    prepare(c.shore)
