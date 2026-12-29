"""Export ground-level walk geometry in the GLBs' X/Z coordinate system.

Run with python walk/export.py after building the campus models. No network needed.
"""

import importlib
import json
import sys
from collections import defaultdict
from pathlib import Path

from shapely import LineString, Polygon, set_precision, union_all
from shapely.ops import split

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from build import NAMES
from campus import Campus, polygons

HALLS = {
    "教学南楼",
    "教学北楼",
    "安楼",
    "博楼",
    "诚楼",
    "复楼",
    "华楼",
    "德楼",
    "迩楼",
    "广楼",
    "教学楼东翼",
}
STREETS = {"road", "avenue", "path", "bridge", "track"}


def coordinates(pairs):
    return [[round(x, 3), round(z, 3)] for x, z in pairs]


def pieces(polygon):
    # Slice through an interior ring to preserve islands / courtyards in a flat
    # list of simple polygons. This avoids triangulating an entire lake.
    if not polygon.interiors:
        yield polygon
        return
    island = max((Polygon(r) for r in polygon.interiors), key=lambda g: g.area)
    x, z = island.representative_point().coords[0]
    a, b, c, d = polygon.bounds
    cutter = LineString(
        [(x, b - 1), (x, d + 1)] if c - a >= d - b else [(a - 1, z), (c + 1, z)]
    )
    for part in polygons(split(polygon, cutter)):
        assert len(part.interiors) < len(polygon.interiors)
        yield from pieces(part)


def rings(shape):
    result = []
    for poly in polygons(set_precision(shape, 0.001)):
        for part in pieces(poly):
            for g in polygons(set_precision(part, 0.001)):
                path = coordinates(g.exterior.coords[:-1])
                assert not g.interiors and Polygon(path).is_valid
                result.append(path)
    return result


class Walk(Campus):
    def __init__(self, seed):
        super().__init__(seed)
        self.details = []
        self.plants = []
        self.halls = []
        self.facades = []
        self.courts = []

    def court(self, x, y, w, d, angle=0, kind="basketball"):
        super().court(x, y, w, d, angle, kind)
        if d > w:
            w, d, angle = d, w, angle + 90
        xx, zz = self._xz(x, y)
        self.courts.append(
            dict(x=xx, z=zz, w=w * self.s, d=d * self.s, angle=angle, kind=kind)
        )

    def poly(self, name, points, h, style="academic", roof="flat", base=0):
        super().poly(name, points, h, style, roof, base)
        for p in polygons(self.blocks[-1][1]):
            self.facades.append(
                dict(
                    name=name,
                    style=style,
                    roof=roof,
                    base=base,
                    h=h,
                    poly=coordinates(p.exterior.coords[:-1]),
                )
            )

    def b(self, name, x, y, w, d, h, angle=0, style="academic", roof="flat", base=0):
        super().b(name, x, y, w, d, h, angle, style, roof, base)
        if (
            name in HALLS and base == 0 and w > d
        ):  # Omit stair cores and overhead links.
            cx, cz = self._xz(x, y)
            self.halls.append(
                {
                    "name": name,
                    "x": round(cx, 4),
                    "z": round(cz, 4),
                    "w": round(w * self.s, 4),
                    "d": round(d * self.s, 4),
                    "h": h,
                    "angle": angle,
                }
            )

    def box(self, name, x, y, w, d, h, angle=0, color="#ffffff", base=0):
        super().box(name, x, y, w, d, h, angle, color, base)
        # The thin strips in front of the main tower approximate a staircase.
        if "斑马线" not in name and not (name == "教学科研综合楼" and d < 1):
            self.details.append((name, self.excluded[-1], base, h))

    def cyl(self, name, x, y, r, h, color="#ffffff", base=0, n=24):
        super().cyl(name, x, y, r, h, color, base, n)
        self.details.append((name, self.excluded[-1], base, h))

    def _vegetation(self, cover, rows):
        self.cover = cover
        # Match the island subtraction used to draw lake surfaces in Campus._terrain.
        lake = cover.get("water", Polygon())
        islands = [
            g
            for g, k in self.patches
            if k in ("grass", "garden") and lake.contains(g.representative_point())
        ]
        self.lake = lake.difference(union_all(islands))
        super()._vegetation(cover, rows)

    def _tree(self, m, x, z, h):
        self.plants.append([round(a, 3) for a in (x, z, h)] + [self.species(x, z, h)])
        super()._tree(m, x, z, h)  # Preserve the GLB generator's random sequence.

    def data(self):
        self._terrain()
        blocks = defaultdict(list)
        for name, g, base, h in self.blocks + self.details:
            if name not in HALLS and base < 1.9 and base + h > 0.4:
                blocks[name].append(g)
        # Only the water-crossing parts grant an exception to the lake barrier.
        # Keep a small overlap at each bank for a continuous transition.
        routes = union_all([g for kind, g in self.cover.items() if kind in STREETS])
        crossings = routes.intersection(self.lake.buffer(0.5, quad_segs=3))
        return {
            "land": rings(self.land.buffer(3, quad_segs=4)),
            "water": rings(self.lake),
            "bridges": rings(self.cover.get("bridge", Polygon())),
            "walkable": rings(crossings),
            "buildings": [
                {"name": name, "poly": p}
                for name, parts in blocks.items()
                for p in rings(union_all(parts))
            ],
            "facades": self.facades,
            "courts": self.courts,
            "trees": self.plants,
            "shrubs": self.shrubs,
            "rails": rings(union_all(self.balusters)),
            "roads": [
                {"points": coordinates(line.coords), "w": round(w, 3), "kind": kind}
                for line, w, kind in self.lines
                if kind in STREETS
            ],
            "landmarks": self.marks,
            "schools": self.halls,
            "north": self.north,
        }


def write(name):
    campus = Walk(seed=1907 + NAMES.index(name))
    importlib.import_module(name).build(campus)
    data = campus.data()
    with (HERE.parent / "models" / f"{name}.glb").open("rb") as f:
        f.seek(12)
        size = int.from_bytes(f.read(4), "little")
        f.seek(20)
        meta = json.loads(f.read(size))["extras"]
    assert (
        meta["north"],
        meta["treeCount"],
        meta["landmarks"],
        meta["buildingParts"],
    ) == (
        campus.north,
        len(campus.plants),
        campus.marks,
        len(campus.blocks),
    ), "Rebuild the GLB with python build.py before exporting walk data."
    assert len(campus.halls) == {"siping": 2, "jiading": 10}[name]
    (HERE / f"{name}.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        + "\n",
        encoding="utf-8",
    )
    print(name, {k: len(v) for k, v in data.items() if isinstance(v, list)})


if __name__ == "__main__":
    for campus_name in NAMES:
        write(campus_name)
