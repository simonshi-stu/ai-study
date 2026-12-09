# 华为 AI 机考知识卡 · Huawei AI Exam Notes

> A free study site built from **639 multiple-choice questions** in 32 Huawei AI-track campus recruitment exams (Aug–Dec 2026). The questions are distilled into **137 knowledge cards** with diagrams, formulas, worked examples and common pitfalls, plus an in-browser quiz with confidence tagging and a review queue. Content is in Chinese.

**在线使用：<https://simonshi-stu.github.io/huawei-ai-exam-notes/>**（打开即用，不用注册，手机也能看）

## 这是什么

收集了华为 AI 方向校招机考 **2026-08-05 至 2026-12-04 共 32 场（其中 13 场为模拟卷）、639 道选择题**，按考点归纳成 **137 张知识卡**。题目只是入口，重点是把背后的知识点讲清楚：

- **一句话结论**：先知道结论是什么
- **图解**：曲线、分布、网络结构画出来看
- **公式与手算**：带一个能心算验证的小例子，算到最终数值
- **常见错误说法**：真题里的错误选项和经典易错点，逐条说明错在哪
- **常见考法、延伸问题、自测题**：往下多问一层，并附带折叠答案
- **本卡覆盖的真题**：考到这张卡的每道题都有逐选项判断和理由

9 个分类：线性代数（12 张）、概率统计（18）、数值计算（14）、优化方法（3）、经典机器学习（24）、模型评估（8）、深度学习基础（15）、网络结构（12）、大模型与工程（31）。

## 网站功能

| 功能 | 说明 |
|---|---|
| 知识卡 | 按分类浏览，卡内有目录；公式、图、表格在手机上也能正常显示 |
| 按场次 | 每场 20 题的完整列表，含答案、逐选项解析、所属知识卡；有争议和中等把握的题有醒目标记和说明 |
| 刷题 | 一次一题，提交后才显示答案；可按场次、分类、知识卡、做题状态出题，支持键盘操作 |
| 把握度标记 | 提交前可选「确定 / 不太确定 / 蒙的」，也可以点「不会」直接看解析；蒙对的题会单独记为「侥幸对」 |
| 复习队列 | 答错、不会、侥幸对的题自动进入待复习，可以一键只刷这些题；错过的题要连续两次确定答对才算掌握 |
| 学习记录 | 总进度、真正掌握的比例、每日目标、连续天数、各分类掌握情况、最薄弱的知识卡 |
| 全站搜索 | 按卡片标题、标签、题干搜 |

**推荐用法**

1. 选一场题，在「刷题」里做一遍，每题老实标把握度。
2. 做完只看答错、不会、蒙对的题，点进对应的知识卡把那一张读透。
3. 隔一两天，在刷题页把「状态」选成「待复习」，只刷这些题，直到它们变成「已掌握」。

作答记录只保存在你自己的浏览器里（localStorage），不会上传到任何地方。换设备或清理浏览器数据前，请在「学习记录」页点「导出记录」，到新设备上再「导入」。

## 本地部署

这个仓库就是构建好的完整网站（纯 HTML、CSS、JS，没有后端，公式字体和图表库都已打包，不依赖外网）。下载下来就能离线用，两种方式任选：

**方式一：直接打开文件（最简单）**

在仓库页面点 **Code → Download ZIP**，解压后双击 `index.html`。

**方式二：用本地静态服务器（推荐，体验与线上一致）**

```bash
git clone https://github.com/simonshi-stu/huawei-ai-exam-notes.git
cd huawei-ai-exam-notes
npx --yes http-server -p 8080 -c-1
```

然后浏览器打开 <http://localhost:8080/>。需要先装 [Node.js](https://nodejs.org/)。装了 Python 的话也可以用：

```bash
python -m http.server 8080
```

两种方式的作答记录都只存在本机浏览器，并且与线上网站的记录互不相通（可以用导出 / 导入搬过去）。

> 说明：本仓库只包含构建产物。生成网站用的知识卡 Markdown 源文件和构建脚本暂未公开。

## 内容来源与可信度

- **题目**：整理自公开的备考题集网站上的华为 AI 方向机考回忆题。
- **答案与讲解**：由 AI 独立做题、写卡并画图，经过自动校验和人工抽检，**不是官方答案**。原题集网站提供的参考答案本身也不保证正确。
- **标记**：答案存在不同理解的题标为「有争议」（共 10 道），判断把握一般的标为「中等把握」（共 13 道），都附有说明。
- 发现错误、讲得不清楚或者图画得不对，欢迎 [提 issue](https://github.com/simonshi-stu/huawei-ai-exam-notes/issues)，写清楚是哪张卡或哪道题（页面上的题号如 `P0278-q01`）。

## 目录结构

```
index.html            首页
search.html           全站搜索
q1/                   机考知识卡栏目
  index.html          栏目总览
  category/           9 个分类页
  cards/              137 张知识卡（cards/assets/ 下是配图）
  papers/             32 场题目页
  quiz.html           刷题
  stats.html          学习记录
ai-apps/              AI 应用栏目（建设中）
assets/               样式、脚本、KaTeX 字体、mermaid、搜索索引
```

## 如何贡献

- **纠错**：答案、解析、公式、图有问题，提 issue 说明位置和理由。
- **补图或补讲解**：哪个知识点读完还是不懂，或者你有更好的画法，也欢迎在 issue 里描述或附图。

## 许可 / License

- **讲解内容**（知识卡文字、讲解、图解与配图、逐选项解析、自测题）采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)：可以转载和改编，但要署名 simonshi-stu、不能商用、改编后以同样方式共享。
- **网站代码**（HTML 模板、样式和脚本）采用 MIT 许可。
- **题目原文**（题干和选项）不在以上两个许可范围内，版权归原出处，仅作学习引用。

The explanatory content (cards, explanations, diagrams) is licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/); the website code is MIT. The original exam questions are not covered by either license and remain the property of their original authors. See [LICENSE](LICENSE).

## 版权与免责声明

题目版权归原作者及原发布方所有，本站仅为个人学习整理，供学习交流使用，不得用于商业用途。如有侵权，请通过 [issue](https://github.com/simonshi-stu/huawei-ai-exam-notes/issues) 联系，会尽快删除相关内容。

本站与华为公司无任何关联。
