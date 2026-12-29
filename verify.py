"""Check the exported scene, GLB attribute layout and optional offline bundle."""

import base64
import gzip
import hashlib
import json
import struct
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
LAYERS = {"ground", "water", "roads", "sports", "buildings", "trees", "detail"}


def check(name, html=None):
    data = (ROOT / "models" / f"{name}.glb").read_bytes()
    magic, version, size, n, tag = struct.unpack_from("<4sIII4s", data)
    assert (magic, version, size, tag) == (b"glTF", 2, len(data), b"JSON")
    doc = json.loads(data[20 : 20 + n])
    size, tag = struct.unpack_from("<I4s", data, 20 + n)
    binary = memoryview(data)[28 + n :]
    assert tag == b"BIN\0" and size == len(binary) == doc["buffers"][0]["byteLength"]
    assert doc["scenes"][0]["nodes"] == list(range(len(doc["nodes"])))
    assert {node["extras"]["layer"] for node in doc["nodes"]} == LAYERS

    def read(key, component, form, count):
        acc = doc["accessors"][key]
        view = doc["bufferViews"][acc["bufferView"]]
        assert acc["componentType"] == component and acc["type"] == form
        dtype = {5126: "<f4", 5125: "<u4", 5121: "u1"}[component]
        assert view["byteLength"] == acc["count"] * count * np.dtype(dtype).itemsize
        assert view["byteOffset"] + view["byteLength"] <= len(binary)
        return np.frombuffer(
            binary, dtype, count * acc["count"], view["byteOffset"]
        ).reshape(-1, count)

    lo, hi, triangles = np.full(3, np.inf), np.full(3, -np.inf), 0
    for node in doc["nodes"]:
        assert node["name"].strip()
        for prim in doc["meshes"][node["mesh"]]["primitives"]:
            a = prim["attributes"]
            assert prim.get("mode", 4) == 4
            pos = read(a["POSITION"], 5126, "VEC3", 3)
            normal = read(a["NORMAL"], 5126, "VEC3", 3)
            colors = read(a["COLOR_0"], 5121, "VEC4", 4)
            faces = read(prim["indices"], 5125, "SCALAR", 1).reshape(-1, 3)
            if node["name"] == "中心纪念像":
                # Exact geometry and colours retained from b0c8b1e.
                digest = hashlib.sha256()
                for arr in (pos, normal, colors, faces):
                    digest.update(arr.tobytes())
                assert (
                    digest.hexdigest()
                    == "a83d660707edd7ef4935ee3f58c148f2e267e6bf083a4819ea5db8b5d16589d3"
                )
            assert len(pos) == len(normal) == len(colors) > 0
            assert doc["accessors"][a["COLOR_0"]]["normalized"]
            assert np.all(colors[:, 3] == 255) and np.all(np.isfinite(pos))
            assert np.allclose(np.linalg.norm(normal, axis=1), 1, atol=2e-5)
            assert faces.max() < len(pos)
            lo, hi = np.minimum(lo, pos.min(axis=0)), np.maximum(hi, pos.max(axis=0))
            triangles += len(faces)

    if name == "siping":
        assert sum(node["name"] == "中心纪念像" for node in doc["nodes"]) == 1
    extra = doc["extras"]
    assert sum(extra["canopies"].values()) == extra["treeCount"]
    assert extra["shrubs"] > 0 and extra["paintedCrossings"] > 0
    assert extra["unit"] == "metre" and extra["treeCount"] > 0
    labels = extra["landmarks"]
    assert len(set(p["name"] for p in labels)) == len(labels) > 0
    for label in labels:
        xyz = np.array([label[k] for k in "xyz"])
        assert np.all(xyz >= lo - 2) and np.all(xyz <= hi + 2), label
    if html:
        token = name + ":'"
        bit = html.split("const embedded={", 1)[1].split("};", 1)[0]
        raw = bit.split(token, 1)[1].split("'", 1)[0]
        assert gzip.decompress(base64.b64decode(raw, validate=True)) == data
        for suffix in ("", "-detail"):
            image = (ROOT / "previews" / (name + suffix + ".jpg")).read_bytes()
            assert base64.b64encode(image).decode() in html
    print(
        name,
        triangles,
        "triangles,",
        extra["buildingParts"],
        "building parts,",
        len(labels),
        "landmarks,",
        extra["treeCount"],
        "trees,",
        len(data),
        "bytes",
    )


if __name__ == "__main__":
    bundle = Path(sys.argv[1]).read_text(encoding="utf8") if len(sys.argv) > 1 else None
    for campus in ("siping", "jiading"):
        check(campus, bundle)
