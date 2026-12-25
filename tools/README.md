# 怎么从原始数据重算出网页里的那几个文件

网页只读 `assets/d-*.js`。这些文件都是下面的脚本从公开数据生成的。
每一步都在一台两核、无显卡的 Linux 机器上跑得动；最慢的一步（旋转检验）约十分钟。

```
pip install numpy pandas pyarrow nibabel nilearn scipy fonttools brotli
```

## 一、果蝇（guoying.html、shu.html 的第二到第四节）

需要两份公开数据：

```bash
mkdir -p ~/fly && cd ~/fly
# 1) Shiu 等 2024 的连接矩阵（含 630 与 783 两个版本）
git clone --depth 1 https://github.com/philshiu/Drosophila_brain_model shiu
# 2) FlyWire 的神经元标注
git clone --depth 1 https://github.com/flyconnectome/flywire_annotations fwann
```

```bash
python3 tools/fly-prep.py          # → c630/c783 的 .ptr/.idx/.w（CSR）与 ids*.npy
python3 tools/fly-ann.py           # → ann.pkl（按连接矩阵的顺序重排过的标注表）
python3 tools/guoying.py ~/fly     # → assets/d-guoying.js、assets/d-guoying-xian.js、data/guoying-leixing.csv
```

`fly-prep.py` 和 `fly-ann.py` 里的路径常量 `S=` 指向上面 clone 的目录，按实际位置改一下。

### 模拟器

`tools/sim.c` 是网页里跑的那个模型，照 Shiu 等 2024 的方程写的。编译成 WebAssembly：

```bash
clang --target=wasm32 -O3 -ffast-math -nostdlib -Wl,--no-entry -Wl,--export-dynamic \
      -Wl,--initial-memory=1048576 -Wl,--max-memory=2147483648 -Wl,--export-memory \
      -o sim.wasm tools/sim.c
python3 -c "import base64;open('assets/sim-wasm.js','w').write('window.SIMWASM=\"'+base64.b64encode(open('sim.wasm','rb').read()).decode()+'\";')"
```

### 和原作者的结果对一遍

`tools/wasm-duibi.js` 用 Node 跑同一个 wasm，刺激用原作者 example.ipynb 里那组糖味神经元，
630 版连接矩阵，30 次，和 `shiu/results/example/sugarR.parquet` 逐细胞比：

```bash
node --max-old-space-size=3000 tools/wasm-duibi.js
# 逐细胞发放率相关 0.9998；MN9 本实现 92.8 Hz，原作者 93.3 Hz
```

## 二、人脑皮层（piceng.html、shu.html 的第五节）

```bash
mkdir -p ~/ctx && cd ~/ctx
git clone --depth 1 https://github.com/PennLINC/S-A_ArchetypalAxis sa
git clone --depth 1 https://github.com/netneurolab/hansen_receptors hansen   # 只需 data/PET_nifti_images
git clone --depth 1 https://github.com/MICA-MNI/ENIGMA enigma
```

```bash
cp tools/ctx-cols.json ~/ctx/cols.json
python3 tools/ctx-build.py      # PET 体积 → fsaverage5 曲面；fsLR 图 → fsaverage5。出 raw.npz
python3 tools/ctx-enigma.py     # 解析 ENIGMA 的效应量表。出 dis.json
python3 tools/ctx-pair.py       # 68 块脑区取平均，两两相关 + 10,000 次旋转检验。出 pair.json、lab.npy（约 10 分钟）
python3 tools/piceng.py ~/ctx   # → assets/d-piceng.js、data/piceng-xiangguan.csv
```

旋转检验的做法：把每块脑区的中心投到球面上，随机转一个三维旋转（左右半球各自转，
右半球用镜像后的同一个旋转），用匈牙利算法把转后的中心配回原来的分区，
算一次相关。转 10,000 次，看真实相关排在什么位置。

## 三、疆域图与数

```bash
python3 tools/jiangyu.py                      # 读 data/faxian/*.txt → assets/d-jiangyu.js、data/faxian.csv
python3 tools/shu.py ~/fly ~/ctx              # → assets/d-shu.js
```

`jiangyu.py` 的排版：先按（时间量级、空间量级）放点，再用一个很弱的斥力把重叠的点推开
（1.4 万步，每步限幅），同时用一个弹簧把点拉回真值附近。跑完会打印偏离真值的中位数和最大值。
底图是发现密度的高斯场，等高线用移动方块法提取，网格四周补零保证闭合。

## 四、字体

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/notofonts/noto-cjk nc
cd nc && git sparse-checkout set Serif/SubsetOTF/SC Sans/SubsetOTF/SC && cd ..
# 把全站用到的字收集成一个文件，再裁剪
pyftsubset nc/Sans/SubsetOTF/SC/NotoSansSC-Regular.otf --text-file=用字.txt \
           --flavor=woff2 --layout-features='*' --output-file=assets/fonts/sans-400.woff2
```
