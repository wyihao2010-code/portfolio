(() => {
  const canvas = document.getElementById('disk-sunburst');
  const stageEl = document.getElementById('sunburst-stage');
  if (!canvas || !stageEl) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const TAU = Math.PI * 2;
  const HALF_PI = Math.PI / 2;
  const MAXD = 8;
  // 中心圆盘 + 3 层饱满主环 + 5 层精细外环（共 8 层嵌套光谱环）
  const RING_BOUNDS = [0, 0.22, 0.39, 0.54, 0.67, 0.74, 0.80, 0.86, 0.92, 0.98];
  const DRILL_DURATION = 750;
  const REBALANCE_DURATION = 320;
  const BOUNCE_DURATION = 340;
  const PANEL_FADE_MS = 90;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => reducedMotionQuery.matches;

  const clamp = x => Math.max(0, Math.min(1, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const easeInOutQuad = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function rad(depth) {
    if (depth === 0) return [0, RING_BOUNDS[1]];
    const d = Math.min(depth, MAXD);
    return [RING_BOUNDS[d], RING_BOUNDS[d + 1]];
  }

  // 演示用目录树原始定义（单位：GB，纯网页演示数据，不读取真实磁盘）
  // 在保留高识别度真实目录的基础上，向下延展多层子目录并补齐「…较小的文件」余项，以充分呈现 8 层光谱环层次
  const SUB_LABELS = {
    cache: ['索引分片', '中间编译产物', '预编译头文件', '符号表归档', '快照缓存', '增量构建层'],
    media: ['母版工程', '代理剪辑素材', '调色 LUT 与缓存', '音频分轨', '渲染预览帧', '备用机位素材'],
    model: ['量化权重分片', '词表与配置文件', '推理 KV 缓存', '微调检查点', '评测基准样本'],
    app: ['Frameworks 组件', '语言与资源包', '插件扩展', '内置运行库', '本地文档与图标'],
    generic: ['核心子目录', '历史归档', '数据分片', '资源包', '配置与日志', '本地缓存']
  };

  function createSeededRandom(seedInit) {
    let s = seedInit % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function makeVolumeDefinitions() {
    return {
      macintosh: {
        id: 'macintosh',
        name: 'Macintosh HD',
        isDirectory: true,
        seed: 11,
        children: [
          {
            id: 'macintosh/users',
            name: '用户（Users）',
            isDirectory: true,
            kind: 'generic',
            children: [
              {
                id: 'macintosh/users/dev',
                name: '开发与构建缓存',
                isDirectory: true,
                kind: 'cache',
                children: [
                  {
                    id: 'macintosh/users/dev/derived',
                    name: 'Xcode DerivedData',
                    isDirectory: true,
                    kind: 'cache',
                    children: [
                      {
                        id: 'macintosh/users/dev/derived/clipstash',
                        name: 'ClipStash-BuildCache',
                        isDirectory: true,
                        kind: 'cache',
                        expandTarget: 18.4,
                        expandDepth: 3
                      },
                      {
                        id: 'macintosh/users/dev/derived/voicememory',
                        name: 'VoiceMemory-Index',
                        isDirectory: true,
                        kind: 'cache',
                        expandTarget: 14.2,
                        expandDepth: 3
                      },
                      {
                        id: 'macintosh/users/dev/derived/simulators',
                        name: 'iOS 模拟器运行时',
                        isDirectory: true,
                        kind: 'app',
                        expandTarget: 12.6,
                        expandDepth: 2
                      }
                    ]
                  },
                  {
                    id: 'macintosh/users/dev/models',
                    name: '本地 AI 模型缓存',
                    isDirectory: true,
                    kind: 'model',
                    children: [
                      { id: 'macintosh/users/dev/models/whisper', name: 'Whisper-Large-v3.bin', isDirectory: false, gb: 16.8 },
                      { id: 'macintosh/users/dev/models/embeddings', name: 'Embedding-Weights.gguf', isDirectory: false, gb: 11.4 },
                      {
                        id: 'macintosh/users/dev/models/hf',
                        name: 'HuggingFace Hub',
                        isDirectory: true,
                        kind: 'model',
                        expandTarget: 9.6,
                        expandDepth: 3
                      }
                    ]
                  },
                  {
                    id: 'macintosh/users/dev/npm',
                    name: 'node_modules 与包缓存',
                    isDirectory: true,
                    kind: 'cache',
                    expandTarget: 15.2,
                    expandDepth: 3
                  }
                ]
              },
              {
                id: 'macintosh/users/media',
                name: '影片与素材库',
                isDirectory: true,
                kind: 'media',
                children: [
                  {
                    id: 'macintosh/users/media/recordings',
                    name: '屏幕录制与剪辑工程',
                    isDirectory: true,
                    kind: 'media',
                    children: [
                      { id: 'macintosh/users/media/recordings/demo4k', name: 'ClipStash_演示_4K.mov', isDirectory: false, gb: 24.5 },
                      { id: 'macintosh/users/media/recordings/raw', name: '未压缩 ProRes 素材.mov', isDirectory: false, gb: 19.3 },
                      {
                        id: 'macintosh/users/media/recordings/proxy',
                        name: '剪辑代理与渲染缓存',
                        isDirectory: true,
                        kind: 'media',
                        expandTarget: 11.2,
                        expandDepth: 3
                      }
                    ]
                  },
                  {
                    id: 'macintosh/users/media/photos',
                    name: '照片图库本地副本',
                    isDirectory: true,
                    kind: 'media',
                    expandTarget: 26.8,
                    expandDepth: 3
                  },
                  { id: 'macintosh/users/media/exports', name: '旧版导出成片.mp4', isDirectory: false, gb: 9.4 }
                ]
              },
              {
                id: 'macintosh/users/downloads',
                name: '下载（Downloads）',
                isDirectory: true,
                kind: 'generic',
                children: [
                  { id: 'macintosh/users/downloads/dmg', name: '历史安装包集合.dmg', isDirectory: false, gb: 14.6 },
                  { id: 'macintosh/users/downloads/archive', name: '设计素材归档.zip', isDirectory: false, gb: 11.8 },
                  {
                    id: 'macintosh/users/downloads/pdf',
                    name: '行业研报与电子书',
                    isDirectory: true,
                    kind: 'generic',
                    expandTarget: 5.8,
                    expandDepth: 2
                  }
                ]
              }
            ]
          },
          {
            id: 'macintosh/apps',
            name: '应用程序',
            isDirectory: true,
            kind: 'app',
            children: [
              {
                id: 'macintosh/apps/xcode',
                name: 'Xcode.app',
                isDirectory: true,
                kind: 'app',
                expandTarget: 34.2,
                expandDepth: 4
              },
              {
                id: 'macintosh/apps/creative',
                name: '剪辑与设计套件',
                isDirectory: true,
                kind: 'app',
                expandTarget: 22.4,
                expandDepth: 3
              },
              {
                id: 'macintosh/apps/tools',
                name: '日常效率工具',
                isDirectory: true,
                kind: 'app',
                expandTarget: 11.8,
                expandDepth: 3
              }
            ]
          },
          {
            id: 'macintosh/library',
            name: '资源库与容器',
            isDirectory: true,
            kind: 'cache',
            children: [
              { id: 'macintosh/library/docker', name: '容器镜像卷.raw', isDirectory: false, gb: 28.6 },
              {
                id: 'macintosh/library/caches',
                name: '应用缓存与日志',
                isDirectory: true,
                kind: 'cache',
                expandTarget: 15.4,
                expandDepth: 3
              },
              {
                id: 'macintosh/library/audio',
                name: '音频插件与音源',
                isDirectory: true,
                kind: 'media',
                expandTarget: 9.2,
                expandDepth: 3
              }
            ]
          },
          {
            id: 'macintosh/system',
            name: '系统数据与快照',
            isDirectory: true,
            kind: 'generic',
            children: [
              {
                id: 'macintosh/system/snapshots',
                name: '本地时间机器快照',
                isDirectory: true,
                kind: 'cache',
                expandTarget: 16.4,
                expandDepth: 3
              },
              { id: 'macintosh/system/macos', name: 'macOS 系统镜像', isDirectory: false, gb: 10.4 }
            ]
          }
        ]
      },
      workspace: {
        id: 'workspace',
        name: '项目工作盘',
        isDirectory: true,
        seed: 29,
        children: [
          {
            id: 'workspace/video',
            name: '视频与动效工程',
            isDirectory: true,
            kind: 'media',
            children: [
              {
                id: 'workspace/video/remotion',
                name: 'Remotion 渲染缓存',
                isDirectory: true,
                kind: 'cache',
                children: [
                  {
                    id: 'workspace/video/remotion/frames',
                    name: '中间帧序列缓存',
                    isDirectory: true,
                    kind: 'media',
                    expandTarget: 22.8,
                    expandDepth: 3
                  },
                  { id: 'workspace/video/remotion/renders', name: '历史导出版本.mp4', isDirectory: false, gb: 16.4 }
                ]
              },
              {
                id: 'workspace/video/broll',
                name: '4K 空镜与音效库',
                isDirectory: true,
                kind: 'media',
                expandTarget: 28.2,
                expandDepth: 4
              }
            ]
          },
          {
            id: 'workspace/datasets',
            name: '研究语料与模型',
            isDirectory: true,
            kind: 'model',
            children: [
              {
                id: 'workspace/datasets/checkpoints',
                name: '实验模型权重归档',
                isDirectory: true,
                kind: 'model',
                expandTarget: 31.4,
                expandDepth: 4
              },
              {
                id: 'workspace/datasets/audio',
                name: '会议语音测试样本',
                isDirectory: true,
                kind: 'media',
                expandTarget: 24.6,
                expandDepth: 3
              },
              {
                id: 'workspace/datasets/logs',
                name: '评测日志与快照',
                isDirectory: true,
                kind: 'cache',
                expandTarget: 8.6,
                expandDepth: 3
              }
            ]
          },
          {
            id: 'workspace/backups',
            name: '阶段归档与备份',
            isDirectory: true,
            kind: 'generic',
            children: [
              { id: 'workspace/backups/q3', name: '2026-Q3 项目全量归档.tar', isDirectory: false, gb: 26.5 },
              {
                id: 'workspace/backups/assets',
                name: '旧版设计稿与导出',
                isDirectory: true,
                kind: 'media',
                expandTarget: 14.3,
                expandDepth: 3
              }
            ]
          },
          {
            id: 'workspace/temp',
            name: '临时导出与草稿',
            isDirectory: true,
            kind: 'cache',
            children: [
              {
                id: 'workspace/temp/preview',
                name: '高分辨率预览图包',
                isDirectory: true,
                kind: 'media',
                expandTarget: 8.4,
                expandDepth: 3
              },
              { id: 'workspace/temp/scratch', name: '待清理临时文件', isDirectory: false, gb: 5.2 }
            ]
          }
        ]
      }
    };
  }

  function hydrateVolume(def) {
    const rnd = createSeededRandom(def.seed || 7);

    function expandSynthetic(node, targetGB, remainDepth, absDepth, kind) {
      const labels = SUB_LABELS[kind] || SUB_LABELS.generic;
      const count = 3 + Math.floor(rnd() * 3); // 3~5 个子项
      const weights = Array.from({ length: count }, () => Math.pow(rnd(), 1.65) + 0.14);
      const sumW = weights.reduce((a, b) => a + b, 0);
      // 预留 4%~10% 给「…较小的文件」余项，体现真实磁盘扫描细节
      const keepRatio = remainDepth > 1 ? 0.91 + rnd() * 0.04 : 0.92 + rnd() * 0.05;
      const allocatable = targetGB * keepRatio;
      const children = [];

      weights
        .map((w, idx) => ({ w, idx }))
        .sort((a, b) => b.w - a.w)
        .forEach((item, rank) => {
          const share = Number(((allocatable * item.w) / sumW).toFixed(2));
          if (share < 0.06) return;
          const label = labels[(item.idx + absDepth) % labels.length];
          const canBeDir = remainDepth > 1 && absDepth < MAXD - 1 && share > 0.7 && rank < Math.max(2, count - 1);
          const childId = `${node.id}/sub-${absDepth}-${rank}`;
          if (canBeDir) {
            const subDir = {
              id: childId,
              name: `${label} ${rank + 1}`,
              isDirectory: true,
              kind,
              children: []
            };
            expandSynthetic(subDir, share, remainDepth - 1, absDepth + 1, kind);
            children.push(subDir);
          } else {
            const ext = kind === 'media' ? '.mov' : kind === 'model' ? '.bin' : kind === 'cache' ? '.cache' : '.dat';
            children.push({
              id: childId,
              name: `${label}_${rank + 1}${ext}`,
              isDirectory: false,
              gb: share
            });
          }
        });

      const used = children.reduce((acc, c) => acc + rawSize(c), 0);
      const rest = Number((targetGB - used).toFixed(2));
      if (rest > Math.max(0.05, targetGB * 0.015)) {
        children.push({
          id: `${node.id}/__minor__`,
          name: '…较小的文件',
          isDirectory: false,
          isMinor: true,
          gb: rest
        });
      }
      node.children = children;
    }

    function walkHydrate(node, parent, absDepth) {
      node.parent = parent;
      node.ad = absDepth;
      if (node.isDirectory) {
        if (node.expandTarget && (!node.children || node.children.length === 0)) {
          expandSynthetic(node, node.expandTarget, node.expandDepth || 2, absDepth + 1, node.kind || 'generic');
        }
        const children = node.children || [];
        children.forEach(c => walkHydrate(c, node, absDepth + 1));
        // 顶层与二级真实目录也补充少量「…较小的文件」，让环结构自然完整
        if (absDepth >= 1 && absDepth <= 2 && !children.some(c => c.isMinor)) {
          const sum = children.reduce((a, c) => a + rawSize(c), 0);
          const minorSize = Number((sum * (0.03 + rnd() * 0.025)).toFixed(2));
          if (minorSize >= 0.25) {
            const minor = {
              id: `${node.id}/__minor__`,
              name: '…较小的文件',
              isDirectory: false,
              isMinor: true,
              gb: minorSize,
              parent: node,
              ad: absDepth + 1
            };
            children.push(minor);
          }
        }
      }
    }

    function assignColors(node) {
      if (!node.parent) {
        node.hue = 38;
      }
      const children = [...(node.children || [])].sort((a, b) => {
        if (a.isMinor && !b.isMinor) return 1;
        if (!a.isMinor && b.isMinor) return -1;
        return rawSize(b) - rawSize(a);
      });
      const colored = children.filter(c => !c.isMinor);
      colored.forEach((child, i) => {
        if (!node.parent) {
          // 根的直接子节点：50° -> 295° 跨越暖金、翠绿、青蓝与靛紫，兼顾鲜活与高级感
          child.hue = 50 + (i / Math.max(1, colored.length - 1)) * 245;
        } else {
          // 子层继承父色相并在 ±18° 内柔和分散，切换层级时颜色恒定不跳变
          const spread = colored.length > 1 ? (i / (colored.length - 1) - 0.5) * 36 : 0;
          child.hue = ((node.hue + spread) % 360 + 360) % 360;
        }
        if (child.isDirectory) assignColors(child);
      });
      children.forEach(c => {
        if (c.isMinor) c.hue = 220;
      });
    }

    walkHydrate(def, null, 0);
    assignColors(def);
    return def;
  }

  function rawSize(node) {
    if (!node.isDirectory) return node.gb || 0;
    return (node.children || []).reduce((sum, child) => sum + rawSize(child), 0);
  }

  // 感知亮度校正：让暖黄/绿不刺眼、蓝/紫不发暗
  const SPECTRUM_L = [56, 59, 55, 57, 56, 56, 56];
  const SPECTRUM_S = [80, 82, 76, 78, 80, 80, 80];

  function baseColorMetrics(node) {
    if (node.isMinor) {
      return { h: 220, s: 6, l: 38 };
    }
    const h = ((node.hue % 360) + 360) % 360;
    const idx = Math.min(Math.floor(h / 60), 5);
    const t = (h - idx * 60) / 60;
    const baseL = lerp(SPECTRUM_L[idx], SPECTRUM_L[idx + 1], t);
    const baseS = lerp(SPECTRUM_S[idx], SPECTRUM_S[idx + 1], t);
    const depthLift = Math.min(Math.max(node.ad - 1, 0), 8) * 2.5;
    const sat = node.isDirectory ? baseS : Math.max(48, baseS - 14);
    const lig = Math.min(76, baseL + depthLift);
    return { h, s: sat, l: lig };
  }

  function colorForNode(node, lightnessDelta = 0) {
    if (!node.parent) {
      return lightnessDelta ? `hsl(38, 42%, ${66 + lightnessDelta}%)` : '#d2ae74';
    }
    const c = baseColorMetrics(node);
    const l = Math.min(86, Math.max(16, c.l + lightnessDelta));
    return `hsl(${c.h.toFixed(1)}, ${c.s.toFixed(1)}%, ${l.toFixed(1)}%)`;
  }

  function centerDiscFill(node, m, isHoveredCenter) {
    const hoverBoost = isHoveredCenter ? 5 : 0;
    if (!node.parent) {
      return `hsl(225, 11%, ${11 + hoverBoost}%)`;
    }
    const c = baseColorMetrics(node);
    const sat = lerp(c.s, 36, m);
    const lig = lerp(c.l, 17 + hoverBoost, m);
    return `hsl(${c.h.toFixed(1)}, ${sat.toFixed(1)}%, ${lig.toFixed(1)}%)`;
  }

  function centerTextAccent(node) {
    if (!node.parent) return '#f5ead6';
    const h = ((node.hue % 360) + 360) % 360;
    return `hsl(${h.toFixed(1)}, 86%, 72%)`;
  }

  function formatGBParts(gb) {
    if (gb >= 1) return { num: gb.toFixed(1), unit: 'GB' };
    const mb = gb * 1024;
    if (mb >= 1) return { num: mb >= 100 ? Math.round(mb).toString() : mb.toFixed(1), unit: 'MB' };
    return { num: Math.max(1, Math.round(gb * 1048576)).toString(), unit: 'KB' };
  }

  function formatGB(gb) {
    const p = formatGBParts(gb);
    return `${p.num} ${p.unit}`;
  }

  // 构建演示数据
  const rawDefs = makeVolumeDefinitions();
  const VOLUMES = {
    macintosh: hydrateVolume(rawDefs.macintosh),
    workspace: hydrateVolume(rawDefs.workspace)
  };

  // DOM 引用
  const breadcrumbsEl = document.getElementById('disk-breadcrumbs');
  const listPaneEl = document.querySelector('.disk-list-pane');
  const listHeadDotEl = document.getElementById('list-head-dot');
  const listTitleEl = document.getElementById('list-title');
  const listPreviewPillEl = document.getElementById('list-preview-pill');
  const listSummaryEl = document.getElementById('list-summary');
  const listEl = document.getElementById('disk-list');
  const noticeEl = document.getElementById('disk-notice');
  const undoBtn = document.getElementById('disk-undo-btn');
  const resetBtn = document.getElementById('disk-reset-btn');
  const collectorEl = document.getElementById('disk-collector');
  const collectorDrawerEl = document.getElementById('collector-drawer');
  const collectorDrawerCountEl = document.getElementById('collector-drawer-count');
  const collectorItemsEl = document.getElementById('collector-items');
  const collectorToggleEl = document.getElementById('collector-toggle');
  const collectorSummaryEl = document.getElementById('collector-summary');
  const collectorTrashBtn = document.getElementById('collector-trash-btn');
  const collectorClearBtn = document.getElementById('collector-clear-btn');

  // 应用状态
  let volumeKey = 'macintosh';
  let view = VOLUMES[volumeKey];
  let currentLayout = new Map();
  let transition = null; // { type: 'drill' | 'rebalance', ... }
  let bounceState = null; // { node, t0, dur }
  let hoveredNode = null;
  let hoverSource = null; // 'canvas' | 'list' | null
  let collected = new Map(); // id -> node
  let trashedIds = new Set();
  let undoBatches = [];
  let collectorExpanded = false;
  let noticeTimer = null;

  // 右侧列表 90ms 过渡状态
  let panelTargetNode = null;
  let panelIsPreview = false;
  let panelHighlightId = null;
  let panelFadeTimer = null;

  // Canvas 尺寸与绘制调度
  let W = 0;
  let Hh = 0;
  let cx = 0;
  let cy = 0;
  let R = 0;
  let dpr = 1;
  let rafId = 0;

  // Canvas Pointer 拖拽状态
  let pointerState = null; // { pointerId, startX, startY, node, active, overDrop }
  let dragGhostEl = null;

  function rootVolume() {
    return VOLUMES[volumeKey];
  }

  function showNotice(text) {
    noticeEl.textContent = text;
    if (noticeTimer) clearTimeout(noticeTimer);
    if (text) {
      noticeTimer = setTimeout(() => {
        noticeEl.textContent = '';
      }, 3600);
    }
  }

  function isExcluded(id, includeCollected = true) {
    if (trashedIds.has(id)) return true;
    if (includeCollected && collected.has(id)) return true;
    return false;
  }

  function activeSize(node, includeCollected = true) {
    if (!node || isExcluded(node.id, includeCollected)) return 0;
    if (!node.isDirectory) return node.gb || 0;
    return (node.children || []).reduce((sum, child) => sum + activeSize(child, includeCollected), 0);
  }

  function visibleChildren(node) {
    if (!node || !node.isDirectory) return [];
    return (node.children || [])
      .filter(child => !isExcluded(child.id, true) && activeSize(child, true) > 0)
      .sort((a, b) => {
        if (a.isMinor && !b.isMinor) return 1;
        if (!a.isMinor && b.isMinor) return -1;
        return activeSize(b, true) - activeSize(a, true);
      });
  }

  function isDescendantOrSelf(node, ancestor) {
    let cur = node;
    while (cur) {
      if (cur === ancestor) return true;
      cur = cur.parent;
    }
    return false;
  }

  function getPathNodes(node) {
    const res = [];
    let cur = node;
    while (cur) {
      res.unshift(cur);
      cur = cur.parent;
    }
    return res;
  }

  function findNodeById(root, id) {
    if (root.id === id) return root;
    if (!root.children) return null;
    for (const child of root.children) {
      const found = findNodeById(child, id);
      if (found) return found;
    }
    return null;
  }

  function ensureValidView() {
    while (view.parent && activeSize(view, true) <= 0) {
      view = view.parent;
    }
  }

  function computeLayout(rootNode) {
    const map = new Map();
    const totalRoot = activeSize(rootNode, true);
    map.set(rootNode, { a0: 0, a1: TAU, d: 0 });
    if (totalRoot <= 0) return map;

    function rec(node, a0, a1, depth) {
      map.set(node, { a0, a1, d: depth });
      if (depth >= MAXD || !node.isDirectory) return;
      const children = visibleChildren(node);
      const nodeTotal = activeSize(node, true);
      if (!children.length || nodeTotal <= 0) return;

      let cursor = a0;
      for (const child of children) {
        const size = activeSize(child, true);
        const span = ((a1 - a0) * size) / nodeTotal;
        if (span > 0.004) {
          rec(child, cursor, cursor + span, depth + 1);
        }
        cursor += span;
      }
    }

    rec(rootNode, 0, TAU, 0);
    return map;
  }

  // ---------- 绘制核心（融合 sunburst-drilldown.html 几何插值与中心圆盘排版） ----------
  function requestRender() {
    if (!rafId) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function traceSector(a0, a1, r0, r1) {
    ctx.beginPath();
    if (r0 <= 0.5 && a1 - a0 >= TAU - 0.002) {
      ctx.arc(cx, cy, r1, 0, TAU);
      ctx.closePath();
      return;
    }
    ctx.arc(cx, cy, r1, a0 - HALF_PI, a1 - HALF_PI);
    if (r0 <= 0.5) {
      ctx.lineTo(cx, cy);
    } else {
      ctx.arc(cx, cy, r0, a1 - HALF_PI, a0 - HALF_PI, true);
    }
    ctx.closePath();
  }

  function paintSector(a0, a1, r0, r1, alpha, fill, strokeWidth = 1.0) {
    if (a1 - a0 < 0.002 || alpha <= 0.003 || r1 <= r0) return;
    ctx.globalAlpha = alpha;
    traceSector(a0, a1, r0 * R, r1 * R);
    ctx.fillStyle = fill;
    ctx.fill();
    if (strokeWidth > 0) {
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    }
  }

  function truncateText(text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let lo = 0;
    let hi = text.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(text.slice(0, mid) + '…').width <= maxWidth) lo = mid;
      else hi = mid - 1;
    }
    return text.slice(0, Math.max(1, lo)) + '…';
  }

  function drawCenterCopy(baseNode, alpha, allowHoverOverride) {
    if (alpha <= 0.01) return;
    const innerR = RING_BOUNDS[1] * R;
    const maxTextW = innerR * 1.66;
    const isHoveringSub = allowHoverOverride && hoveredNode && hoveredNode !== baseNode;
    const displayNode = isHoveringSub ? hoveredNode : baseNode;
    const size = activeSize(displayNode, true);
    const parts = formatGBParts(size);
    const accent = isHoveringSub ? colorForNode(displayNode, 14) : centerTextAccent(baseNode);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 1. 顶部小提示（返回上级 / 根目录 / 占比）
    const topFs = Math.max(9.5, Math.min(11, innerR * 0.21));
    ctx.font = `500 ${topFs}px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif`;
    let topText = '';
    if (isHoveringSub) {
      const baseSize = activeSize(baseNode, true);
      const pct = baseSize > 0 ? Math.max(1, Math.round((size / baseSize) * 100)) : 0;
      topText = `占比 ${pct}%`;
    } else if (baseNode.parent) {
      topText = '← 返回上级';
    } else {
      topText = '根目录';
    }
    const isCenterHover = allowHoverOverride && hoveredNode === baseNode && Boolean(baseNode.parent);
    ctx.globalAlpha = alpha * (isCenterHover ? 0.95 : 0.62);
    ctx.fillStyle = isCenterHover ? '#ffffff' : 'rgba(255,255,255,0.88)';
    ctx.fillText(truncateText(topText, maxTextW), cx, cy - innerR * 0.44);

    // 2. 中央大字容量数值 + 单位
    const numFs = Math.max(14, Math.min(23, innerR * 0.42));
    const unitFs = Math.max(10, Math.min(12.5, innerR * 0.22));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = accent;
    ctx.font = `600 ${numFs}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
    const numW = ctx.measureText(parts.num).width;
    ctx.font = `500 ${unitFs}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
    const unitW = ctx.measureText(parts.unit).width;
    const gap = 3;
    const totalW = numW + gap + unitW;
    const startX = cx - totalW / 2;

    ctx.textAlign = 'left';
    ctx.font = `600 ${numFs}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
    ctx.fillText(parts.num, startX, cy - innerR * 0.02);
    ctx.globalAlpha = alpha * 0.78;
    ctx.font = `500 ${unitFs}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
    ctx.fillText(parts.unit, startX + numW + gap, cy + innerR * 0.05);

    // 3. 底部目录/文件名
    ctx.textAlign = 'center';
    const nameFs = Math.max(10, Math.min(12, innerR * 0.22));
    ctx.globalAlpha = alpha * 0.86;
    ctx.fillStyle = '#f2f3f7';
    ctx.font = `500 ${nameFs}px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif`;
    ctx.fillText(truncateText(displayNode.name, maxTextW), cx, cy + innerR * 0.40);

    ctx.restore();
  }

  function hoverVisualFor(node, baseView) {
    if (!hoveredNode || hoveredNode === baseView) {
      return { alphaMul: 1, lightDelta: 0 };
    }
    if (node === hoveredNode) {
      return { alphaMul: 1, lightDelta: 10 };
    }
    if (isDescendantOrSelf(node, hoveredNode) || isDescendantOrSelf(hoveredNode, node)) {
      return { alphaMul: 1, lightDelta: 3 };
    }
    return { alphaMul: 0.56, lightDelta: 0 };
  }

  function bounceBoostFor(node, now) {
    if (!bounceState || bounceState.node !== node) return 0;
    const u = (now - bounceState.t0) / bounceState.dur;
    if (u >= 1) {
      bounceState = null;
      return 0;
    }
    return Math.sin(u * Math.PI) * 0.026;
  }

  function drawEmptyState() {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.62, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 15px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('演示空间已清空', cx, cy - 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
    ctx.font = '400 12px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('可点击「一键撤销」或「重置演示」', cx, cy + 14);
    ctx.restore();
  }

  function drawDrillScene(par, ch, A, X, m, f) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, Hh);
    ctx.strokeStyle = '#050507';
    ctx.lineJoin = 'round';

    // ① 子树之外：仅做透明度 f 淡入淡出
    par.forEach((g, n) => {
      if (ch.has(n)) return;
      const [r0, r1] = rad(g.d);
      const fill = n === A ? centerDiscFill(A, 1, false) : colorForNode(n, 0);
      paintSector(g.a0, g.a1, r0, r1, f, fill, g.a1 - g.a0 < 0.04 ? 0.6 : 1.05);
    });

    // ② 子树之内：par ↔ ch 几何线性插值（角度扫开 + 半径内缩 + 中心圆盘变形）
    const px = par.get(X);
    if (px) {
      const off = px.d;
      ch.forEach((g, n) => {
        const pa0 = px.a0 + (g.a0 / TAU) * (px.a1 - px.a0);
        const pa1 = px.a0 + (g.a1 / TAU) * (px.a1 - px.a0);
        const pd = g.d + off;
        const [p0, p1] = rad(pd);
        const [c0, c1] = rad(g.d);
        const alpha = pd <= MAXD ? 1 : m;
        const fill = n === X ? centerDiscFill(X, m, false) : colorForNode(n, 0);
        const a0 = lerp(pa0, g.a0, m);
        const a1 = lerp(pa1, g.a1, m);
        const r0 = lerp(p0, c0, m);
        const r1 = lerp(p1, c1, m);
        paintSector(a0, a1, r0, r1, alpha, fill, a1 - a0 < 0.04 ? 0.6 : 1.05);
      });
    }

    // 中心圆盘细微轮廓环
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, RING_BOUNDS[1] * R, 0, TAU);
    ctx.stroke();

    // 中心文字淡入（下钻末段淡入 X，返回末段淡入 A）
    const taX = clamp((m - 0.75) / 0.25);
    if (taX > 0.01) {
      drawCenterCopy(X, taX, false);
    }
    const taA = clamp((f - 0.35) / 0.65);
    if (taA > 0.01 && taX <= 0.01) {
      drawCenterCopy(A, taA, false);
    }
    ctx.globalAlpha = 1;
  }

  function drawRebalanceScene(from, to, viewNode, t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, Hh);
    ctx.strokeStyle = '#050507';
    ctx.lineJoin = 'round';

    if (activeSize(viewNode, true) <= 0 && t > 0.85) {
      drawEmptyState();
      return;
    }

    // 消失的节点平滑淡出
    from.forEach((fg, n) => {
      if (to.has(n)) return;
      const [r0, r1] = rad(fg.d);
      const fill = n === viewNode ? centerDiscFill(viewNode, 1, false) : colorForNode(n, 0);
      paintSector(fg.a0, fg.a1, r0, r1, 1 - t, fill, 1.0);
    });

    // 保留或新增的节点平滑插值到新角度
    to.forEach((tg, n) => {
      const fg = from.get(n);
      const [tr0, tr1] = rad(tg.d);
      let a0 = tg.a0;
      let a1 = tg.a1;
      let r0 = tr0;
      let r1 = tr1;
      let alpha = 1;
      if (fg) {
        const [fr0, fr1] = rad(fg.d);
        a0 = lerp(fg.a0, tg.a0, t);
        a1 = lerp(fg.a1, tg.a1, t);
        r0 = lerp(fr0, tr0, t);
        r1 = lerp(fr1, tr1, t);
      } else {
        alpha = t;
      }
      const fill = n === viewNode ? centerDiscFill(viewNode, 1, false) : colorForNode(n, 0);
      paintSector(a0, a1, r0, r1, alpha, fill, a1 - a0 < 0.04 ? 0.6 : 1.05);
    });

    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, RING_BOUNDS[1] * R, 0, TAU);
    ctx.stroke();

    drawCenterCopy(viewNode, 1, false);
    ctx.globalAlpha = 1;
  }

  function drawStaticScene(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, Hh);

    if (activeSize(view, true) <= 0) {
      drawEmptyState();
      return;
    }

    ctx.strokeStyle = '#050507';
    ctx.lineJoin = 'round';

    const isCenterHover = hoveredNode === view && Boolean(view.parent);

    currentLayout.forEach((g, n) => {
      const [r0, r1Base] = rad(g.d);
      if (n === view) {
        paintSector(0, TAU, 0, RING_BOUNDS[1], 1, centerDiscFill(view, 1, isCenterHover), 0);
        return;
      }
      const hv = hoverVisualFor(n, view);
      const boost = bounceBoostFor(n, now);
      const r1 = r1Base + boost;
      const fill = colorForNode(n, hv.lightDelta);
      paintSector(g.a0, g.a1, r0, r1, hv.alphaMul, fill, g.a1 - g.a0 < 0.04 ? 0.6 : 1.05);
    });

    // 中心圆盘精微边框（可返回且悬停时呈现暖金高光）
    ctx.globalAlpha = isCenterHover ? 0.65 : 0.16;
    ctx.strokeStyle = isCenterHover ? '#d2ae74' : '#ffffff';
    ctx.lineWidth = isCenterHover ? 1.5 : 1;
    ctx.beginPath();
    ctx.arc(cx, cy, RING_BOUNDS[1] * R, 0, TAU);
    ctx.stroke();

    drawCenterCopy(view, 1, true);
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    rafId = 0;
    if (transition) {
      const u = clamp((now - transition.t0) / transition.dur);
      if (transition.type === 'drill') {
        const w = transition.dir > 0 ? u : 1 - u;
        const m = easeOutCubic(clamp((w - 0.12) / 0.88));
        const f = 1 - easeInOutQuad(clamp(w / 0.20));
        drawDrillScene(transition.par, transition.ch, transition.A, transition.X, m, f);
        if (u >= 1) {
          view = transition.dir > 0 ? transition.X : transition.A;
          currentLayout = computeLayout(view);
          transition = null;
          renderBreadcrumbs();
          updatePanel(view, false, null, false);
          drawStaticScene(now);
          return;
        }
      } else if (transition.type === 'rebalance') {
        const t = easeOutCubic(u);
        drawRebalanceScene(transition.from, transition.to, transition.viewNode, t);
        if (u >= 1) {
          currentLayout = transition.to;
          transition = null;
          drawStaticScene(now);
          return;
        }
      }
      requestRender();
      return;
    }

    drawStaticScene(now);
    if (bounceState) {
      requestRender();
    }
  }

  // ---------- 视图切换（下钻 / 时间倒放返回 / 平滑重排） ----------
  function startDrill(ancestor, subtree, dir) {
    if (transition || ancestor === subtree) return;
    const par = computeLayout(ancestor);
    const ch = computeLayout(subtree);
    // 确认 subtree 存在于 ancestor 视图中（极深节点兜底瞬切）
    if (!par.has(subtree) || prefersReducedMotion()) {
      view = dir > 0 ? subtree : ancestor;
      currentLayout = computeLayout(view);
      hoveredNode = null;
      hoverSource = null;
      renderBreadcrumbs();
      updatePanel(view, false, null, false);
      requestRender();
      return;
    }
    hoveredNode = null;
    hoverSource = null;
    canvas.style.cursor = 'default';
    transition = {
      type: 'drill',
      A: ancestor,
      X: subtree,
      dir,
      par,
      ch,
      t0: performance.now(),
      dur: DRILL_DURATION
    };
    const nextTarget = dir > 0 ? subtree : ancestor;
    renderBreadcrumbs(nextTarget);
    updatePanel(nextTarget, false, null, true);
    requestRender();
  }

  function startRebalance(prevLayout) {
    ensureValidView();
    const nextLayout = computeLayout(view);
    if (prefersReducedMotion() || !prevLayout || prevLayout.size === 0) {
      currentLayout = nextLayout;
      renderBreadcrumbs();
      updatePanel(view, false, null, false);
      renderCollector();
      requestRender();
      return;
    }
    transition = {
      type: 'rebalance',
      from: prevLayout,
      to: nextLayout,
      viewNode: view,
      t0: performance.now(),
      dur: REBALANCE_DURATION
    };
    renderBreadcrumbs();
    updatePanel(view, false, null, true, true);
    renderCollector();
    requestRender();
  }

  function triggerBounce(node) {
    bounceState = { node, t0: performance.now(), dur: BOUNCE_DURATION };
    requestRender();
    const row = listEl.querySelector(`.disk-row[data-id="${CSS.escape(node.id)}"]`);
    if (row) {
      row.classList.remove('is-bouncing');
      void row.offsetWidth;
      row.classList.add('is-bouncing');
      setTimeout(() => row.classList.remove('is-bouncing'), 240);
    }
    if (node.isMinor) {
      showNotice('「…较小的文件」为多份细碎小文件汇总，无法单独下钻');
    } else {
      showNotice('叶子文件无法继续下钻，可拖入底部收集器或点击 + 预演清理');
    }
  }

  function handleNodeActivate(node) {
    if (!node || transition) return;
    if (node === view) {
      if (view.parent) startDrill(view.parent, view, -1);
      return;
    }
    if (!node.isDirectory || node.isMinor) {
      triggerBounce(node);
      return;
    }
    if (activeSize(node, true) <= 0) return;
    startDrill(view, node, 1);
  }

  // ---------- 收集器与废纸篓 ----------
  function collectNode(node) {
    if (!node || !node.parent || node.isMinor) return;
    if (trashedIds.has(node.id) || collected.has(node.id)) return;
    const prevLayout = computeLayout(view);
    // 如果新收集的目录包含已收集的子项，合并去重保留父目录
    for (const existingId of Array.from(collected.keys())) {
      if (existingId.startsWith(node.id + '/')) {
        collected.delete(existingId);
      }
    }
    collected.set(node.id, node);
    hoveredNode = null;
    hoverSource = null;
    showNotice(`已加入收集器：${node.name}`);
    startRebalance(prevLayout);
  }

  function removeCollected(id) {
    const prevLayout = computeLayout(view);
    collected.delete(id);
    if (collected.size === 0) collectorExpanded = false;
    startRebalance(prevLayout);
  }

  // ---------- 面包屑 ----------
  function renderBreadcrumbs(targetView = view) {
    const nodes = getPathNodes(targetView);
    breadcrumbsEl.replaceChildren();
    nodes.forEach((node, index) => {
      if (index > 0) {
        const sep = document.createElement('span');
        sep.className = 'crumb-sep';
        sep.textContent = '›';
        sep.setAttribute('aria-hidden', 'true');
        breadcrumbsEl.append(sep);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'crumb-btn' + (index === nodes.length - 1 ? ' current' : '');
      const dot = document.createElement('span');
      dot.className = 'crumb-dot';
      dot.style.background = colorForNode(node);
      btn.append(dot, document.createTextNode(node.name));
      if (index < nodes.length - 1) {
        btn.addEventListener('click', () => {
          if (transition) return;
          startDrill(node, view, -1);
        });
      }
      breadcrumbsEl.append(btn);
    });
  }

  // ---------- 右侧列表（带 90ms 丝滑淡出 → 换内容 → 淡入） ----------
  function renderListContents(targetNode, isPreview, highlightId) {
    const children = visibleChildren(targetNode);
    const total = activeSize(targetNode, true);

    listHeadDotEl.style.background = colorForNode(targetNode);
    listTitleEl.textContent = targetNode.name;
    listPreviewPillEl.classList.toggle('is-hidden', !isPreview);
    listSummaryEl.textContent = `共 ${children.length} 项 · ${formatGB(total)}`;
    listEl.replaceChildren();

    if (!children.length) {
      const empty = document.createElement('div');
      empty.className = 'disk-empty-state';
      empty.textContent = '当前目录下已没有剩余展示项，可点击上方「一键撤销」或「重置演示」。';
      listEl.append(empty);
      return;
    }

    const maxChildSize = Math.max(...children.map(c => activeSize(c, true)), 0.05);

    children.forEach(child => {
      const size = activeSize(child, true);
      const ratio = Math.max(3, Math.round((size / maxChildSize) * 100));
      const color = colorForNode(child);

      const row = document.createElement('div');
      row.className = 'disk-row' + (child.isMinor ? ' is-minor' : '') + (child.id === highlightId ? ' is-active' : '');
      row.dataset.id = child.id;
      row.setAttribute('role', 'listitem');
      if (!child.isMinor) {
        row.setAttribute('draggable', 'true');
      }

      const swatch = document.createElement('span');
      swatch.className = 'row-swatch' + (child.isDirectory ? '' : ' is-file');
      swatch.style.background = color;

      const main = document.createElement('div');
      main.className = 'row-main';

      const titleLine = document.createElement('div');
      titleLine.className = 'row-title-line';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'row-name';
      nameSpan.textContent = child.name;
      const kindSpan = document.createElement('span');
      kindSpan.className = 'row-kind';
      kindSpan.textContent = child.isMinor ? '汇总' : child.isDirectory ? '文件夹 ›' : '文件';
      titleLine.append(nameSpan, kindSpan);

      const meter = document.createElement('div');
      meter.className = 'row-meter';
      const bar = document.createElement('i');
      bar.style.width = `${ratio}%`;
      bar.style.background = color;
      meter.append(bar);
      main.append(titleLine, meter);

      const sizeSpan = document.createElement('span');
      sizeSpan.className = 'row-size';
      sizeSpan.textContent = formatGB(size);

      row.append(swatch, main, sizeSpan);

      if (!child.isMinor) {
        const collectBtn = document.createElement('button');
        collectBtn.type = 'button';
        collectBtn.className = 'row-collect-btn';
        collectBtn.textContent = '+';
        collectBtn.title = `将「${child.name}」加入收集器`;
        collectBtn.setAttribute('aria-label', `将 ${child.name} 加入收集器`);
        collectBtn.addEventListener('click', e => {
          e.stopPropagation();
          collectNode(child);
        });
        row.append(collectBtn);
      }

      row.addEventListener('pointerenter', () => {
        if (transition || pointerState?.active) return;
        hoveredNode = child;
        hoverSource = 'list';
        syncListRowHighlight(child.id);
        requestRender();
      });
      row.addEventListener('pointerleave', () => {
        if (hoverSource === 'list') {
          hoveredNode = null;
          hoverSource = null;
          syncListRowHighlight(null);
          requestRender();
        }
      });
      row.addEventListener('click', () => handleNodeActivate(child));

      if (!child.isMinor) {
        row.addEventListener('dragstart', e => {
          if (e.dataTransfer) {
            e.dataTransfer.setData('text/plain', child.id);
            e.dataTransfer.effectAllowed = 'move';
          }
          collectorEl.classList.add('is-drop-target');
        });
        row.addEventListener('dragend', () => {
          collectorEl.classList.remove('is-drop-target');
        });
      }

      listEl.append(row);
    });
  }

  function syncListRowHighlight(activeId) {
    listEl.querySelectorAll('.disk-row').forEach(row => {
      const rid = row.dataset.id;
      const match = Boolean(activeId) && (rid === activeId || activeId.startsWith(rid + '/'));
      row.classList.toggle('is-active', match);
    });
  }

  function updatePanel(targetNode, isPreview, highlightId, animate = true, forceRefresh = false) {
    const sameTarget = targetNode === panelTargetNode && isPreview === panelIsPreview;
    if (sameTarget && animate && !forceRefresh) {
      panelHighlightId = highlightId;
      syncListRowHighlight(highlightId);
      return;
    }

    const isFirst = !panelTargetNode;
    panelTargetNode = targetNode;
    panelIsPreview = isPreview;
    panelHighlightId = highlightId;
    clearTimeout(panelFadeTimer);

    if (isFirst || !animate || prefersReducedMotion()) {
      listPaneEl.classList.remove('is-fading');
      renderListContents(targetNode, isPreview, highlightId);
      return;
    }

    listPaneEl.classList.add('is-fading');
    panelFadeTimer = setTimeout(() => {
      renderListContents(panelTargetNode, panelIsPreview, panelHighlightId);
      listPaneEl.classList.remove('is-fading');
    }, PANEL_FADE_MS);
  }

  // ---------- 收集器渲染 ----------
  function renderCollector() {
    const entries = Array.from(collected.values());
    const count = entries.length;
    const totalGB = entries.reduce((sum, node) => sum + activeSize(node, false), 0);

    collectorEl.classList.toggle('has-items', count > 0);
    collectorTrashBtn.disabled = count === 0;
    undoBtn.classList.toggle('is-hidden', undoBatches.length === 0);
    if (undoBatches.length > 0) {
      undoBtn.textContent = `一键撤销 (${undoBatches.length})`;
    }

    if (count === 0) {
      collectorSummaryEl.innerHTML = '<strong>收集器</strong><small>拖拽扇区或点击 + 预演清理</small>';
      collectorDrawerEl.hidden = true;
      collectorToggleEl.setAttribute('aria-expanded', 'false');
      return;
    }

    collectorSummaryEl.innerHTML = `<strong>待处理 ${count} 项 · ${formatGB(totalGB)}</strong><small>${collectorExpanded ? '点击收起清单' : '点击展开查看清单'}</small>`;
    collectorDrawerCountEl.textContent = `${count} 项`;
    collectorDrawerEl.hidden = !collectorExpanded;
    collectorToggleEl.setAttribute('aria-expanded', String(collectorExpanded));

    collectorItemsEl.replaceChildren();
    entries.forEach(node => {
      const item = document.createElement('div');
      item.className = 'collector-item';

      const dot = document.createElement('span');
      dot.className = 'row-swatch' + (node.isDirectory ? '' : ' is-file');
      dot.style.background = colorForNode(node);

      const name = document.createElement('span');
      name.className = 'collector-item-name';
      name.textContent = node.name;

      const size = document.createElement('span');
      size.className = 'collector-item-size';
      size.textContent = formatGB(activeSize(node, false));

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'collector-remove-btn';
      removeBtn.textContent = '×';
      removeBtn.setAttribute('aria-label', `移出 ${node.name}`);
      removeBtn.addEventListener('click', () => removeCollected(node.id));

      item.append(dot, name, size, removeBtn);
      collectorItemsEl.append(item);
    });
  }

  // ---------- Canvas 极坐标命中检测 ----------
  function hitTest(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const dx = clientX - rect.left - cx;
    const dy = clientY - rect.top - cy;
    const r = Math.hypot(dx, dy) / R;
    if (r > RING_BOUNDS[MAXD + 1] + 0.02) return null;
    if (r < RING_BOUNDS[1]) return view;

    const angle = (Math.atan2(dy, dx) + HALF_PI + TAU) % TAU;
    let found = null;
    currentLayout.forEach((g, n) => {
      if (n === view) return;
      const [r0, r1] = rad(g.d);
      if (r >= r0 && r < r1 && angle >= g.a0 && angle < g.a1) {
        found = n;
      }
    });
    return found;
  }

  function cursorForNode(node) {
    if (!node) return 'default';
    if (node === view) return view.parent ? 'pointer' : 'default';
    if (node.isMinor) return 'default';
    return node.isDirectory ? 'pointer' : 'grab';
  }

  function applyCanvasHover(node) {
    if (hoveredNode === node && hoverSource === (node ? 'canvas' : null)) return;
    hoveredNode = node;
    hoverSource = node ? 'canvas' : null;
    canvas.style.cursor = cursorForNode(node);

    // 联动右侧面板：悬停文件夹扇区时 90ms 丝滑预览其子项；悬停叶子或中心盘时保持对应视图并高亮
    if (!node || node === view) {
      updatePanel(view, false, null, true);
    } else if (node.isDirectory && !node.isMinor) {
      updatePanel(node, true, null, true);
    } else if (node.parent && node.parent !== view) {
      updatePanel(node.parent, true, node.id, true);
    } else {
      updatePanel(view, false, node.id, true);
    }
    requestRender();
  }

  // ---------- Canvas 拖拽浮空胶囊 ----------
  function isOverCollector(clientX, clientY) {
    const rect = collectorEl.getBoundingClientRect();
    const pad = 18;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  }

  function showDragGhost(node, x, y) {
    if (!dragGhostEl) {
      dragGhostEl = document.createElement('div');
      dragGhostEl.className = 'drag-ghost';
      document.body.append(dragGhostEl);
    }
    dragGhostEl.innerHTML =
      `<span class="drag-ghost-dot" style="background:${colorForNode(node)}"></span>` +
      `<span>${escapeHtml(node.name)}</span>` +
      `<span class="drag-ghost-size">${formatGB(activeSize(node, true))}</span>`;
    positionDragGhost(x, y, false);
  }

  function positionDragGhost(x, y, overDrop) {
    if (!dragGhostEl) return;
    dragGhostEl.style.transform = `translate3d(${Math.round(x + 14)}px, ${Math.round(y - 16)}px, 0)`;
    dragGhostEl.classList.toggle('is-over-drop', overDrop);
  }

  function clearDragGhost() {
    if (dragGhostEl) {
      dragGhostEl.remove();
      dragGhostEl = null;
    }
    collectorEl.classList.remove('is-drop-target');
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------- Canvas Pointer 与键盘交互 ----------
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || transition) return;
    const hit = hitTest(e.clientX, e.clientY);
    if (!hit) return;
    pointerState = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      node: hit,
      canDrag: hit !== view && !hit.isMinor,
      active: false,
      overDrop: false
    };
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {
      // 忽略不支持捕获的场景
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (transition) return;

    if (pointerState && pointerState.pointerId === e.pointerId) {
      const dist = Math.hypot(e.clientX - pointerState.startX, e.clientY - pointerState.startY);
      if (pointerState.canDrag && !pointerState.active && dist > 6) {
        pointerState.active = true;
        canvas.style.cursor = 'grabbing';
        collectorEl.classList.add('is-drop-target');
        showDragGhost(pointerState.node, e.clientX, e.clientY);
      }
      if (pointerState.active) {
        pointerState.overDrop = isOverCollector(e.clientX, e.clientY);
        positionDragGhost(e.clientX, e.clientY, pointerState.overDrop);
        return;
      }
    }

    const hit = hitTest(e.clientX, e.clientY);
    applyCanvasHover(hit);
  });

  function finishPointer(e, cancelled) {
    if (!pointerState || pointerState.pointerId !== e.pointerId) return;
    const state = pointerState;
    pointerState = null;
    try {
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch (_) {
      // ignore
    }

    if (state.active) {
      clearDragGhost();
      canvas.style.cursor = 'default';
      if (!cancelled && isOverCollector(e.clientX, e.clientY)) {
        collectNode(state.node);
      } else {
        const hit = hitTest(e.clientX, e.clientY);
        applyCanvasHover(hit);
      }
      return;
    }

    if (!cancelled) {
      const hit = hitTest(e.clientX, e.clientY) || state.node;
      handleNodeActivate(hit);
    }
  }

  canvas.addEventListener('pointerup', e => finishPointer(e, false));
  canvas.addEventListener('pointercancel', e => finishPointer(e, true));

  canvas.addEventListener('pointerleave', () => {
    if (pointerState?.active || transition) return;
    applyCanvasHover(null);
  });

  canvas.addEventListener('keydown', e => {
    if (transition) return;
    if ((e.key === 'Escape' || e.key === 'Backspace') && view.parent) {
      e.preventDefault();
      startDrill(view.parent, view, -1);
    }
  });

  // ---------- 顶部控件、收集器与拖拽投放事件 ----------
  collectorToggleEl.addEventListener('click', () => {
    if (collected.size === 0) return;
    collectorExpanded = !collectorExpanded;
    renderCollector();
  });

  collectorClearBtn.addEventListener('click', () => {
    if (collected.size === 0) return;
    const prevLayout = computeLayout(view);
    collected.clear();
    collectorExpanded = false;
    showNotice('已清空收集器');
    startRebalance(prevLayout);
  });

  collectorTrashBtn.addEventListener('click', () => {
    if (collected.size === 0) return;
    const prevLayout = computeLayout(view);
    const batch = Array.from(collected.keys());
    const released = Array.from(collected.values()).reduce((sum, n) => sum + activeSize(n, false), 0);
    batch.forEach(id => trashedIds.add(id));
    undoBatches.push(batch);
    collected.clear();
    collectorExpanded = false;
    showNotice(`已模拟移入废纸篓 ${batch.length} 项（释放 ${formatGB(released)}），可点击「一键撤销」恢复`);
    startRebalance(prevLayout);
  });

  undoBtn.addEventListener('click', () => {
    const last = undoBatches.pop();
    if (!last) return;
    const prevLayout = computeLayout(view);
    last.forEach(id => trashedIds.delete(id));
    showNotice(`已从废纸篓恢复 ${last.length} 项`);
    startRebalance(prevLayout);
  });

  function resetVolume(nextKey, animateRebalance = false) {
    const prevLayout = animateRebalance ? computeLayout(view) : null;
    volumeKey = nextKey;
    view = rootVolume();
    transition = null;
    bounceState = null;
    hoveredNode = null;
    hoverSource = null;
    collected.clear();
    trashedIds.clear();
    undoBatches = [];
    collectorExpanded = false;

    document.querySelectorAll('[data-volume]').forEach(btn => {
      const match = btn.dataset.volume === volumeKey;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-pressed', String(match));
    });

    if (animateRebalance && prevLayout) {
      startRebalance(prevLayout);
    } else {
      currentLayout = computeLayout(view);
      renderBreadcrumbs();
      updatePanel(view, false, null, false);
      renderCollector();
      requestRender();
    }
  }

  document.querySelectorAll('[data-volume]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.volume === volumeKey) return;
      resetVolume(btn.dataset.volume, true);
      showNotice(`已切换至 ${VOLUMES[volumeKey].name} 演示视图`);
    });
  });

  resetBtn.addEventListener('click', () => {
    resetVolume(volumeKey, true);
    showNotice('已重置演示数据');
  });

  // 右侧列表原生 HTML5 拖拽到收集器
  collectorEl.addEventListener('dragover', e => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    collectorEl.classList.add('is-drop-target');
  });

  collectorEl.addEventListener('dragleave', () => {
    collectorEl.classList.remove('is-drop-target');
  });

  collectorEl.addEventListener('drop', e => {
    e.preventDefault();
    collectorEl.classList.remove('is-drop-target');
    const id = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
    if (!id) return;
    const node = findNodeById(rootVolume(), id);
    if (node) collectNode(node);
  });

  // ---------- 响应式高分屏 Canvas 尺寸 ----------
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const rect = stageEl.getBoundingClientRect();
    W = Math.max(240, Math.round(rect.width));
    Hh = Math.max(240, Math.round(rect.height));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(Hh * dpr);
    cx = W / 2;
    cy = Hh / 2;
    R = (Math.min(W, Hh) / 2) * 0.96;
    requestRender();
  }

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(resize).observe(stageEl);
  }
  window.addEventListener('resize', resize);

  // 初始化
  resetVolume('macintosh', false);
  resize();
})();
