# 同济大学 · 校园三维模型

[步行漫游四平路](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1#siping)　·　[步行漫游嘉定](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1#jiading)　·　[切换鸟瞰](https://nilesthump.github.io/tongji-university/)　·　[高校目录](https://nilesthump.github.io/universities/)

## 第一人称漫游

四平路从正门向图书馆方向走，嘉定从曹安公路校门出发。点小地图或按 **M**，输入楼名、球场名或教室编号，选择地点。手机左下角摇杆控制行走，右侧拖动转向。放大镜或 **F** 可切换两倍视角。

| 四平路校区 | 嘉定校区 |
| --- | --- |
| [![正门内的林荫大道](walk/siping-lane.jpg)](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=lane#siping) | [![嘉定校区正门](walk/jiading-stone.jpg)](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1#jiading) |
| [正门林荫道](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=lane#siping) · [毛像前](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=axis#siping) | [校名石](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1#jiading) · [图书馆](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=library#jiading) |
| [![爱校路](walk/siping-cherry.jpg)](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=cherry#siping) | [![朋园红砖外墙](walk/jiading-peng.jpg)](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=朋园#jiading) |
| [爱校路樱花段](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=cherry#siping) | [朋园](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=朋园#jiading) |
| [![大礼堂](walk/siping-auditorium.jpg)](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=大礼堂#siping) | [![篮球场](walk/jiading-court.jpg)](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=篮球场%201#jiading) |
| [大礼堂](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=大礼堂#siping) | [篮球场](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=篮球场%201#jiading) |

四平路正门内的毛像保留原方柱，占位体没有套用试模尺寸。[试模依据、轮廓偏差与版本校验](monument.md)记录了本轮对照结果。

### 从教学楼开始

[教学北楼](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=room#siping)和[安楼](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=room#jiading)可直接进入教室。点「去哪里」找到「观察细节」，可直接到黑板前，或站到讲台旁看桌椅。

| 教学北楼 · Blender 渲染 | 安楼 · Blender 渲染 |
| --- | --- |
| [![四平路教室渲染图](previews/siping-interior.jpg)](previews/siping-interior.jpg) | [![嘉定教室渲染图](previews/jiading-interior.jpg)](previews/jiading-interior.jpg) |

### 实时场景与操作

进入教室后，从后排出发，沿中间过道走向讲台，或从后门进入楼道。沿楼道走到尽头可以上楼。要去室外，在一层门厅向两侧的外门走。也可以直接打开地图，选择楼外入口或校园地标。

| 四平路 · 教学北楼 | 嘉定 · 安楼 |
| --- | --- |
| [![教学北楼教室](walk/siping-room.jpg)](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=room#siping) | [![安楼教室](walk/jiading-room.jpg)](https://nilesthump.github.io/tongji-university/walk.html?v=grounds1&start=room#jiading) |
| [下载教学北楼四层室内 GLB](models/siping-interior.glb) | [下载安楼四层室内 GLB](models/jiading-interior.glb) |

- **手机**　拖动左下角摇杆走动，滑动画面转头。靠近座位时点「坐下」或「起立」。点小地图选地点或切换校区。
- **电脑**　WASD 行走，Shift 加速，拖动鼠标或按方向键观察，L 锁定鼠标，Esc 释放。E 坐下或起立，M 打开地图，R 回起点。
- **可进楼范围**　四平路教学北楼和教学南楼。嘉定安、博、诚、复、华、德、迩、广楼及场景中的教学楼东翼。复楼有两个主翼。其余建筑和架空连廊目前只展示外观。
- **比例与依据**　1 单位代表 1 米。站立视高 1.63 米，坐姿视高 1.17 米，桌高 0.75 米，座高 0.445 米。楼内用走廊、门厅、两跑楼梯、分列课桌和独立课桌等组合出不同布置。共有 616 间示意教室，M 开头的门牌是模型编号。数量、平面位置、配色和家具布置含估计值，不能当作实测记录。详见[室内照片、采购数据和尺寸说明](walk/sources.md)。

教学北楼与安楼另有独立 GLB，包含外墙、四层、楼梯、教室、家具、标牌和两台相机。导入 Blender 后切到材质预览，从相机列表选择「教室 M113」「教室 M107」或「走廊」。使用各自的楼栋局部坐标，楼栋根节点的 extras 提供在校园模型中的位置与角度。网页按距离生成室内空间，浏览时加载当前校区的室外 GLB、步行数据和共用材质，按需生成可进入的教室。发布的室内模型使用 Draco 压缩，需要支持此扩展的查看器。无 Draco 支持时可按下文解码。

### 走近看

| 四平路校区 | 嘉定校区 |
| --- | --- |
| ![双屏与白板](walk/siping-board.jpg) | ![绿板与卷幕](walk/jiading-board.jpg) |
| ![分体桌椅与侧窗](walk/siping-seats.jpg) | ![钢架座椅与灯具](walk/jiading-seats.jpg) |
| ![走廊](walk/siping-hall.jpg) | ![楼梯与扶手](walk/jiading-stairs.jpg) |
| ![教学北楼花窗与门厅](walk/siping-entry.jpg) | ![安楼门厅](walk/jiading-entry.jpg) |
| ![四平路图书馆外立面](walk/siping-library.jpg) | ![嘉定图书馆外立面](walk/jiading-library.jpg) |
| ![四平路正门](walk/siping-gate.jpg) | ![嘉定校名石](walk/jiading-stone.jpg) |

上述视角取自漫游软件渲染器。步行时近处的建筑、铺装和树木会替换鸟瞰中的简化模型。WebGL 支持法线、粗糙度和实时阴影，软件渲染器在静止时计算投影和接触阴影。[12 组表面材质及授权](walk/materials.md)按米铺贴，复用到木饰面、清水砖、石材、水磨石、树干和路面。

## 鸟瞰与室外模型

四平路和嘉定各有一份可独立打开的 GLB。两份模型根据校园总平面图手工定位，用航拍和建筑资料调整楼群、屋顶与立面。鸟瞰中四平路有 22 个地标，嘉定有 18 个。步行地图还可搜索单体楼宇、球场和教学楼入口，合计可选 337 个到达点。

| 校区 | 下载 GLB | 航拍与总平面图 | 建筑组成体 | 三角面 |
| --- | --- | --- | ---: | ---: |
| 四平路 | [siping.glb](https://raw.githubusercontent.com/nilesthump/tongji-university/main/models/siping.glb) | [四平路建模依据](sources-siping.md) | 268 | 243,727 |
| 嘉定 | [jiading.glb](https://raw.githubusercontent.com/nilesthump/tongji-university/main/models/jiading.glb) | [嘉定建模依据](sources-jiading.md) | 198 | 268,775 |

组成体指逐段建模的建筑体块。例如图书馆的裙房与塔楼分别计入，同一建筑可以含多个体块。数量不代表实际楼栋数。

### 室外覆盖与精度

| 校区 | 道路、步道及桥面中心线 | 其中桥面 | 运动场地 | 树木 | 灌木组 | 步行到达点 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 四平路 | 215 | 9 | 29 | 1,805 | 3,708 | 227 |
| 嘉定 | 179 | 14 | 16 | 2,169 | 7,474 | 110 |

这些数字统计模型内的对象。每条折线算一条中心线，实际一条路可能由多段拼成。球场序号只用于在模型中区分场地。未能确认正式名称的楼宇用建筑组团和编号标识。

网页在靠近建筑时按楼体轮廓添加立面、窗框、遮阳构件、门廊、阳台、空调机及短步道。除专门细化的建筑外，同类外墙复用参数化样式。独立室外 GLB 用于鸟瞰，近景立面、花坛、路灯、细枝树叶、球网等由漫游网页另行生成。以上细节含视觉估计，不能逐项保证位置和形状与现场一致。

## 四平路校区

从四平路正门沿林荫道望向图书馆，双塔前的草坪两侧是教学南楼和教学北楼。主区以南是南区运动场，东区隔四平路相望。彰武路和铁岭路片区单独显示，中间留白为模型省略的校外街区。

[![四平路全景，含主区、东区、南区和彰武路片区](previews/siping.jpg)](previews/siping.jpg)

[![四平路校区图书馆双塔、主轴和教学楼近景](previews/siping-detail.jpg)](previews/siping-detail.jpg)

## 嘉定校区

从曹安公路校门进入，沿中轴线可辨认出中央留有圆孔的教学楼连廊。图书馆位于湖边，艺嘉楼靠近湖的另一端。向北可见体育中心与成排的学生公寓。

[![嘉定校区鸟瞰，涵盖前区、河湖、教学区、体育区与生活区](previews/jiading.jpg)](previews/jiading.jpg)

[![嘉定图书馆、同心楼和教学连廊近景](previews/jiading-detail.jpg)](previews/jiading-detail.jpg)

## 鸟瞰操作

- **直接打开**　[下载整个学校项目](https://github.com/nilesthump/tongji-university/archive/refs/heads/main.zip)并解压，在浏览器中打开 `index.html`。选择校区后点击「打开本地 GLB」，选择 `models` 下的同名模型。桌面浏览器支持 WebGL 2 时可进入三维视图。
- **本地服务**　在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，打开 [四平路](http://127.0.0.1:8000/index.html#siping) 或 [嘉定](http://127.0.0.1:8000/index.html#jiading)。切换校区时自动读取模型。
- **Blender**　在「文件 → 导入 → glTF 2.0」中选择 GLB，切换到材质预览。楼群按中文名称分组，部分配套建筑共用一个节点。材质使用顶点色，不依赖外部贴图。
- **手机**　可在支持 WebGL 2 的浏览器里使用单文件版。单指拖动旋转，双指缩放或平移。无法启用三维视图时可切换全景和近景渲染图。

| 操作 | 桌面端 |
| --- | --- |
| 旋转、平移、缩放 | 左键拖动、右键拖动、滚轮 |
| 查看某处 | 「定位地标」或打开「标注」后点击名称 |
| 按图层检查 | 「图层」可切换建筑、路面标线、树木、道路与铺装、运动场、水系和地面 |
| 切换视角 | 点击俯视按钮切换轴测与俯视，点击指北针朝北，按 Home 复位 |

## 本地运行与验证

在学校仓库根目录启动静态 HTTP 服务，打开 [第一人称漫游](http://127.0.0.1:8000/walk.html?v=grounds1#siping)。请用 HTTP 打开 ES 模块。网页附带 Three.js 和 CPU 光栅渲染器，无需安装前端运行时或访问第三方 CDN。浏览器不支持 WebGL 2 时移动过程中会降低渲染分辨率，静止后自动细化。单文件离线导出包含鸟瞰，步行模式由完整仓库或在线站点提供。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

用 Node 24 运行步行校验。检查校门到中轴、人行桥、球场及可进入教学楼的出入口、每间教室的前后门、座位碰撞、中间过道、上下楼、目的地和边界。

```sh
node walk/verify.mjs
```

要重新生成两栋独立室内 GLB，请安装 Noto Sans CJK SC 字体。导出脚本支持用环境变量 `TONGJI_FONT` 指定字体文件。

```sh
npm install --no-save --package-lock=false @napi-rs/canvas@1.2.1
node walk/export-interiors.mjs
```

前一步得到不依赖压缩扩展的 GLB。以下可选命令把它压缩成发布版。已有发布版时可跳过压缩，直接运行解码命令，输出独立的 `models/*-decoded.glb`。

```sh
npm install --no-save --package-lock=false @napi-rs/canvas@1.2.1 @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1 draco3dgltf@1.5.9
node walk/compress-interiors.mjs
node walk/compress-interiors.mjs --decode
```

用支持 OpenImageDenoise 的 Blender 4.3 渲染以上解码文件。渲染脚本另加窗外的校园建筑、树木和灯光，网页直接使用实时光照。

```sh
blender -b -P walk/render-interiors.py -- siping-decoded 1536 16
blender -b -P walk/render-interiors.py -- jiading-decoded 1536 16
```

如需重建浏览器端的 [Three.js 模块](walk/THREE-LICENSE.txt)，运行以下命令。

```sh
npm install --no-save --package-lock=false three@0.180.0 esbuild@0.28.2
npx esbuild walk/vendor-entry.mjs --bundle --format=esm --minify --legal-comments=inline --outfile=walk/three.module.js
sed -i 's/[[:blank:]]*$//' walk/three.module.js
```

## 修改和导出

`siping.py` 和 `jiading.py` 存放各自校区的位置、轮廓、高度及地标。`campus.py` 生成建筑、场地、道路与植被，并将节点、材质、图层和地标写入 glTF 2.0。以下命令在 Python 3.12 环境测试。

```sh
python -m pip install -r requirements.txt
python build.py
python walk/export.py
python verify.py
```

只改一个校区可运行 `python build.py --campus siping` 或 `python build.py --campus jiading`。如需更新效果图，以下命令用 Blender 4.3 的 Cycles 从实际 GLB 渲染。

```sh
blender -b -P render.py -- siping 1960
blender -b -P render.py -- siping 1580 detail
blender -b -P render.py -- jiading 1960
blender -b -P render.py -- jiading 1580 detail
```

将两个模型和四张效果图嵌入同一个离线 HTML 后，双击即可切换校区。校验脚本会比对内嵌数据与 GLB 原文件、检查网格索引、法线和地标范围。

```sh
python build.py --no-build --offline Tongji-Campuses.html
python verify.py Tongji-Campuses.html
```

## 精度与范围

这是非官方的校园展示模型，使用不同年份的公开资料，按局部平面坐标绘制。每单位约为 1 米，Y 轴向上。两校区各有自己的原点。模型元数据 `extras` 记录了比例、北向和地标坐标，节点的 `extras.layer` 可用于过滤图层。

没有原始多角度航测照片、地面控制点或完整竣工图。楼高、窗格、屋顶设备、支路与树位多为估算或程序化布置。四平路南区新宿舍和综合运动馆采用规划图外形，未核实竣工状态。嘉定省略嘉实广场等校外街区。教学楼内部采用估算布局，未包含地下设施和地势高差。请勿用于测绘、施工或导航。

参考照片和校园图仅提供原站链接。本页图片均由模型渲染。

[返回高校模型总仓](https://github.com/nilesthump/universities)
