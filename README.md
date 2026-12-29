# 同济大学 · 校园三维模型

[在线浏览四平路校区](https://nilesthump.github.io/tongji-university/#siping)　·　[在线浏览嘉定校区](https://nilesthump.github.io/tongji-university/#jiading)　·　[高校目录](https://nilesthump.github.io/universities/)

四平路和嘉定各有一份可独立打开的 GLB。两份模型根据校园总平面图手工定位，用航拍和建筑资料调整楼群、屋顶与立面。每个校区可定位 18 个地标。

| 校区 | 下载 GLB | 航拍与总平面图 | 建筑组成体 | 三角面 |
| --- | --- | --- | ---: | ---: |
| 四平路 | [siping.glb](https://raw.githubusercontent.com/nilesthump/tongji-university/main/models/siping.glb) | [四平路建模依据](sources-siping.md) | 247 | 160,006 |
| 嘉定 | [jiading.glb](https://raw.githubusercontent.com/nilesthump/tongji-university/main/models/jiading.glb) | [嘉定建模依据](sources-jiading.md) | 172 | 149,159 |

组成体指逐段建模的建筑体块。例如图书馆的裙房与塔楼分别计入，同一建筑可以含多个体块。数量不代表实际楼栋数。

## 四平路校区

从四平路正门沿林荫道望向图书馆，双塔前的草坪两侧是教学南楼和教学北楼。主区以南是南区运动场，东区隔四平路相望。彰武路片区单独显示，中间留白为模型省略的校外街区。

[![四平路全景，含主区、东区、南区和彰武路片区](previews/siping.jpg)](previews/siping.jpg)

[![四平路校区图书馆双塔、主轴和教学楼近景](previews/siping-detail.jpg)](previews/siping-detail.jpg)

## 嘉定校区

从曹安公路校门进入，沿中轴线可辨认出中央留有圆孔的教学楼连廊。图书馆位于湖边，艺嘉楼靠近湖的另一端。向北可见体育中心与成排的学生公寓。

[![嘉定校区鸟瞰，涵盖前区、河湖、教学区、体育区与生活区](previews/jiading.jpg)](previews/jiading.jpg)

[![嘉定图书馆、同心楼和教学连廊近景](previews/jiading-detail.jpg)](previews/jiading-detail.jpg)

## 打开与浏览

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

## 修改和导出

`siping.py` 和 `jiading.py` 存放各自校区的位置、轮廓、高度及地标。`campus.py` 生成建筑、场地、道路与植被，并将节点、材质、图层和地标写入 glTF 2.0。以下命令在 Python 3.12 环境测试。

```sh
python -m pip install -r requirements.txt
python build.py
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

没有原始多角度航测照片、地面控制点或完整竣工图。楼高、窗格、屋顶设备、支路与树位多为估算或程序化布置。四平路未覆盖铁岭路等外围宿舍，嘉定省略嘉实广场等校外街区。没有建模建筑内部、地下设施或地势高差。请勿用于测绘、施工或导航。

参考照片和校园图仅提供原站链接。本页的四张图由仓库内的模型渲染。

[返回高校模型总仓](https://github.com/nilesthump/universities)
