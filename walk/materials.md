# 校园步行模型的表面材质

材质样本来自 [Poly Haven](https://polyhaven.com/license)，以 CC0 授权发布。每套保留漫反射颜色、OpenGL 切线空间法线和粗糙度，按构件尺度映射。样本经过平铺、色调和明度校准，作为校园中同类材质的近似。未将校园照片当作贴图。

| 材质 | 原始资产 | 作者 |
|---|---|---|
| brick | [Red Brick 03](https://polyhaven.com/a/red_brick_03) | Rob Tuytel |
| plaster | [White Plaster 02](https://polyhaven.com/a/white_plaster_02) | Rob Tuytel |
| oak | [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) | Jenelle van Heerden |
| birch | [White Oak Veneer](https://polyhaven.com/a/white_oak_veneer) | Jenelle van Heerden |
| walnut | [Rosewood Veneer1](https://polyhaven.com/a/rosewood_veneer1) | Jenelle van Heerden |
| terrazzo | [Terrazzo Tiles](https://polyhaven.com/a/terrazzo_tiles) | Amal Kumar |
| granite | [Granite Tile 04](https://polyhaven.com/a/granite_tile_04) | Amal Kumar |
| concrete | [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004) | Dario Barresi、Charlotte Baglioni |
| grass | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni |
| bark | [Bark Platanus](https://polyhaven.com/a/bark_platanus) | Dimitrios Savva |
| asphalt | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |
| paving | [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02) | Charlotte Baglioni |

为减少首屏网络请求，贴图保存在 `maps/inside.pack` 与 `maps/outside.pack`。首行 JSON 的各项依次保存贴图名和字节数，后接连续的 JPEG 文件。无后缀为 sRGB 颜色，`-n`、`-r` 为线性法线和粗糙度。解包、采样和表面尺度配置见 [finishes.js](finishes.js)。
