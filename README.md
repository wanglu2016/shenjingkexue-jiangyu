# 神经科学疆域图

四百零二个发现，不按年代排，按它管的事有多大、持续多久，摆在一张图上。另外三页，都在浏览器里现算：
一只果蝇的整个脑子、人脑皮层的四十二张真图、四个经典实验的方程。

**在线体验：https://wanglu2016.github.io/shenjingkexue-jiangyu/**

![疆域图](assets/preview.jpg)

## 五页

| 页 | 是什么 |
|---|---|
| [疆域](https://wanglu2016.github.io/shenjingkexue-jiangyu/) | 402 个发现摆在“空间量级 × 时间量级”的平面上，418 条“从谁来”的连线，12 个族。可缩放、可按年代回放、可搜。 |
| [果蝇全脑](https://wanglu2016.github.io/shenjingkexue-jiangyu/guoying.html) | FlyWire 的真实接线：138,639 个神经元、4,916,231 条连接，载进浏览器，用 2.7 KB 的 WebAssembly 现场点火。尝糖、看见东西撞来、触角被碰……还能把任何一类细胞静默掉再跑一次。 |
| [人脑皮层](https://wanglu2016.github.io/shenjingkexue-jiangyu/piceng.html) | 42 张图摊在同一张皮层上：髓鞘、细胞层次、19 种受体、从猴到人的扩张、12 种病。任选两张，当场算相关，并用一万次球面旋转检验。 |
| [电极下](https://wanglu2016.github.io/shenjingkexue-jiangyu/dianji.html) | 四个经典实验的方程，在你的机器上解：霍奇金-赫胥黎的动作电位、中心-周边与方位细胞、网格细胞、多巴胺的预期误差。 |
| [数](https://wanglu2016.github.io/shenjingkexue-jiangyu/shu.html) | 五件从上面这些数据里算出来的事。 |

## 几个值得一看的地方

- **给果蝇尝一口糖**，看 MN9（伸出口器那块肌肉的运动神经元）响到 40 Hz；换成苦味，它一声不出。
- **让一个黑影朝右眼撞过来**，巨纤维 DNp01 响到 128 Hz——这是果蝇弹射起飞的那根线。把它静默掉再跑一次，看下游少了什么。
- **把髓鞘图和“感觉到联想的长轴”叠起来**：r = −0.80，旋转检验 p = 0.002。再试试抑郁症和 μ 阿片受体。
- **把注入电流调到 6 µA 以下**，动作电位就起不来了；把钠通道堵到三成以下，也起不来。
- **多巴胺练二十来次**，它的峰从果汁挪到提示音上；临时不给果汁，它在该来的那一刻掉到 −1。

## 这个模拟靠得住吗

果蝇那一页用的是 Shiu 等 2024 发表的模型。我用 C 重写并编译成 WebAssembly，拿原作者公开的结果逐细胞核对过：
同一组糖味刺激、同样 30 次，127,400 个神经元的发放率相关 **0.9998**；口器运动神经元 MN9 本实现 92.8 Hz，原作者 93.3 Hz，
差别只是随机数不同。为了放进网页，只保留突触数 3 个以上的连接（占全部突触的 76%），和全部连接相比发放率相关 0.998。
核对脚本在 [`tools/wasm-duibi.js`](tools/wasm-duibi.js)。

它的限度也写在页面上：没有适应、没有神经调质、没有可塑性。刺激调大一点，整个触角叶会烧成一片，真果蝇不会这样。

## 离线使用

[下载离线包](https://github.com/wanglu2016/shenjingkexue-jiangyu/raw/main/download/shenjingkexue-jiangyu-site.zip)（约 14 MB），解压后双击 `index.html` 即可，不需要联网、不需要服务器。

## 自己重算

所有把原始数据变成网页里那几个文件的脚本都在 [`tools/`](tools/)，每个脚本开头写了输入从哪来、怎么跑。
完整步骤见 [`tools/README.md`](tools/README.md)。最慢的一步（一万次球面旋转检验）约十分钟，两核机器跑得动。

```
data/faxian/*.txt          402 条发现的底本，一行一条，可以直接改
data/tuceng.txt            42 张皮层图的说明
data/guoying-ciji.json     果蝇的 10 组刺激怎么选细胞
data/faxian.csv            导出的发现表
data/piceng-xiangguan.csv  861 对皮层图的相关与旋转检验 p 值
data/guoying-leixing.csv   果蝇的细胞类型表
tools/sim.c                网页里跑的那个模型，70 行 C
```

## 数据来源与许可

| 数据 | 来源 | 许可 |
|---|---|---|
| 果蝇接线与标注 | FlyWire v783（Dorkenwald 等 2024；Schlegel 等 2024；Matsliah 等 2024；底层电镜 Zheng、Lauritzen 等 2018） | CC BY-NC 4.0 |
| 果蝇模型 | Shiu 等，*Nature* 634:210 (2024)，[原代码](https://github.com/philshiu/Drosophila_brain_model) MIT | MIT |
| 皮层基础图 | Sydnor 等 2021 整理（HCP、BigBrain、艾伦人脑图谱、PNC、Neurosynth 等） | 见各原作者 |
| 19 张受体 PET | Hansen 等，*Nat Neurosci* 25:1569 (2022) | **CC BY-NC-SA 4.0** |
| 12 张疾病图 | ENIGMA 联盟，经 ENIGMA Toolbox | BSD-3 / 各原论文 |
| 标准曲面 | FreeSurfer fsaverage5 | FreeSurfer 许可 |
| 字体 | Noto Serif SC / Noto Sans SC 子集 | SIL OFL 1.1 |

本仓库自己写的文字按 CC BY 4.0，代码按 MIT，派生数据按上游许可（其中受体部分为 CC BY-NC-SA 4.0，
果蝇部分限非商业使用）。详见 [LICENSE](LICENSE) 与[关于页](https://wanglu2016.github.io/shenjingkexue-jiangyu/guanyu.html)。

## 注意

- 疆域图上的“量级”和“分量”是我估的，用来排座次，不能引用。
- 402 条不是客观清单，漏掉的一定比收进来的多。错了请[开 issue](https://github.com/wanglu2016/shenjingkexue-jiangyu/issues)，或者直接改 `data/faxian/` 里的那一行提 PR。
- 果蝇页要下载 10.8 MB 的接线文件（点了按钮才下），之后全部在本地算，不再联网。
- 需要支持 WebGL 和 DecompressionStream 的浏览器（2023 年以后的 Chrome、Safari、Firefox、Edge 都行）。

## 同一系列

“疆域图”系列的其余各册在 [github.com/wanglu2016](https://github.com/wanglu2016)。
