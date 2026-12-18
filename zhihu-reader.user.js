// ==UserScript==
// @name         知乎清爽阅读增强
// @namespace    zhihu-reader.local
// @version      2.3.0
// @description  知乎清爽阅读：只留问答主体，隐藏左右侧栏与消息/私信；顶栏保留关注/推荐/热榜/搜索/头像；隐藏「分享此刻的想法」；5 类页面宽度（默认 1000px）、6 类字号、行高、图片/视频尺寸；护眼背景色；点击旁边空白收起回答和评论；评论不弹窗直接在下方展开（可隐藏回复输入框、隐藏评论区外框线、与回答无缝衔接成一体）；可单独隐藏操作栏各按钮：赞同/反对/评论/收藏/喜欢/感谢/AI 闪光/分享/更多/收起/其他；推荐页卡片美化 + 问答/文章/视频标签；标题/内容关键词、低赞、匿名/虚构/电子书/盐选屏蔽；不感兴趣按钮+记录+自动调接口；知乎/本地黑名单、标签选择、替换为*、导入导出合并；回答内链接直达；悬停浅蓝聚焦框；自定义背景图片（本地/链接、自动取色渐变、不透明度/遮罩/卡片透明度/模糊可调）；顶栏配色与主体一致（跟随卡片/毛玻璃），并可调顶栏内容宽度、Logo/导航/搜索框/头像之间的间距。
// @author       WorkBuddy
// @match        *://www.zhihu.com/*
// @match        *://zhuanlan.zhihu.com/*
// @run-at       document-start
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      www.zhihu.com
// @connect      *
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  /* =====================================================================
   * 0. 常量 & 配置
   * ===================================================================== */
  var CFG_KEY = 'zh_reader_cfg_v1';
  var PRESET_TAGS = ['引战', '广告营销', '低质内容', '不感兴趣', '抄袭搬运', '其他'];

  var DEFAULT_CFG = {
    version: 1,
    // 顶栏 / 左侧导航 / 侧栏
    hideMsgIcon: true,         // 隐藏顶部「消息 / 通知」图标
    hideChatIcon: true,        // 隐藏顶部「私信」图标
    hideLeftNav: true,         // 隐藏左侧导航（首页 / 专栏 / 圈子 等）
    keepOnlyMainTabs: true,    // 顶栏只保留 关注/推荐/热榜
    hideSidebars: true,        // 隐藏右侧栏与页脚备案信息
    hideWriteArea: true,       // 隐藏「分享此刻的想法」
    // 顶栏外观与间距（新版 LeanAppHeaderBar）
    header: {
      bg: 'card',              // card=跟随卡片（与主体一致） | glass=毛玻璃 | none=不修改
      align: 'content',        // content=与正文同宽居中 | full=通栏
      dist: 'center',          // center=整组居中（各项间距都生效） | right=Logo靠左、头像靠右
      gapLogo: 28,             // 知乎图标 ↔ 导航（关注/推荐/热榜）
      gapTabs: 22,             // 关注 / 推荐 / 热榜 之间的间距
      gapSearch: 24,           // 导航 ↔ 搜索框
      searchWidth: 360,        // 搜索框宽度
      gapActions: 16,          // 搜索框 ↔ 头像/图标（居中时即实际间距；贴边时为最小间距）
      padX: 20                 // 顶栏左右留白
    },
    // 宽度
    widths: { home: 1000, question: 1000, search: 1000, collection: 1000, article: 1000 },
    // 主题
    theme: 'paper',            // default | paper | green | blue | dark | custom
    customBg: '#f6f3ea',
    // 自定义背景图片
    bgImage: {
      enabled: false,          // 启用自定义背景图片
      url: '',                 // 图片链接（与本地图片二选一，本地图片优先）
      opacity: 85,             // 背景图片不透明度 (%)
      overlay: 45,             // 同色系渐变遮罩浓度 (%)
      cardOpacity: 92,         // 卡片不透明度 (%)
      blur: 0,                 // 背景图模糊 (px)
      sample: true,            // 配色跟随图片（自动取色 + 渐变）
      palette: null            // 从图片取到的颜色 { top, mid, bottom, avg, accent }
    },
    // 阅读增强
    beautifyFeed: true,        // 推荐页问答卡片美化
    hoverHighlight: true,      // 悬停浅蓝聚焦框
    showTypeLabels: true,      // 显示信息流标签
    iosActions: true,          // iOS 风格操作栏（赞同/反对/评论/收藏）
    hideExtraActions: true,    // 把「不感兴趣 / 屏蔽作者」收进「…」菜单
    flatActions: true,         // 去掉操作栏外框，融入问答卡片
    moveTimeRight: true,       // 把「发布于…」移到卡片右下角
    actionColors: { vote: '#007aff', comment: '#6b7280', collect: '#6b7280' }, // 赞同/评论/收藏按钮颜色
    clickBlankCollapse: true,  // 点击旁边空白收起回答和评论
    inlineComments: true,      // 评论不弹窗，下方展开
    hideReplyBox: true,        // 隐藏评论区的回复输入框（「理性发言，友善互动」）
    hideCommentFrame: false,   // 隐藏内嵌评论区外框线（边框 / 阴影 / 轮廓）
    mergeComments: true,       // 评论与问答内容无缝衔接，视觉上形成一个整体
    actionHide: {
      vote: false, downvote: false, comment: false, collect: false, like: false,
      thank: false, share: false, more: false, collapse: false, moreMenu: false, other: false
    }, // 单独隐藏操作栏各按钮：赞同 / 反对 / 评论 / 收藏 / 喜欢 / 感谢✨ / 分享 / 知乎更多 / 收起 / 脚本更多菜单 / 其他
    directLinks: true,         // 回答内链接直达
    // 字号 / 尺寸
    fonts: { listTitle: 18, listContent: 16, answerTitle: 18, answerContent: 16, articleTitle: 26, articleContent: 16, lineHeight: 1.75 },
    media: { imgMaxHeight: 500, imgMaxWidth: 0, videoMaxHeight: 420, listImgWidth: 0 },
    // 屏蔽内容
    filter: {
      enabled: true,
      titleKeywords: [],
      contentKeywords: [],
      minLikesList: 0,
      minLikesAnswer: 0,
      blockAnonymous: false,
      blockFictional: false,
      blockEbook: false,
      blockYanxuan: true,
      applyOnList: true,
      applyOnAnswer: true
    },
    // 黑名单
    blacklist: {
      enabled: true,
      contentMode: 'hide',   // hide | star
      commentMode: 'hide',   // hide | star
      blockedUsers: [],      // 从知乎同步
      localBlockedUsers: []  // 本地添加
    },
    // 不感兴趣记录
    notInterested: []
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function mergeDefaults(base, extra) {
    if (Array.isArray(base)) return Array.isArray(extra) ? extra.slice() : base.slice();
    if (base && typeof base === 'object') {
      var out = {};
      var src = (extra && typeof extra === 'object') ? extra : {};
      Object.keys(base).forEach(function (k) { out[k] = mergeDefaults(base[k], src[k]); });
      return out;
    }
    return (extra === undefined || extra === null) ? base : extra;
  }

  var cfg;
  try {
    var rawCfg = GM_getValue(CFG_KEY, '');
    cfg = mergeDefaults(DEFAULT_CFG, rawCfg ? JSON.parse(rawCfg) : {});
  } catch (e) { cfg = clone(DEFAULT_CFG); }

  function saveConfig() {
    try { GM_setValue(CFG_KEY, JSON.stringify(cfg)); } catch (e) { console.error('[zh-reader] save', e); }
  }

  /* =====================================================================
   * 1. 通用工具
   * ===================================================================== */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getPath(obj, path) {
    return String(path).split('.').reduce(function (o, k) { return (o == null) ? undefined : o[k]; }, obj);
  }
  function setPath(obj, path, val) {
    var ks = String(path).split('.');
    var o = obj;
    for (var i = 0; i < ks.length - 1; i++) {
      if (!o[ks[i]] || typeof o[ks[i]] !== 'object') o[ks[i]] = {};
      o = o[ks[i]];
    }
    o[ks[ks.length - 1]] = val;
  }

  function parseJSON(s) { try { return JSON.parse(s || '{}') || {}; } catch (e) { return {}; } }

  function normalizeId(v) {
    if (v == null) return '';
    var m = String(v).match(/\d+/g);
    return m ? m[m.length - 1] : String(v);
  }

  function parseCount(txt) {
    if (!txt) return null;
    var m = String(txt).replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(万|w|W|千|k|K)?/);
    if (!m) return null;
    var n = parseFloat(m[1]);
    if (!isFinite(n)) return null;
    var u = m[2];
    if (u === '万' || u === 'w' || u === 'W') n *= 10000;
    else if (u === '千' || u === 'k' || u === 'K') n *= 1000;
    return Math.round(n);
  }

  function showToast(msg) {
    var t = document.getElementById('zh-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'zh-toast';
      (document.body || document.documentElement).appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('zh-show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('zh-show'); }, 2600);
  }

  function debounce(fn, ms) {
    var timer = null;
    return function () {
      var ctx = this, args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(ctx, args); }, ms);
    };
  }

  /* =====================================================================
   * 0.5 自定义背景图片：读取、压缩、取色
   * ===================================================================== */
  var BG_IMG_KEY = 'zh_reader_bg_img_v1';
  var bgImgData = '';
  try { bgImgData = GM_getValue(BG_IMG_KEY, '') || ''; } catch (e) { bgImgData = ''; }

  function loadImageEl(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('图片加载失败')); };
      img.src = src;
    });
  }

  // 从图片取样：顶部 / 中部 / 底部平均色、整体平均色、最突出的主色
  function sampleImagePalette(img) {
    try {
      var w = 48, h = 48;
      var cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      var data = ctx.getImageData(0, 0, w, h).data;
      function avgRows(y0, y1) {
        var r = 0, g = 0, b = 0, n = 0;
        for (var y = y0; y < y1; y++) {
          for (var x = 0; x < w; x++) {
            var i = (y * w + x) * 4;
            if (data[i + 3] < 128) continue;
            r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
          }
        }
        if (!n) return { r: 128, g: 128, b: 128 };
        return { r: r / n, g: g / n, b: b / n };
      }
      var topRgb = avgRows(0, 16), midRgb = avgRows(16, 32), bottomRgb = avgRows(32, 48), allRgb = avgRows(0, 48);
      // 主色：量化色桶中挑「像素多且饱和度较高」的颜色
      var buckets = {};
      for (var j = 0; j < data.length; j += 4) {
        if (data[j + 3] < 128) continue;
        var R = data[j], G = data[j + 1], B = data[j + 2];
        var mx = Math.max(R, G, B), mn = Math.min(R, G, B);
        var sat = mx === 0 ? 0 : (mx - mn) / mx;
        if (sat < 0.22 || mx < 50 || mn > 232) continue;
        var key = (R >> 5) + '_' + (G >> 5) + '_' + (B >> 5);
        var bk = buckets[key] || (buckets[key] = { r: 0, g: 0, b: 0, n: 0, sat: 0 });
        bk.r += R; bk.g += G; bk.b += B; bk.n++; bk.sat += sat;
      }
      var best = null;
      Object.keys(buckets).forEach(function (k) {
        var bk = buckets[k];
        var score = bk.n + bk.sat * 30;
        if (!best || score > best.score) best = { score: score, r: bk.r / bk.n, g: bk.g / bk.n, b: bk.b / bk.n };
      });
      var accentRgb = best ? best : allRgb;
      return {
        top: rgbHex(topRgb), mid: rgbHex(midRgb), bottom: rgbHex(bottomRgb),
        avg: rgbHex(allRgb), accent: rgbHex(accentRgb)
      };
    } catch (e) { return null; }
  }

  function compressImageToDataUrl(img, type, srcDataUrl) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var scale = Math.min(1, 1920 / Math.max(w, h));
    // 小尺寸 PNG 保留原样（保留透明通道）
    if (type === 'image/png' && scale === 1 && srcDataUrl && srcDataUrl.length < 900 * 1024) return srcDataUrl;
    var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
    var cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
    return cv.toDataURL('image/jpeg', 0.84);
  }

  function commitBgImage(dataUrl, palette, tip) {
    if (dataUrl) {
      bgImgData = dataUrl;
      try { GM_setValue(BG_IMG_KEY, dataUrl); } catch (e) { showToast('图片保存失败（可能超出存储上限）'); }
    }
    cfg.bgImage = cfg.bgImage || {};
    if (palette) cfg.bgImage.palette = palette;
    cfg.bgImage.enabled = true;
    saveConfig();
    applyAll();
    if (document.getElementById('zh-panel')) renderPanelTab('layout');
    showToast(tip || '背景图片已应用');
  }

  function handleBgFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) { showToast('请选择图片文件'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var dataUrl = String(reader.result || '');
      loadImageEl(dataUrl).then(function (img) {
        var palette = sampleImagePalette(img);
        var out = '';
        try { out = compressImageToDataUrl(img, file.type, dataUrl); } catch (e) { out = dataUrl; }
        commitBgImage(out, palette, '背景图片已应用' + (palette ? '，已自动取色' : ''));
      }).catch(function () { showToast('图片解析失败'); });
    };
    reader.onerror = function () { showToast('读取图片失败'); };
    reader.readAsDataURL(file);
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result || '')); };
      fr.onerror = function () { reject(new Error('read error')); };
      fr.readAsDataURL(blob);
    });
  }

  function fetchImageBlob(url) {
    return new Promise(function (resolve, reject) {
      if (typeof GM_xmlhttpRequest !== 'function') { reject(new Error('no gm')); return; }
      GM_xmlhttpRequest({
        method: 'GET', url: url, responseType: 'blob', timeout: 25000,
        onload: function (res) {
          if (res.status >= 200 && res.status < 300 && res.response) resolve(res.response);
          else reject(new Error('HTTP ' + res.status));
        },
        onerror: function () { reject(new Error('network')); },
        ontimeout: function () { reject(new Error('timeout')); }
      });
    });
  }

  function applyBgUrlFromPanel() {
    var inp = document.getElementById('zh-bg-url');
    var url = inp ? String(inp.value || '').trim() : '';
    if (!url) { showToast('请先粘贴图片链接'); return; }
    if (!/^(https?:\/\/|data:image\/)/i.test(url)) { showToast('链接需以 http(s):// 或 data:image/ 开头'); return; }
    cfg.bgImage = cfg.bgImage || {};
    cfg.bgImage.url = url;
    saveConfig();
    applyAll();
    var samplePromise;
    if (/^data:image\//i.test(url)) samplePromise = loadImageEl(url);
    else samplePromise = fetchImageBlob(url).then(blobToDataUrl).then(function (d) { return loadImageEl(d); });
    samplePromise.then(function (img) {
      var palette = sampleImagePalette(img);
      if (palette) { cfg.bgImage.palette = palette; saveConfig(); applyAll(); }
      if (document.getElementById('zh-panel')) renderPanelTab('layout');
      showToast(palette ? '图片链接已应用，已自动取色' : '图片链接已应用');
    }).catch(function () {
      if (document.getElementById('zh-panel')) renderPanelTab('layout');
      showToast('图片链接已应用（无法读取像素，未自动取色）');
    });
  }

  function resampleBgImage() {
    var src = getBgImageSrc();
    if (!src) { showToast('请先选择本地图片或应用图片链接'); return; }
    var pr;
    if (/^(data|blob):/i.test(src)) pr = loadImageEl(src);
    else pr = fetchImageBlob(src).then(blobToDataUrl).then(function (d) { return loadImageEl(d); });
    showToast('正在从图片取色…');
    pr.then(function (img) {
      var palette = sampleImagePalette(img);
      if (!palette) { showToast('取色失败：图片可能受跨域保护'); return; }
      cfg.bgImage.palette = palette;
      saveConfig(); applyAll();
      if (document.getElementById('zh-panel')) renderPanelTab('layout');
      showToast('已按图片重新取色');
    }).catch(function () { showToast('取色失败：无法读取图片像素'); });
  }

  function clearBgImage() {
    bgImgData = '';
    try { GM_setValue(BG_IMG_KEY, ''); } catch (e) { }
    applyAll();
    if (document.getElementById('zh-panel')) renderPanelTab('layout');
    showToast('已移除本地背景图片');
  }

  /* =====================================================================
   * 1.5 接口请求辅助：捕获知乎自身请求头（x-zse-96 等），供黑名单同步 / 不感兴趣接口复用
   * ===================================================================== */
  var capturedHeaders = Object.create(null);

  function captureHeaderObject(h) {
    if (!h) return;
    try {
      if (typeof Headers !== 'undefined' && h instanceof Headers) {
        h.forEach(function (v, k) { capturedHeaders[String(k).toLowerCase()] = String(v); });
      } else if (Array.isArray(h)) {
        h.forEach(function (pair) {
          if (pair && pair.length >= 2) capturedHeaders[String(pair[0]).toLowerCase()] = String(pair[1]);
        });
      } else if (typeof h === 'object') {
        Object.keys(h).forEach(function (k) { capturedHeaders[String(k).toLowerCase()] = String(h[k]); });
      }
    } catch (e) { }
  }

  (function hookPageNetwork() {
    try {
      var w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ? unsafeWindow : window;
      var origFetch = w.fetch;
      if (origFetch && !origFetch.__zhReaderHooked) {
        var wrappedFetch = function (input, init) {
          try {
            var url = typeof input === 'string' ? input : ((input && input.url) || '');
            if (/zhihu\.com|\/api\//i.test(url)) {
              if (init && init.headers) captureHeaderObject(init.headers);
              if (input && typeof input !== 'string' && input.headers) captureHeaderObject(input.headers);
            }
          } catch (e) { }
          return origFetch.apply(this, arguments);
        };
        wrappedFetch.__zhReaderHooked = true;
        try { w.fetch = wrappedFetch; } catch (e) { }
      }
      var XP = w.XMLHttpRequest && w.XMLHttpRequest.prototype;
      if (XP && !XP.__zhReaderHooked) {
        var origOpen = XP.open;
        var origSet = XP.setRequestHeader;
        XP.open = function (method, url) {
          try { this.__zhReaderUrl = String(url || ''); } catch (e) { }
          return origOpen.apply(this, arguments);
        };
        XP.setRequestHeader = function (k, v) {
          try {
            if (this.__zhReaderUrl && /zhihu\.com|\/api\//i.test(this.__zhReaderUrl)) {
              capturedHeaders[String(k).toLowerCase()] = String(v);
            }
          } catch (e) { }
          return origSet.apply(this, arguments);
        };
        XP.__zhReaderHooked = true;
      }
    } catch (e) { }
  })();

  function apiHeaders(extra) {
    var out = {};
    Object.keys(capturedHeaders).forEach(function (k) {
      if (k === 'content-length' || k === 'content-encoding' || k === 'vod-authorization' || k === 'host' || k === 'cookie') return;
      out[k] = capturedHeaders[k];
    });
    if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
    return out;
  }

  function gmRequest(absUrl, opts) {
    return new Promise(function (resolve, reject) {
      if (typeof GM_xmlhttpRequest !== 'function') { reject(new Error('GM_xmlhttpRequest unavailable')); return; }
      GM_xmlhttpRequest({
        method: opts.method || 'GET',
        url: absUrl,
        headers: opts.headers || {},
        data: opts.body,
        withCredentials: true,
        onload: function (res) {
          resolve({
            ok: res.status >= 200 && res.status < 300,
            status: res.status,
            json: function () { return Promise.resolve(JSON.parse(res.responseText || '{}')); }
          });
        },
        onerror: function () { reject(new Error('network error')); },
        ontimeout: function () { reject(new Error('timeout')); }
      });
    });
  }

  function apiFetch(url, opts) {
    opts = opts || {};
    var abs = /^https?:/i.test(url) ? url : ((location.protocol === 'http:' || location.protocol === 'https:') ? location.origin + url : url);
    var init = { method: opts.method || 'GET', credentials: 'include', headers: opts.headers || {} };
    if (opts.body != null) init.body = opts.body;
    try {
      return fetch(abs, init).catch(function () { return gmRequest(abs, opts); });
    } catch (e) {
      return gmRequest(abs, opts);
    }
  }

  /* =====================================================================
   * 2. 主题 / 背景色
   * ===================================================================== */
  var THEMES = {
    default: { dark: false, bg: '#ffffff', card: '#ffffff', text: '#1f2329', text2: '#646a73', border: '#e5e7eb', accent: '#1772f6', input: '#f6f6f6', link: '#175199' },
    paper: { dark: false, bg: '#f4f0e5', card: '#fbf9f3', text: '#2b2a26', text2: '#7c7668', border: '#e3dbc9', accent: '#1772f6', input: '#efeadc', link: '#1a5fa8' },
    green: { dark: false, bg: '#dfeadb', card: '#ecf3e9', text: '#22301f', text2: '#5f7258', border: '#c8d8c2', accent: '#2f7d4f', input: '#d5e4d0', link: '#1f6a43' },
    blue: { dark: false, bg: '#e8eef5', card: '#f3f7fb', text: '#1f2a35', text2: '#63717f', border: '#cfdae6', accent: '#2f6fd0', input: '#dfe8f0', link: '#1a5fa8' },
    dark: { dark: true, bg: '#111317', card: '#1a1d22', text: '#d4d7dc', text2: '#8b919a', border: '#2c3138', accent: '#4c8dff', input: '#24282e', link: '#7ab3ff' }
  };

  function hexToRgb(hex) {
    hex = String(hex || '').trim();
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) hex = '#ffffff';
    if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
    return { r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16) };
  }
  function rgbHex(rgb) {
    function f(n) { return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'); }
    return '#' + f(rgb.r) + f(rgb.g) + f(rgb.b);
  }
  function mixColor(a, b, t) {
    var A = hexToRgb(a), B = hexToRgb(b);
    return rgbHex({ r: A.r + (B.r - A.r) * t, g: A.g + (B.g - A.g) * t, b: A.b + (B.b - A.b) * t });
  }
  function luminance(hex) {
    var c = hexToRgb(hex);
    function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }

  function clampNum(v, min, max, fb) {
    v = Number(v);
    if (!isFinite(v)) v = fb;
    return Math.max(min, Math.min(max, v));
  }
  function rgbaStr(hex, a) {
    var c = hexToRgb(hex);
    a = Math.max(0, Math.min(1, Number(a)));
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + (Math.round(a * 1000) / 1000) + ')';
  }
  function getBgImageSrc() {
    if (bgImgData) return bgImgData;
    var u = String((cfg.bgImage && cfg.bgImage.url) || '').trim();
    return /^(https?:\/\/|data:image\/|blob:)/i.test(u) ? u : '';
  }

  function resolveTheme() {
    var name = cfg.theme || 'paper';
    var base;
    if (name === 'custom') {
      var bg = /^#[0-9a-f]{6}$/i.test(cfg.customBg || '') ? cfg.customBg : '#f6f3ea';
      var dark = luminance(bg) < 0.35;
      if (dark) {
        base = { dark: true, bg: bg, card: mixColor(bg, '#ffffff', 0.07), text: '#d6d9de', text2: '#8c939c', border: mixColor(bg, '#ffffff', 0.16), accent: '#5b9bff', input: mixColor(bg, '#ffffff', 0.10), link: '#82b4ff' };
      } else {
        base = { dark: false, bg: bg, card: mixColor(bg, '#ffffff', 0.55), text: '#24272c', text2: '#6d737c', border: mixColor(bg, '#000000', 0.12), accent: '#1772f6', input: mixColor(bg, '#000000', 0.04), link: '#175199' };
      }
    } else {
      var t = THEMES[name] || THEMES.paper;
      base = { dark: !!t.dark, bg: t.bg, card: t.card, text: t.text, text2: t.text2, border: t.border, accent: t.accent, input: t.input, link: t.link };
    }
    return applyBgToTheme(base);
  }

  // 把「自定义背景图片」叠加到主题配色上：可选从图片取色，生成同色系渐变背景 / 遮罩 / 卡片 / 文字配色
  function applyBgToTheme(p) {
    p.bgImage = false; p.bgSrc = ''; p.imgOpacity = 0; p.overlayAlpha = 0; p.blur = 0; p.cardAlpha = 1;
    p.bgTop = p.bg; p.bgMid = p.bg; p.bgBottom = p.bg; p.bgAvg = p.bg; p.bgCss = p.bg;
    var b = cfg.bgImage || {};
    var src = getBgImageSrc();
    if (!b.enabled || !src) return p;

    var pal = (b.palette && /^#[0-9a-f]{6}$/i.test(b.palette.top || '') && /^#[0-9a-f]{6}$/i.test(b.palette.bottom || '')) ? b.palette : null;
    var usePal = !!(b.sample && pal);
    var top, mid, bottom, avg, accent, dark, text, text2, border, input, link, cardSolid;

    if (usePal) {
      top = pal.top;
      mid = /^#[0-9a-f]{6}$/i.test(pal.mid || '') ? pal.mid : (pal.avg || pal.top);
      bottom = pal.bottom;
      avg = /^#[0-9a-f]{6}$/i.test(pal.avg || '') ? pal.avg : pal.top;
      accent = /^#[0-9a-f]{6}$/i.test(pal.accent || '') ? pal.accent : p.accent;
      dark = luminance(avg) < 0.42;
      if (dark) {
        cardSolid = mixColor(avg, '#0e1014', 0.74);
        text = '#eef1f5'; text2 = '#a7aeb9';
        border = mixColor(cardSolid, '#ffffff', 0.18);
        input = mixColor(cardSolid, '#ffffff', 0.08);
        link = '#8fc0ff';
        if (luminance(accent) < 0.34) accent = mixColor(accent, '#ffffff', 0.5);
      } else {
        cardSolid = mixColor(avg, '#ffffff', 0.84);
        text = '#1f2329'; text2 = '#6b7280';
        border = mixColor(cardSolid, '#000000', 0.10);
        input = mixColor(cardSolid, '#000000', 0.04);
        link = '#175199';
        if (luminance(accent) > 0.62) accent = mixColor(accent, '#000000', 0.38);
      }
    } else {
      top = p.bg; mid = p.bg; bottom = p.bg; avg = p.bg;
      dark = !!p.dark;
      accent = p.accent; text = p.text; text2 = p.text2; border = p.border; input = p.input; link = p.link;
      cardSolid = p.card;
    }

    p.dark = dark;
    p.bgImage = true;
    p.bgSrc = src;
    p.bgTop = top; p.bgMid = mid; p.bgBottom = bottom; p.bgAvg = avg;
    p.bgCss = 'linear-gradient(180deg,' + top + ' 0%,' + mid + ' 50%,' + bottom + ' 100%)';
    p.bg = p.bgCss;
    p.imgOpacity = clampNum(b.opacity, 0, 100, 85) / 100;
    p.overlayAlpha = clampNum(b.overlay, 0, 100, 45) / 100;
    p.blur = clampNum(b.blur, 0, 40, 0);
    p.cardAlpha = clampNum(b.cardOpacity, 15, 100, 92) / 100;
    p.cardSolid = cardSolid;
    p.card = p.cardAlpha >= 0.999 ? cardSolid : rgbaStr(cardSolid, p.cardAlpha);
    p.text = text; p.text2 = text2; p.border = border; p.link = link; p.accent = accent;
    p.input = p.cardAlpha >= 0.999 ? input : rgbaStr(input, Math.min(1, p.cardAlpha + 0.06));
    return p;
  }

  function applyTheme() {
    var html = document.documentElement;
    if (!html) return;
    var p = resolveTheme();
    var themed = cfg.theme !== 'default' || p.bgImage;
    html.classList.toggle('zh-theme', themed);
    html.classList.toggle('zh-dark', !!p.dark);
    html.classList.toggle('zh-bgimg', !!p.bgImage);
    var hm = cfg.header || {};
    var hdrMode = hm.bg || 'card';
    html.classList.toggle('zh-hdr-theme', themed && hdrMode !== 'none');
    var vars = {
      '--zh-bg': p.bg, '--zh-card': p.card, '--zh-text': p.text, '--zh-text-2': p.text2,
      '--zh-border': p.border, '--zh-accent': p.accent, '--zh-input': p.input, '--zh-link': p.link,
      '--zh-bg-img': p.bgImage ? 'url("' + String(p.bgSrc).replace(/"/g, '%22').replace(/\\/g, '%5C').replace(/[\r\n]/g, '') + '")' : 'none',
      '--zh-bg-img-op': String(p.imgOpacity || 0),
      '--zh-bg-blur': (p.blur || 0) + 'px',
      // 顶栏背景：默认与卡片一致（与主体同色），毛玻璃则半透明 + 背景模糊
      '--zh-hdr-bg': hdrMode === 'glass' ? rgbaStr(p.cardSolid || '#ffffff', 0.72) : (hdrMode === 'card' ? p.card : 'transparent'),
      '--zh-hdr-filter': hdrMode === 'glass' ? 'blur(14px) saturate(1.12)' : 'none'
    };
    Object.keys(vars).forEach(function (k) { html.style.setProperty(k, vars[k]); });

    // 操作栏按钮颜色（赞同 / 评论 / 收藏）
    function vhex(v, fb) { return /^#[0-9a-f]{6}$/i.test(String(v || '').trim()) ? String(v).trim() : fb; }
    function rgba(h, a) { var c = hexToRgb(h); return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')'; }
    var ac = cfg.actionColors || {};
    var vote = vhex(ac.vote, '#007aff');
    var cmt = vhex(ac.comment, '#6b7280');
    var col = vhex(ac.collect, '#6b7280');
    html.style.setProperty('--zh-act-vote', vote);
    html.style.setProperty('--zh-act-vote-grad', 'linear-gradient(180deg,' + mixColor(vote, '#ffffff', 0.16) + ' 0%,' + vote + ' 100%)');
    html.style.setProperty('--zh-act-vote-shadow', rgba(vote, 0.30));
    html.style.setProperty('--zh-act-comment', cmt);
    html.style.setProperty('--zh-act-comment-bg', rgba(cmt, 0.14));
    html.style.setProperty('--zh-act-comment-bg-hover', rgba(cmt, 0.24));
    html.style.setProperty('--zh-act-collect', col);
    html.style.setProperty('--zh-act-collect-bg', rgba(col, 0.14));
    html.style.setProperty('--zh-act-collect-bg-hover', rgba(col, 0.24));
  }

  /* =====================================================================
   * 3. 页面类型 & 宽度
   * ===================================================================== */
  var pageTypeNow = 'home';

  function getPageType() {
    var host = location.hostname;
    var p = location.pathname;
    if (host.indexOf('zhuanlan.') === 0 || p.indexOf('/p/') === 0 || p.indexOf('/column/') === 0) return 'article';
    if (p.indexOf('/question') === 0 || p.indexOf('/answer') === 0) return 'question';
    if (p.indexOf('/search') === 0 || p.indexOf('/topic') === 0 || p.indexOf('/club') === 0) return 'search';
    if (p.indexOf('/collection') === 0 || p.indexOf('/favlist') === 0) return 'collection';
    return 'home';
  }

  function applyPageClass() {
    var html = document.documentElement;
    if (!html) return;
    pageTypeNow = getPageType();
    ['home', 'question', 'search', 'collection', 'article'].forEach(function (t) {
      html.classList.toggle('zh-page-' + t, t === pageTypeNow);
    });
    var w = (cfg.widths && cfg.widths[pageTypeNow]) || 1000;
    w = Math.max(600, Math.min(3000, Number(w) || 1000));
    html.style.setProperty('--zh-w', w + 'px');
  }

  /* =====================================================================
   * 4. 样式生成
   * ===================================================================== */
  var styleEl = null;

  function ensureStyleEl() {
    if (styleEl && styleEl.isConnected) return styleEl;
    styleEl = document.getElementById('zh-reader-style');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'zh-reader-style';
      (document.head || document.documentElement).appendChild(styleEl);
    }
    return styleEl;
  }

  var HIDE_SIDEBARS = [
    '.GlobalSideBar', '.Question-sideColumn', '.Question-sideColumn--sticky', '.SearchSideBar', '.Search-sideColumn',
    '.Topstory-sideColumn', '.TopstorySideBar', '.Recommendations-Main', '.CollectionDetailPageSideBar', '.CollectionsDetailPage-sidebar',
    '.Post-SideActions', '.Post-Row-Content-right', '.ClubSideBar', '.ContentLayout-sideColumn', '.CreatorSideBar',
    '.TopstoryItem--advertCard', '.Pc-card', '.Card.AnswerAuthor', '.Card.AuthorCard', '.HotSearchCard',
    '.Question-sideColumnAdContainer', '.Question-mainColumnLogin', '.Recommendations-Main .Card',
    'div[style*="position: sticky"] .Card', 'div[style*="position:sticky"] .Card'
  ].join(', ');

  function buildCSS() {
    var p = resolveTheme();
    var c = cfg;
    var css = [];

    /* ---- 通用 ---- */
    css.push('.zh-hidden-el{display:none !important;}');
    css.push('.zh-filtered{display:none !important;}');
    css.push('.zh-comment-hide{display:none !important;}');

    /* ---- 左右侧栏隐藏 ---- */
    if (c.hideSidebars) {
      css.push(HIDE_SIDEBARS + '{display:none !important;}');
    }

    /* ---- 分享此刻的想法 ---- */
    if (c.hideWriteArea) {
      css.push('html.zh-hide-write .zh-write-el,html.zh-hide-write .Topstory .WriteArea,html.zh-hide-write .Topstory-mainColumn .WriteArea,html.zh-hide-write .WriteArea{display:none !important;}');
    }

    /* ---- 左侧导航（首页 / 专栏 / 圈子 等） ---- */
    if (c.hideLeftNav) {
      css.push('html.zh-hide-leftnav aside.zh-leftnav-el,html.zh-hide-leftnav aside:has(> div > nav),' +
        'html.zh-hide-leftnav .GlobalLeftSideBar,html.zh-hide-leftnav [class*="GlobalLeftSideBar"],' +
        'html.zh-hide-leftnav [data-za-detail-view-path-module="LeftSideBar"]{display:none !important;}');
      css.push('html.zh-hide-leftnav,html.zh-hide-leftnav body,html.zh-hide-leftnav div:has(> div > .App-main),html.zh-hide-leftnav .App-main{--sidenav-width:0px !important;}');
    }

    /* ---- 右侧栏 + 页脚备案信息 ---- */
    if (c.hideSidebars) {
      css.push('html.zh-hide-side .zh-rightside-el,html.zh-hide-side footer,html.zh-hide-side .zh-footer-el,' +
        'html.zh-hide-side .ZhihuRights,html.zh-hide-side [class*="ZhihuRights"],html.zh-hide-side [class*="SignFlowHomepage-footer"],' +
        'html.zh-hide-side [class*="Homepage-footer"],html.zh-hide-side [class*="App-contentRights"],html.zh-hide-side [class*="App-rightsTitle"],' +
        'html.zh-hide-side footer [class*="Copyright"]' +
        '{display:none !important;}');
      css.push('html.zh-hide-side aside:not(.zh-leftnav-el):not(:has(nav)){display:none !important;}');
    }

    /* ---- 顶栏消息 / 私信（CSS 先行，JS 打标记兜底） ---- */
    if (c.hideMsgIcon) {
      css.push([
        'html.zh-hide-topmsg .zh-topmsg-el',
        'html.zh-hide-topmsg header.LeanAppHeaderBar [aria-label="通知"]',
        'html.zh-hide-topmsg header.LeanAppHeaderBar a[href*="/notifications"]',
        'html.zh-hide-topmsg header.LeanAppHeaderBar :is(button,a,[role="button"]):has(svg[class*="Bell"])',
        'html.zh-hide-topmsg header.AppHeader [aria-label="通知"]',
        'html.zh-hide-msg header.AppHeader .Popover:has(svg[class*="Bell"])',
        'html.zh-hide-msg header.AppHeader a[href*="/notifications"]'
      ].join(',') + '{display:none !important;}');
    }
    if (c.hideChatIcon) {
      css.push([
        'html.zh-hide-topchat .zh-topchat-el',
        'html.zh-hide-topchat header.LeanAppHeaderBar [aria-label="私信"]',
        'html.zh-hide-topchat header.LeanAppHeaderBar a[href*="/messages"]',
        'html.zh-hide-topchat header.LeanAppHeaderBar a[href*="/chat"]',
        'html.zh-hide-topchat header.LeanAppHeaderBar :is(button,a,[role="button"]):has(svg[class*="ChatBubble"])',
        'html.zh-hide-topchat header.LeanAppHeaderBar :is(button,a,[role="button"]):has(svg[class*="Chat"])',
        'html.zh-hide-msg header.AppHeader .Popover:has(svg[class*="ChatBubble"])',
        'html.zh-hide-msg header.AppHeader .Popover:has(svg.Zi--Comments)',
        'html.zh-hide-msg header.AppHeader a[href*="/messages"]',
        'html.zh-hide-msg header.AppHeader a[href*="/chat"]'
      ].join(',') + '{display:none !important;}');
    }

    /* ---- 页面宽度 / 居中 ---- */
    if (c.hideSidebars) {
      css.push([
        /* 旧版结构 */
        '.Topstory-container{width:var(--zh-w) !important;max-width:calc(100vw - 20px) !important;margin-left:auto !important;margin-right:auto !important;justify-content:center !important;}',
        '.Topstory-mainColumn{width:100% !important;max-width:100% !important;flex:1 1 auto !important;margin-right:0 !important;}',
        '.Question-main{width:var(--zh-w) !important;max-width:calc(100vw - 20px) !important;margin-left:auto !important;margin-right:auto !important;justify-content:center !important;}',
        '.Question-mainColumn{width:100% !important;max-width:100% !important;flex:1 1 auto !important;margin-right:0 !important;}',
        '.Search-container,.ContentLayout,.Club-container{width:var(--zh-w) !important;max-width:calc(100vw - 20px) !important;margin-left:auto !important;margin-right:auto !important;justify-content:center !important;}',
        '.SearchMain,.ContentLayout-mainColumn,.Club-mainColumn{width:100% !important;max-width:100% !important;flex:1 1 auto !important;margin-right:0 !important;}',
        '.CollectionsDetailPage{width:var(--zh-w) !important;max-width:calc(100vw - 20px) !important;margin-left:auto !important;margin-right:auto !important;justify-content:center !important;}',
        '.CollectionsDetailPage-mainColumn{width:100% !important;max-width:100% !important;flex:1 1 auto !important;}',
        '.zh-page-article .Post-NormalMain .Post-Header,.zh-page-article .Post-NormalMain > div,.zh-page-article .Post-NormalSub > div{width:var(--zh-w) !important;max-width:calc(100vw - 20px) !important;margin-left:auto !important;margin-right:auto !important;}',
        '.zh-page-article .Post-Main{padding-left:0 !important;}',
        /* 新版 T 形布局（2026-11 起）：左导航 aside + 顶栏 header.LeanAppHeaderBar，版心由 --container-* 变量控制 */
        'html.zh-hide-side.zh-hide-leftnav div:has(> div > .App-main){--container-main-column-width:var(--zh-w) !important;--container-width:var(--zh-w) !important;}',
        'html.zh-hide-side .App-main{max-width:calc(100vw - 20px) !important;margin-left:auto !important;margin-right:auto !important;}',
        'html.zh-hide-side :is(.Topstory-mainColumn,.Question-mainColumn,.SearchMain,.ContentLayout-mainColumn,.Club-mainColumn,.CollectionsDetailPage-mainColumn,.Post-NormalMain,.Post-Main,.Post-Row-Content-left,[class*="Topstory-mainColumn"],[class*="Question-mainColumn"],[class*="SearchMain"],[class*="Post-NormalMain"],[class*="Post-Main"]){width:min(var(--zh-w),100%) !important;max-width:calc(100vw - 20px) !important;flex:0 0 auto !important;margin-left:auto !important;margin-right:auto !important;align-self:center !important;box-sizing:border-box !important;}',
        'html.zh-hide-side :is(.QuestionHeader-content,[class*="QuestionHeader-content"]){width:min(var(--zh-w),100%) !important;max-width:calc(100vw - 20px) !important;margin-left:auto !important;margin-right:auto !important;box-sizing:border-box !important;}',
        'html.zh-hide-side .zh-centered-col{width:min(var(--zh-w),100%) !important;max-width:calc(100vw - 20px) !important;flex:0 0 auto !important;margin-left:auto !important;margin-right:auto !important;align-self:center !important;box-sizing:border-box !important;}',
        'html.zh-hide-side .zh-centered-wrap{width:min(var(--zh-w),100%) !important;max-width:calc(100vw - 20px) !important;margin-left:auto !important;margin-right:auto !important;box-sizing:border-box !important;grid-template-columns:minmax(0,1fr) !important;}',
        'html{overflow-y:scroll !important;}'
      ].join('\n'));
    }

    /* ---- 顶栏：间距与内容范围（2026 新版 LeanAppHeaderBar） ---- */
    (function () {
      var hc = c.header || {};
      var gapLogo = clampNum(hc.gapLogo, 0, 200, 28);
      var gapTabs = clampNum(hc.gapTabs, 2, 80, 22);
      var gapSearch = clampNum(hc.gapSearch, 0, 200, 24);
      var searchW = clampNum(hc.searchWidth, 160, 900, 360);
      var gapAct = clampNum(hc.gapActions, 0, 200, 16);
      var padX = clampNum(hc.padX, 0, 120, 20);
      var hdrMax = hc.align === 'full' ? '100%' : 'min(var(--zh-w, 1000px), 100%)';
      var hdrCenter = hc.dist !== 'right';
      var rows = ['header.zh-hdr-custom.zh-hdr-row', 'header.zh-hdr-custom .zh-hdr-row'];
      function hd(child) { return rows.map(function (r) { return r + ' > ' + child; }).join(','); }
      function hdTabs(inner) {
        return rows.map(function (r) {
          return [r + ' > .zh-hd-tabs' + inner, r + ' > .zh-hd-tabs .zh-hd-tabs-inner' + inner].join(',');
        }).join(',');
      }
      var searchNested = rows.map(function (r) {
        return [r + ' > .zh-hd-search form', r + ' > .zh-hd-search [class*="SearchBar"]', r + ' > .zh-hd-search [class*="searchBar"]'].join(',');
      }).join(',');
      css.push([
        rows.join(',') + '{display:flex !important;align-items:center !important;justify-content:' + (hdrCenter ? 'center' : 'flex-start') + ' !important;column-gap:0 !important;width:100% !important;max-width:' + hdrMax + ' !important;margin-left:auto !important;margin-right:auto !important;padding-left:' + padX + 'px !important;padding-right:' + padX + 'px !important;box-sizing:border-box !important;background-color:transparent !important;}',
        hd('.zh-hd-logo') + '{order:1 !important;flex:0 0 auto !important;margin:0 !important;padding:0 !important;}',
        hd('.zh-hd-tabs') + '{order:2 !important;flex:0 0 auto !important;display:flex !important;align-items:center !important;margin:0 0 0 ' + gapLogo + 'px !important;padding:0 !important;}',
        hdTabs('') + '{display:flex !important;align-items:center !important;gap:' + gapTabs + 'px !important;padding:0 !important;}',
        hdTabs(' > *') + '{margin-left:0 !important;margin-right:0 !important;}',
        hd('.zh-hd-search') + '{order:3 !important;flex:0 1 auto !important;width:' + searchW + 'px !important;max-width:' + searchW + 'px !important;min-width:140px !important;margin:0 0 0 ' + gapSearch + 'px !important;padding:0 !important;}',
        searchNested + '{width:100% !important;max-width:100% !important;box-sizing:border-box !important;}',
        hd('.zh-hd-actions') + '{order:4 !important;flex:0 0 auto !important;margin-top:0 !important;margin-bottom:0 !important;margin-right:0 !important;}',
        hd('.zh-hd-actions.zh-hd-actions-first') + '{margin-left:' + (hdrCenter ? gapAct + 'px' : 'auto') + ' !important;padding-left:' + (hdrCenter ? '0' : gapAct + 'px') + ' !important;}',
        hd('.zh-hd-actions:not(.zh-hd-actions-first)') + '{margin-left:' + gapAct + 'px !important;}'
      ].join('\n'));
    })();

    /* ---- 顶栏皮肤：颜色与主体（卡片）一致 + 搜索框/导航配色 ---- */
    css.push([
      'html.zh-hdr-theme header.LeanAppHeaderBar,html.zh-hdr-theme header[class*="LeanAppHeader"],html.zh-hdr-theme header.zh-hdr{background:var(--zh-hdr-bg) !important;border-color:var(--zh-border) !important;color:var(--zh-text) !important;-webkit-backdrop-filter:var(--zh-hdr-filter);backdrop-filter:var(--zh-hdr-filter);}',
      'html.zh-hdr-theme header.zh-hdr .zh-hdr-skin{background-color:transparent !important;}',
      'html.zh-hdr-theme header.zh-hdr .zh-hd-tabs a,html.zh-hdr-theme header.zh-hdr .zh-hd-tabs button,html.zh-hdr-theme header.zh-hdr .zh-hd-actions a,html.zh-hdr-theme header.zh-hdr .zh-hd-actions button{color:var(--zh-text) !important;}',
      'html.zh-hdr-theme header.zh-hdr .zh-hd-tabs a.is-active,html.zh-hdr-theme header.zh-hdr .zh-hd-tabs a.active,html.zh-hdr-theme header.zh-hdr .zh-hd-tabs a[aria-current],html.zh-hdr-theme header.zh-hdr .zh-hd-tabs button.is-active,html.zh-hdr-theme header.zh-hdr .zh-hd-tabs button[aria-current],html.zh-hdr-theme header.zh-hdr .zh-hd-tabs a:hover{color:var(--zh-accent) !important;}',
      'html.zh-hdr-theme header.zh-hdr .zh-hd-search form,html.zh-hdr-theme header.zh-hdr .zh-hd-search [class*="SearchBar"],html.zh-hdr-theme header.zh-hdr .zh-hd-search [class*="searchBar"],html.zh-hdr-theme header.zh-hdr .zh-hd-search[class*="SearchBar"]{background:var(--zh-input) !important;border-color:var(--zh-border) !important;box-shadow:none !important;}',
      'html.zh-hdr-theme header.zh-hdr .zh-hd-search input{background:transparent !important;color:var(--zh-text) !important;border-color:transparent !important;box-shadow:none !important;}',
      'html.zh-hdr-theme header.zh-hdr .zh-hd-search input::placeholder{color:var(--zh-text-2) !important;}'
    ].join('\n'));

    /* ---- 主题 / 背景色 ---- */
    css.push('html.zh-theme{background:' + p.bg + ' !important;color:' + p.text + ' !important;}');
    css.push('html.zh-theme body{background:' + (p.bgImage ? 'transparent' : p.bg) + ' !important;color:' + p.text + ' !important;}');

    /* ---- 自定义背景图片：固定铺满 + 图片不透明度 + 同色系渐变遮罩 ---- */
    if (p.bgImage) {
      var blurPx = Math.round(p.blur || 0);
      var bgInset = blurPx > 0 ? ('-' + (blurPx + 2) + 'px') : '0';
      css.push([
        'html.zh-bgimg{background:' + p.bgCss + ' !important;}',
        'html.zh-bgimg::before{content:"";position:fixed;top:' + bgInset + ';right:' + bgInset + ';bottom:' + bgInset + ';left:' + bgInset + ';z-index:-2;pointer-events:none;background-image:var(--zh-bg-img);background-size:cover;background-position:center center;background-repeat:no-repeat;opacity:var(--zh-bg-img-op);filter:blur(var(--zh-bg-blur));}',
        'html.zh-bgimg::after{content:"";position:fixed;top:0;right:0;bottom:0;left:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,' + rgbaStr(p.bgTop, p.overlayAlpha) + ' 0%,' + rgbaStr(p.bgMid, p.overlayAlpha) + ' 50%,' + rgbaStr(p.bgBottom, p.overlayAlpha) + ' 100%);}',
        'html.zh-bgimg body #root,html.zh-bgimg body #root > div,html.zh-bgimg body main,html.zh-bgimg .App,html.zh-bgimg .App-main,html.zh-bgimg .Topstory,html.zh-bgimg .QuestionPage,html.zh-bgimg .SearchPage,html.zh-bgimg .Post-Main{background:transparent !important;}'
      ].join('\n'));
    }
    if (c.theme !== 'default' || p.bgImage) {
      var surfaceBg = p.bgImage ? 'transparent' : p.bg;
      css.push([
        'html.zh-theme body #root,html.zh-theme body main,html.zh-theme .App,html.zh-theme .App-main,html.zh-theme .Topstory,html.zh-theme .QuestionPage,html.zh-theme .SearchPage,html.zh-theme .Post-Main{background:' + surfaceBg + ' !important;}',
        'html.zh-theme .AppHeader,html.zh-theme .AppHeader-inner,html.zh-theme .AppHeader-userInfo,html.zh-theme .AppHeader-profile{background:' + p.card + ' !important;border-color:' + p.border + ' !important;}',
        'html.zh-theme .AppHeader .Tabs-link,html.zh-theme .AppHeader a,html.zh-theme .AppHeader .Button,html.zh-theme .AppHeader-TabsLink{color:' + p.text + ' !important;}',
        'html.zh-theme .AppHeader .Tabs-link.is-active,html.zh-theme .AppHeader .Tabs-link:hover,html.zh-theme .AppHeader-TabsLink.is-active{color:' + p.accent + ' !important;}',
        'html.zh-theme .SearchBar input,html.zh-theme .SearchBar-input input,html.zh-theme .AppHeader input,html.zh-theme .Input-wrapper input,html.zh-theme .Input{background:' + p.input + ' !important;color:' + p.text + ' !important;border-color:' + p.border + ' !important;}',
        'html.zh-theme .SearchBar input::placeholder,html.zh-theme .AppHeader input::placeholder{color:' + p.text2 + ' !important;}',
        /* 阅读表面 */
        'html.zh-theme .Card,html.zh-theme .TopstoryItem,html.zh-theme .List-item,html.zh-theme .AnswerItem,html.zh-theme .SearchResult-Card,',
        'html.zh-theme .QuestionHeader,html.zh-theme .QuestionHeader-content,html.zh-theme .QuestionAnswer-content,',
        'html.zh-theme .Post-NormalMain,html.zh-theme .Post-Content,html.zh-theme .Post-RichTextContainer,',
        'html.zh-theme .CollectionsDetailPage-mainColumn,html.zh-theme .Modal-inner,html.zh-theme .Modal-content,',
        'html.zh-theme .Popover-content,html.zh-theme .Menu,html.zh-theme .zh-docked-modal .Modal',
        '{background-color:' + p.card + ' !important;color:' + p.text + ' !important;border-color:' + p.border + ' !important;}',
        'html.zh-theme .TopstoryItem .ContentItem,html.zh-theme .List-item .ContentItem,html.zh-theme .RichContent,html.zh-theme .RichContent-inner,html.zh-theme .Post-RichText,html.zh-theme .ContentItem-actions{background-color:transparent !important;}',
        'html.zh-theme .Question-mainColumn .List-item{background-color:' + p.card + ' !important;border:1px solid ' + p.border + ' !important;border-radius:12px !important;margin-bottom:10px !important;}',
        /* 文字 */
        'html.zh-theme .ContentItem-title,html.zh-theme .ContentItem-title a,html.zh-theme .QuestionHeader-title,html.zh-theme .Post-Title,',
        'html.zh-theme .RichText,html.zh-theme .RichContent,html.zh-theme .RichContent-inner,html.zh-theme .RichContent-inner .RichText,',
        'html.zh-theme .Post-RichText,html.zh-theme .Post-RichText .RichText,html.zh-theme .CommentContent,html.zh-theme .CommentContent .RichText,',
        'html.zh-theme .AuthorInfo-name,html.zh-theme .UserLink-link,html.zh-theme .ContentItem-meta,html.zh-theme .ContentItem-status,',
        'html.zh-theme .QuestionRichText,html.zh-theme .List-headerText,html.zh-theme .HotItem-title,html.zh-theme .List-item',
        '{color:' + p.text + ' !important;}',
        'html.zh-theme .RichContent a,html.zh-theme .RichContent-inner a,html.zh-theme .Post-RichText a,html.zh-theme .CommentContent a,html.zh-theme .LinkCard-title{color:' + p.link + ' !important;}',
        'html.zh-theme .ContentItem-meta,html.zh-theme .ContentItem-status,html.zh-theme .ContentItem-status a,html.zh-theme .AuthorInfo-detail,',
        'html.zh-theme .RichContent-collapsedText,html.zh-theme .ContentItem-action,html.zh-theme .Button--plain,html.zh-theme .CommentItemV2 a,html.zh-theme .CommentItemV2 .Button--plain,html.zh-theme .CommentItemV2{color:' + p.text2 + ' !important;}',
        'html.zh-theme .VoteButton--up{background-color:' + p.accent + ' !important;border-color:' + p.accent + ' !important;color:#fff !important;}',
        'html.zh-theme textarea,html.zh-theme .Modal-wrapper textarea,html.zh-theme .CommentEditor textarea{background:' + p.input + ' !important;color:' + p.text + ' !important;border-color:' + p.border + ' !important;}',
        'html.zh-theme .zh-docked-modal .Modal,html.zh-theme .zh-docked-modal .Modal-inner{background:' + p.card + ' !important;border-color:' + p.border + ' !important;}',
        'html.zh-theme .zh-type-badge{color:#fff !important;}',
        p.dark ? 'html.zh-theme .RichContent img,html.zh-theme .Post-RichText img{filter:brightness(.88) contrast(.96);}' : ''
      ].join('\n'));
    }

    /* ---- 推荐页卡片美化 ---- */
    if (c.beautifyFeed) {
      css.push([
        'html.zh-beautify .TopstoryItem{margin:0 0 12px !important;padding:18px 22px !important;background:var(--zh-card) !important;border:1px solid var(--zh-border) !important;border-radius:12px !important;box-shadow:0 1px 2px rgba(15,23,42,.03) !important;}',
        'html.zh-beautify .TopstoryItem .ContentItem{padding-left:0 !important;padding-right:0 !important;}',
        'html.zh-beautify .TopstoryItem .RichContent{margin-top:6px !important;}',
        'html.zh-beautify .TopstoryItem .ContentItem-title{font-weight:600 !important;margin-bottom:4px !important;}',
        'html.zh-beautify .TopstoryItem .ContentItem-actions{margin-top:8px !important;}',
        'html.zh-beautify .Topstory-recommend,html.zh-beautify .Topstory-follow{padding-top:8px !important;}'
      ].join('\n'));
    }

    /* ---- 悬停浅蓝聚焦框 ---- */
    if (c.hoverHighlight) {
      css.push([
        'html.zh-hover .TopstoryItem,html.zh-hover .QuestionPage .List-item,html.zh-hover .SearchMain .List-item{transition:box-shadow .18s ease,border-color .18s ease;}',
        'html.zh-hover .TopstoryItem:hover,html.zh-hover .QuestionPage .List-item:hover,html.zh-hover .SearchMain .List-item:hover{box-shadow:0 0 0 2px rgba(59,130,246,.34),0 6px 18px rgba(59,130,246,.12) !important;border-color:#9bc4ff !important;border-radius:12px !important;}'
      ].join('\n'));
    }

    /* ---- 信息流标签：与问题标题同一行（标签绝对定位在标题左侧，标题整体右移让位） ---- */
    var badgeTop = Math.max(0, Math.round(((Number(c.fonts.listTitle) || 18) * 1.45 - 22) / 2));
    css.push([
      '.zh-type-badge{display:inline-flex;align-items:center;justify-content:center;font-size:12px;line-height:22px;height:22px;padding:0 8px;border-radius:7px;margin-right:8px;font-weight:600;color:#fff !important;letter-spacing:.5px;white-space:nowrap;box-shadow:0 1px 2px rgba(15,23,42,.12);box-sizing:border-box;}',
      '.zh-type-answer{background:linear-gradient(135deg,#ff8370,#ec5b48);}.zh-type-article{background:linear-gradient(135deg,#14b87a,#00965e);}.zh-type-video{background:linear-gradient(135deg,#35b9f5,#0d93d6);}.zh-type-pin{background:linear-gradient(135deg,#b060c4,#8e3ca5);}.zh-type-question{background:linear-gradient(135deg,#6f56a0,#533b77);}',
      '.ContentItem-title.zh-has-badge,.ContentItem-title:has(> .zh-type-badge){position:relative !important;padding-left:48px !important;}',
      '.ContentItem-title > .zh-type-badge,.ContentItem-title.zh-has-badge > .zh-type-badge{position:absolute !important;left:0 !important;top:' + badgeTop + 'px !important;margin:0 !important;vertical-align:middle !important;z-index:1;}'
    ].join('\n'));

    /* ---- 注入按钮 ---- */
    css.push([
      '.zh-uninterest-btn{float:right;margin-left:10px;font-size:12px;padding:1px 9px;border-radius:12px;border:1px solid #d9dde3;background:transparent;color:#8590a6;cursor:pointer;font-weight:400;line-height:20px;transition:all .15s;}',
      '.zh-uninterest-btn:hover{color:#ec7259;border-color:#ec7259;background:rgba(236,114,89,.06);}',
      '.zh-block-author-btn,.zh-cmt-block-btn{font-size:12px;color:#8590a6;background:transparent;border:none;cursor:pointer;padding:0 4px;line-height:inherit;}',
      '.zh-block-author-btn{margin-left:auto;}',
      '.zh-block-author-btn:hover,.zh-cmt-block-btn:hover{color:#ec7259;}',
      '.zh-cmt-block-btn{margin-left:6px;padding:0 3px;}',
      /* 省略号「…」更多菜单：不感兴趣 / 屏蔽作者 */
      'html.zh-more-actions .zh-uninterest-btn,html.zh-more-actions .zh-block-author-btn,html.zh-more-actions .ContentItem-actions .zh-block-author-btn,html.zh-more-actions .ContentItem-title .zh-uninterest-btn{display:none !important;}',
      '.zh-more-wrap{position:relative;display:inline-flex;align-items:center;margin-left:4px;}',
      'html:not(.zh-more-actions) .zh-more-wrap{display:none !important;}',
      '.zh-more-btn{display:inline-flex;align-items:center;justify-content:center;width:38px;height:32px;padding:0 0 7px;border:none;border-radius:999px;background:rgba(120,120,128,.12);color:var(--zh-text-2,#6b7280);font-size:20px;font-weight:700;line-height:1;letter-spacing:1px;cursor:pointer;box-sizing:border-box;}',
      '.zh-more-btn:hover{background:rgba(120,120,128,.2);color:var(--zh-text,#1f2329);}',
      '.zh-more-menu{position:absolute;right:0;bottom:calc(100% + 8px);min-width:136px;padding:6px;background:var(--zh-card,#fff);border:1px solid var(--zh-border,#e5e7eb);border-radius:12px;box-shadow:0 12px 32px rgba(15,23,42,.18);display:none;z-index:80;box-sizing:border-box;}',
      '.zh-more-wrap.is-open .zh-more-menu{display:block;}',
      '.zh-more-menu button{display:flex !important;align-items:center !important;justify-content:flex-start !important;gap:8px !important;width:100% !important;min-width:0 !important;height:34px !important;margin:0 !important;padding:0 10px !important;border:none !important;border-radius:8px !important;background:transparent !important;color:var(--zh-text,#1f2329) !important;font-size:13px !important;font-weight:500 !important;line-height:1 !important;text-align:left !important;white-space:nowrap !important;box-shadow:none !important;cursor:pointer !important;transform:none !important;letter-spacing:0 !important;}',
      '.zh-more-menu button:hover{background:rgba(120,120,128,.12) !important;}',
      '.zh-more-menu .zh-more-danger{color:#ec7259 !important;}',
      /* 发布时间移到右下角 */
      '.zh-time-src{display:none !important;}',
      '.zh-time-inline{margin-left:auto !important;align-self:center !important;order:99 !important;font-size:12px !important;line-height:32px !important;color:var(--zh-text-2,#8590a6) !important;white-space:nowrap !important;padding-left:8px !important;font-weight:400 !important;letter-spacing:0 !important;}',
      /* 重复的「收起」只保留一个 */
      '.zh-dup-collapse{display:none !important;}'
    ].join('\n'));

    /* ---- iOS 风格操作栏（赞同 / 反对 / 评论 / 收藏 / 分享） ---- */
    if (c.iosActions) {
      css.push([
        'html.zh-ios-actions .ContentItem-actions{display:flex !important;align-items:center !important;flex-wrap:wrap !important;gap:8px !important;padding:10px 0 4px !important;margin-top:10px !important;border-top:1px solid rgba(120,120,128,.14) !important;background:transparent !important;}',
        'html.zh-ios-actions .ContentItem-actions > div{display:flex !important;align-items:center !important;gap:8px !important;margin:0 !important;padding:0 !important;}',
        'html.zh-ios-actions .ContentItem-actions .Button,html.zh-ios-actions .ContentItem-actions button,html.zh-ios-actions .ContentItem-actions [role="button"]{display:inline-flex !important;align-items:center !important;justify-content:center !important;gap:5px !important;width:auto !important;min-width:0 !important;height:32px !important;line-height:1 !important;margin:0 !important;padding:0 12px !important;border:none !important;border-radius:999px !important;background:rgba(120,120,128,.12) !important;color:var(--zh-text-2,#6b7280) !important;font-size:13px !important;font-weight:500 !important;letter-spacing:0 !important;white-space:nowrap !important;box-shadow:none !important;text-shadow:none !important;cursor:pointer !important;transition:background .16s ease,color .16s ease,transform .12s ease !important;}',
        'html.zh-ios-actions .ContentItem-actions .Button:hover,html.zh-ios-actions .ContentItem-actions button:hover,html.zh-ios-actions .ContentItem-actions [role="button"]:hover{background:rgba(120,120,128,.2) !important;color:var(--zh-text,#1f2937) !important;}',
        'html.zh-ios-actions .ContentItem-actions .Button:active,html.zh-ios-actions .ContentItem-actions button:active,html.zh-ios-actions .ContentItem-actions [role="button"]:active{transform:scale(.96) !important;}',
        'html.zh-ios-actions .ContentItem-actions .VoteButton--up{background:var(--zh-act-vote-grad,linear-gradient(180deg,#2e9dff 0%,#007aff 100%)) !important;color:#fff !important;padding:0 16px !important;font-weight:600 !important;box-shadow:0 1px 3px var(--zh-act-vote-shadow,rgba(0,122,255,.28)),inset 0 1px 0 rgba(255,255,255,.22) !important;}',
        'html.zh-ios-actions .ContentItem-actions .VoteButton--up:hover{background:var(--zh-act-vote-grad,linear-gradient(180deg,#2e9dff 0%,#007aff 100%)) !important;color:#fff !important;filter:brightness(.94);}',
        'html.zh-ios-actions .ContentItem-actions .VoteButton--up svg{fill:#fff !important;}',
        /* 评论 / 收藏：按设置的颜色着色 + 同色浅底 */
        'html.zh-ios-actions .ContentItem-actions button:has(.Zi--Comment),html.zh-ios-actions .ContentItem-actions .Button:has(.Zi--Comment),html.zh-ios-actions .ContentItem-actions [role="button"]:has(.Zi--Comment){background:var(--zh-act-comment-bg,rgba(120,120,128,.12)) !important;color:var(--zh-act-comment,#6b7280) !important;}',
        'html.zh-ios-actions .ContentItem-actions button:has(.Zi--Comment):hover,html.zh-ios-actions .ContentItem-actions .Button:has(.Zi--Comment):hover,html.zh-ios-actions .ContentItem-actions [role="button"]:has(.Zi--Comment):hover{background:var(--zh-act-comment-bg-hover,rgba(120,120,128,.2)) !important;color:var(--zh-act-comment,#6b7280) !important;}',
        'html.zh-ios-actions .ContentItem-actions button:has(.Zi--Star),html.zh-ios-actions .ContentItem-actions .Button:has(.Zi--Star),html.zh-ios-actions .ContentItem-actions [role="button"]:has(.Zi--Star),html.zh-ios-actions .ContentItem-actions .CollectButton{background:var(--zh-act-collect-bg,rgba(120,120,128,.12)) !important;color:var(--zh-act-collect,#6b7280) !important;}',
        'html.zh-ios-actions .ContentItem-actions button:has(.Zi--Star):hover,html.zh-ios-actions .ContentItem-actions .Button:has(.Zi--Star):hover,html.zh-ios-actions .ContentItem-actions [role="button"]:has(.Zi--Star):hover,html.zh-ios-actions .ContentItem-actions .CollectButton:hover{background:var(--zh-act-collect-bg-hover,rgba(120,120,128,.2)) !important;color:var(--zh-act-collect,#6b7280) !important;}',
        'html.zh-ios-actions .ContentItem-actions .zh-more-btn{width:38px !important;padding:0 0 7px !important;font-size:20px !important;letter-spacing:1px !important;}',
        'html.zh-ios-actions .ContentItem-actions .zh-more-menu button{display:flex !important;align-items:center !important;justify-content:flex-start !important;width:100% !important;height:34px !important;padding:0 10px !important;border-radius:8px !important;background:transparent !important;color:var(--zh-text,#1f2329) !important;font-size:13px !important;font-weight:500 !important;line-height:1 !important;box-shadow:none !important;transform:none !important;}',
        'html.zh-ios-actions .ContentItem-actions .zh-more-menu button:hover{background:rgba(120,120,128,.12) !important;color:var(--zh-text,#1f2329) !important;}',
        'html.zh-ios-actions .ContentItem-actions .zh-more-menu .zh-more-danger,html.zh-ios-actions .ContentItem-actions .zh-more-menu .zh-more-danger:hover{color:#ec7259 !important;background:transparent !important;}',
        'html.zh-ios-actions .ContentItem-actions .zh-more-menu .zh-more-danger:hover{background:rgba(236,114,89,.08) !important;}',
        'html.zh-ios-actions .ContentItem-actions .VoteButton--down{background:rgba(120,120,128,.12) !important;color:#8e8e93 !important;padding:0 12px !important;}',
        'html.zh-ios-actions .ContentItem-actions .VoteButton--down:hover{background:rgba(120,120,128,.2) !important;color:#48484a !important;}',
        'html.zh-ios-actions .ContentItem-actions svg,html.zh-ios-actions .ContentItem-actions .Zi,html.zh-ios-actions .ContentItem-actions [class*="Zi--"]{width:17px !important;height:17px !important;margin:0 !important;flex:0 0 auto !important;fill:currentColor !important;vertical-align:middle !important;}',
        'html.zh-ios-actions .ContentItem-actions button > span,html.zh-ios-actions .ContentItem-actions .Button > span{font-size:13px !important;line-height:1 !important;}',
        'html.zh-ios-actions .ContentItem-actions .Button.is-active,html.zh-ios-actions .ContentItem-actions button.is-active,html.zh-ios-actions .ContentItem-actions [aria-pressed="true"]{background:rgba(0,122,255,.12) !important;color:#007aff !important;}',
        'html.zh-ios-actions .ContentItem-actions .zh-block-author-btn{background:transparent !important;color:#9aa0a6 !important;height:28px !important;padding:0 6px !important;font-size:12px !important;margin-left:auto !important;}',
        'html.zh-ios-actions .ContentItem-actions .zh-block-author-btn:hover{color:#ec7259 !important;background:rgba(236,114,89,.08) !important;}',
        'html.zh-ios-actions .ContentItem-actions.is-fixed,html.zh-ios-actions .ContentItem-actions.Sticky{background:var(--zh-card,#fff) !important;padding:10px 14px !important;border-top:none !important;border-radius:16px !important;box-shadow:0 8px 28px rgba(15,23,42,.14) !important;}'
      ].join('\n'));
    }

    /* ---- 去掉操作栏外框：融入问答卡片 ---- */
    if (c.flatActions) {
      css.push([
        'html.zh-flat-actions .ContentItem-actions,',
        'html.zh-flat-actions .RichContent-actions,',
        'html.zh-flat-actions [class*="ContentItem-actions"],',
        'html.zh-flat-actions [class*="RichContent-actions"],',
        'html.zh-flat-actions :not(.TopstoryItem):not(.List-item):not(.ContentItem):not(body):has(> .ContentItem-actions),',
        'html.zh-flat-actions :not(.TopstoryItem):not(.List-item):not(.ContentItem):not(body):has(> .RichContent-actions){background:transparent !important;border:none !important;box-shadow:none !important;outline:none !important;border-radius:0 !important;margin-left:0 !important;margin-right:0 !important;}',
        'html.zh-flat-actions :not(.TopstoryItem):not(.List-item):not(.ContentItem):not(body):has(> .ContentItem-actions),html.zh-flat-actions :not(.TopstoryItem):not(.List-item):not(.ContentItem):not(body):has(> .RichContent-actions){padding-left:0 !important;padding-right:0 !important;}',
        'html.zh-flat-actions .ContentItem-actions,html.zh-flat-actions .RichContent-actions{padding:10px 0 2px !important;margin-top:8px !important;margin-bottom:0 !important;width:auto !important;}',
        'html.zh-flat-actions .ContentItem-actions.is-fixed,html.zh-flat-actions .ContentItem-actions.is-bottom,html.zh-flat-actions .ContentItem-actions.Sticky,html.zh-flat-actions .RichContent-actions.is-fixed{background:transparent !important;border:none !important;border-radius:0 !important;box-shadow:none !important;padding:10px 0 2px !important;}'
      ].join('\n'));
    }

    /* ---- 收起 / 展开 ---- */
    if (c.clickBlankCollapse) {
      css.push([
        '.zh-collapsed .zh-inline-comments,.zh-collapsed .CommentListV2{display:none !important;}',
        '.zh-collapsed .RichContent{position:relative !important;max-height:108px !important;overflow:hidden !important;}',
        '.zh-collapsed .RichContent-inner{max-height:100px !important;overflow:hidden !important;}',
        '.zh-collapsed .RichContent::after{content:"";position:absolute;left:0;right:0;bottom:0;height:36px;background:linear-gradient(rgba(255,255,255,0),var(--zh-card,#fff));pointer-events:none;}',
        '.zh-collapsed .Post-RichTextContainer{position:relative !important;max-height:116px !important;overflow:hidden !important;}',
        '.zh-collapsed .Post-RichTextContainer::after{content:"";position:absolute;left:0;right:0;bottom:0;height:36px;background:linear-gradient(rgba(255,255,255,0),var(--zh-card,#fff));pointer-events:none;}',
        '.zh-collapsed::after{content:"已收起 · 点击左右空白处展开";display:block !important;padding:8px 4px 4px !important;font-size:13px !important;color:#9aa0a6 !important;line-height:1.5;}',
        '@keyframes zhFlash{0%,100%{opacity:0}50%{opacity:1}}',
        '.zh-flash-overlay{position:absolute;pointer-events:none;background:rgba(255,200,60,.28);z-index:9999;border-radius:8px;animation:zhFlash .45s ease-in-out 2;}',
        'html.zh-anchor-freeze,html.zh-anchor-freeze body{overflow-anchor:none !important;}',
        '.zh-force-hidden{display:none !important;}'
      ].join('\n'));
    }

    /* ---- 黑名单：内容替换为 * ---- */
    css.push([
      '.zh-blockstar .RichContent,.zh-blockstar .ContentItem-actions,.zh-blockstar .ContentItem-title{display:none !important;}',
      '.zh-star-placeholder{padding:16px 0 12px;color:#8590a6;font-size:14px;line-height:1.6;}',
      '.zh-comment-star .CommentContent{font-size:0 !important;}',
      '.zh-comment-star .CommentContent > *{display:none !important;}',
      '.zh-comment-star .CommentContent::before{content:"*** 该评论来自黑名单用户 ***";font-size:14px;color:#8590a6;}'
    ].join('\n'));

    /* ---- 评论内嵌展开（不弹窗） ---- */
    if (c.inlineComments) {
      css.push([
        '.zh-docked-modal{display:block !important;position:absolute !important;right:auto !important;bottom:auto !important;height:auto !important;max-height:none !important;overflow:visible !important;background:transparent !important;z-index:60 !important;pointer-events:auto !important;align-items:flex-start !important;justify-content:flex-start !important;inset:auto !important;transform:none !important;}',
        '.zh-docked-modal .Modal-backdrop,.zh-docked-modal [class*="backdrop"],.zh-docked-modal [class*="Backdrop"]{display:none !important;}',
        '.zh-docked-modal > *:not(.Modal-backdrop):not([class*="backdrop"]):not([class*="Backdrop"]){position:static !important;top:auto !important;left:auto !important;right:auto !important;bottom:auto !important;transform:none !important;margin:0 !important;max-height:none !important;}',
        '.zh-docked-modal .Modal,.zh-docked-modal .CommentListModal,.zh-docked-modal [class*="Modal-modal"],.zh-docked-modal [role="dialog"]{position:static !important;top:auto !important;left:auto !important;right:auto !important;bottom:auto !important;transform:none !important;margin:0 !important;width:100% !important;max-width:none !important;height:auto !important;max-height:none !important;min-height:0 !important;border-radius:12px !important;overflow:hidden !important;box-shadow:0 4px 20px rgba(15,23,42,.12) !important;background:var(--zh-card,#fff) !important;border:1px solid var(--zh-border,#e5e7eb) !important;outline:none !important;}',
        '.zh-docked-modal > div:empty,.zh-docked-modal .zh-dock-backdrop{display:none !important;}',
        '.zh-docked-modal .CommentListModal [aria-label="关闭"]{right:8px !important;top:8px !important;z-index:5 !important;}',
        '.zh-docked-modal .CommentListModal [aria-label="关闭"]{right:8px !important;top:8px !important;z-index:5 !important;}',
        '.zh-docked-modal .zh-dock-static{position:static !important;top:auto !important;left:auto !important;right:auto !important;bottom:auto !important;transform:none !important;margin:0 !important;width:100% !important;max-width:none !important;height:auto !important;max-height:none !important;}',
        '.zh-docked-modal .Modal-inner{height:auto !important;max-height:none !important;background:transparent !important;padding-bottom:4px !important;}',
        '.zh-docked-modal .Modal-content{height:auto !important;max-height:70vh !important;overflow-y:auto !important;padding-bottom:4px !important;}',
        '.zh-comment-spacer{width:100%;height:0;pointer-events:none;}',
        '.zh-force-hidden{display:none !important;}'
      ].join('\n'));
    }

    /* ---- 评论区：隐藏回复输入框（理性发言，友善互动） ---- */
    if (c.hideReplyBox) {
      css.push([
        'html.zh-hide-reply .zh-reply-box,',
        'html.zh-hide-reply .CommentEditor,',
        'html.zh-hide-reply .CommentEditorV2,',
        'html.zh-hide-reply [class*="CommentEditor"],',
        'html.zh-hide-reply [class*="ReplyEditor"],',
        'html.zh-hide-reply .zh-docked-modal .CommentListModal :is(div,form,section):has(> textarea),',
        'html.zh-hide-reply .zh-docked-modal .CommentListModal :is(div,form,section):has(> [contenteditable="true"])',
        '{display:none !important;}'
      ].join('\n'));
    }

    /* ---- 评论区：隐藏外框线（边框 / 阴影 / 轮廓） ---- */
    if (c.hideCommentFrame && c.inlineComments) {
      css.push([
        'html.zh-hide-comment-frame .zh-docked-modal,',
        'html.zh-hide-comment-frame .zh-docked-modal > *:not(.zh-dock-backdrop),',
        'html.zh-hide-comment-frame .zh-docked-modal .Modal,',
        'html.zh-hide-comment-frame .zh-docked-modal .CommentListModal,',
        'html.zh-hide-comment-frame .zh-docked-modal .zh-dock-card,',
        'html.zh-hide-comment-frame .zh-docked-modal [class*="Modal-modal"],',
        'html.zh-hide-comment-frame .zh-docked-modal [role="dialog"],',
        'html.zh-hide-comment-frame .zh-docked-modal .Modal-inner,',
        'html.zh-hide-comment-frame .zh-docked-modal .Modal-content,',
        'html.zh-hide-comment-frame .zh-docked-modal .zh-dock-static',
        '{border:none !important;box-shadow:none !important;outline:none !important;}'
      ].join('\n'));
    }

    /* ---- 评论区：与问答无缝衔接成一个整体 ---- */
    if (c.mergeComments && c.inlineComments) {
      // 同时开启「隐藏外框线」时：只保留卡片底色与圆角延伸，不要任何描边和阴影
      var mergeBox = c.hideCommentFrame
        ? 'border:none !important;box-shadow:none !important;outline:none !important;'
        : 'border:1px solid var(--zh-border,#e5e7eb) !important;border-top:none !important;box-shadow:0 8px 20px rgba(15,23,42,.07) !important;outline:none !important;';
      css.push([
        'html.zh-merge-comments .zh-card-with-comments.zh-card-with-comments{border-bottom-left-radius:0 !important;border-bottom-right-radius:0 !important;border-bottom-color:transparent !important;margin-bottom:0 !important;}',
        'html.zh-merge-comments.zh-hover .zh-card-with-comments.zh-card-with-comments:hover{box-shadow:none !important;border-color:var(--zh-border,#e5e7eb) !important;border-bottom-color:transparent !important;}',
        'html.zh-merge-comments .zh-docked-modal .Modal,',
        'html.zh-merge-comments .zh-docked-modal .CommentListModal,',
        'html.zh-merge-comments .zh-docked-modal .zh-dock-card,',
        'html.zh-merge-comments .zh-docked-modal [class*="Modal-modal"],',
        'html.zh-merge-comments .zh-docked-modal [role="dialog"]{' + mergeBox + 'border-radius:0 0 12px 12px !important;background:var(--zh-card,#fff) !important;}',
        'html.zh-merge-comments .zh-docked-modal .Modal:not(.zh-dock-card),html.zh-merge-comments .zh-docked-modal .CommentListModal:not(.zh-dock-card),html.zh-merge-comments .zh-docked-modal [class*="Modal-modal"]:not(.zh-dock-card),html.zh-merge-comments .zh-docked-modal [role="dialog"]:not(.zh-dock-card){border:none !important;border-radius:0 !important;box-shadow:none !important;background:transparent !important;}',
        'html.zh-merge-comments .zh-docked-modal .Modal-inner,html.zh-merge-comments .zh-docked-modal .Modal-content{background:transparent !important;border:none !important;box-shadow:none !important;}',
        'html.zh-merge-comments .zh-docked-modal .Modal-content{padding:14px var(--zh-dock-pad,22px) 18px !important;}',
        'html.zh-merge-comments .zh-docked-modal .Modal-inner{padding-bottom:0 !important;height:auto !important;}',
        'html.zh-merge-comments .zh-docked-modal .CommentTopbar{padding-right:36px !important;}'
      ].join('\n'));
    }

    /* ---- 操作栏：单独隐藏 赞同 / 反对 / 评论 / 收藏 / 喜欢 / 感谢✨ / 分享 / 更多 / 收起 / 其他 ---- */
    (function () {
      var ah = c.actionHide || {};
      var defs = [
        ['vote', 'up'], ['downvote', 'down'], ['comment', 'comment'], ['collect', 'collect'],
        ['like', 'like'], ['thank', 'thank'], ['share', 'share'], ['more', 'more'],
        ['collapse', 'collapse'], ['other', 'other']
      ];
      var parts = [];
      defs.forEach(function (d) {
        if (!ah[d[0]]) return;
        var f = 'zh-act-hide-' + d[1], k = 'zh-act-' + d[1];
        parts.push('html.' + f + ' .' + k);
        parts.push('html.' + f + ' .ContentItem-actions .' + k);
        parts.push('html.' + f + ' .RichContent-actions .' + k);
        parts.push('html.zh-ios-actions.' + f + ' .ContentItem-actions .' + k);
        parts.push('html.zh-ios-actions.' + f + ' .RichContent-actions .' + k);
      });
      if (parts.length) css.push(parts.join(',') + '{display:none !important;}');
      if (ah.moreMenu) css.push('html.zh-act-hide-more-menu .zh-more-wrap{display:none !important;}');
    })();

    /* ---- 字号 ---- */
    css.push([
      ':root{--zh-fs-lt:' + (Number(c.fonts.listTitle) || 18) + 'px;--zh-fs-lc:' + (Number(c.fonts.listContent) || 16) + 'px;',
      '--zh-fs-at:' + (Number(c.fonts.answerTitle) || 18) + 'px;--zh-fs-ac:' + (Number(c.fonts.answerContent) || 16) + 'px;',
      '--zh-fs-artt:' + (Number(c.fonts.articleTitle) || 26) + 'px;--zh-fs-artc:' + (Number(c.fonts.articleContent) || 16) + 'px;',
      '--zh-lh:' + (Number(c.fonts.lineHeight) || 1.75) + ';}',
      'html.zh-typo .TopstoryItem .ContentItem-title,html.zh-typo .SearchMain .ContentItem-title{font-size:var(--zh-fs-lt) !important;line-height:1.45 !important;}',
      'html.zh-typo .TopstoryItem .ContentItem-title a,html.zh-typo .SearchMain .ContentItem-title a{font-size:inherit !important;}',
      'html.zh-typo .TopstoryItem .RichContent-inner,html.zh-typo .TopstoryItem .RichContent-inner .RichText,html.zh-typo .TopstoryItem .RichContent-inner .ztext,html.zh-typo .SearchMain .RichContent-inner,html.zh-typo .SearchMain .RichContent-inner .RichText{font-size:var(--zh-fs-lc) !important;line-height:var(--zh-lh) !important;}',
      'html.zh-typo .QuestionPage .RichContent-inner,html.zh-typo .QuestionPage .RichContent-inner .RichText,html.zh-typo .QuestionPage .RichContent-inner .ztext{font-size:var(--zh-fs-ac) !important;line-height:var(--zh-lh) !important;}',
      'html.zh-typo .QuestionPage .ContentItem-title{font-size:var(--zh-fs-at) !important;}',
      'html.zh-typo .Post-Title{font-size:var(--zh-fs-artt) !important;line-height:1.4 !important;}',
      'html.zh-typo .Post-RichTextContainer,html.zh-typo .Post-RichText,html.zh-typo .Post-RichText .RichText{font-size:var(--zh-fs-artc) !important;line-height:var(--zh-lh) !important;}'
    ].join('\n'));

    /* ---- 图片 / 视频尺寸 ---- */
    if (c.media) {
      var mh = Number(c.media.imgMaxHeight) || 0;
      var mw = Number(c.media.imgMaxWidth) || 0;
      var vh = Number(c.media.videoMaxHeight) || 0;
      var liw = Number(c.media.listImgWidth) || 0;
      css.push([
        'html.zh-media .RichContent-inner img:not(.eeimg):not([src*="equation"]),html.zh-media .Post-RichText img:not(.eeimg):not([src*="equation"]){max-width:' + (mw > 0 ? mw + 'px' : '100%') + ' !important;' + (mh > 0 ? 'max-height:' + mh + 'px !important;' : '') + 'height:auto !important;width:auto !important;object-fit:contain;}',
        vh > 0 ? 'html.zh-media .RichContent video,html.zh-media .Post-RichText video,html.zh-media .ZVideoItem-video,html.zh-media .VideoAnswerPlayer{max-height:' + vh + 'px !important;max-width:100% !important;}' : '',
        liw > 0 ? 'html.zh-media .TopstoryItem .RichContent img:not(.eeimg),html.zh-media .SearchMain .RichContent img:not(.eeimg){width:' + liw + 'px !important;max-width:100% !important;height:auto !important;}' : ''
      ].join('\n'));
    }

    return css.filter(Boolean).join('\n');
  }

  function updateCSS() {
    ensureStyleEl().textContent = buildCSS();
  }

  /* =====================================================================
   * 5. 顶栏处理
   * ===================================================================== */
  var EXTRA_TAB_PATHS = ['/column-square', '/ring-feeds', '/project/square', '/fiore/h5/vip-web', '/creator'];
  var EXTRA_TAB_LABELS = ['首页', '专栏', '圈子', '直答', 'AI Works', 'AI搜索', '盐言故事', '故事', '付费咨询', '知学堂', '更多', '发现', '视频', '直播', '创作中心'];

  function cleanLabel(s) { return String(s || '').replace(/\s+/g, '').trim(); }

  function getTopHeaders() {
    var nodes = $$('header.LeanAppHeaderBar, header[class*="LeanAppHeader"], header.AppHeader, .AppHeader, header, [class*="TopNavBar"]');
    return nodes.filter(function (el) {
      return !nodes.some(function (other) { return other !== el && other.contains(el); });
    });
  }

  function markTopIcon(el, kind) {
    if (!el || !el.classList || !el.tagName) return;
    if (/^(HTML|BODY|MAIN|HEADER|NAV)$/.test(el.tagName)) return;
    var cls = kind === 'msg' ? 'zh-topmsg-el' : 'zh-topchat-el';
    el.classList.add(cls);
    var wrap = el.closest('.Popover, [class*="Popover"]');
    if (wrap && wrap.classList && wrap.tagName !== 'BODY') wrap.classList.add(cls);
    // 如果外层只有一个子元素（纯图标占位 div），一并隐藏，避免留白
    var cur = el;
    for (var i = 0; i < 2; i++) {
      var p = cur.parentElement;
      if (!p || p.tagName !== 'DIV' || p.id === 'root' || p.querySelector('header, nav, form, input')) break;
      if (p.children.length !== 1) break;
      if (cleanLabel(p.textContent).length > 12) break;
      try { if (p.getBoundingClientRect().height > 140) break; } catch (e) { break; }
      p.classList.add(cls);
      cur = p;
    }
  }

  function tagTopIcons() {
    getTopHeaders().forEach(function (header) {
      // aria-label / title / 短文本
      $$('button, a, [role="button"], [role="menuitem"], [aria-label], [title]', header).forEach(function (el) {
        if (el.closest('form, .SearchBar')) return;
        var txt = cleanLabel(el.textContent);
        if (txt.length > 8) txt = '';
        var label = (el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || '') + ' ' + txt;
        if (/私信|发私信/.test(label)) { markTopIcon(el, 'chat'); return; }
        if (/通知|消息|未读消息/.test(label)) { markTopIcon(el, 'msg'); return; }
        var href = el.getAttribute('href') || '';
        if (/^\/(messages|chat)([/?#]|$)/.test(href)) markTopIcon(el, 'chat');
        else if (/^\/notifications([/?#]|$)/.test(href)) markTopIcon(el, 'msg');
      });
      // 图标（svg / img / Zi 图标字体）
      $$('svg, img, [class*="Zi--"], [class*="ZDI--"]', header).forEach(function (icon) {
        var cls = (icon.getAttribute('class') || '') + ' ' + (icon.getAttribute('data-icon') || '') + ' ' + (icon.getAttribute('aria-label') || '');
        var kind = '';
        if (/Bell|Notification|Zi--Bell|消息|通知/i.test(cls)) kind = 'msg';
        else if (/ChatBubble|Zi--Chat|ZDI--Chat|私信/i.test(cls)) kind = 'chat';
        if (!kind) return;
        var target = icon.closest('button, a, [role="button"], .Popover, [class*="Popover"]');
        if (!target || !header.contains(target)) target = icon.parentElement;
        markTopIcon(target, kind);
      });
    });
  }

  function hrefPath(el) {
    var raw = el.getAttribute('href') || '';
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
      try { return new URL(raw).pathname; } catch (e) { return raw; }
    }
    if (raw.charAt(0) === '/') return raw.split(/[?#]/)[0];
    if (raw) return '/' + raw.split(/[?#]/)[0];
    try { return new URL(el.href, location.href).pathname; } catch (e) { return ''; }
  }

  function filterTopTabs() {
    if (!cfg.keepOnlyMainTabs) return;
    var allowed = { '': 1, '/': 1, '/follow': 1, '/hot': 1 };
    getTopHeaders().forEach(function (header) {
      $$('a[href], button', header).forEach(function (el) {
        if (el.closest('form, .SearchBar')) return;
        if (el.classList.contains('zh-topmsg-el') || el.classList.contains('zh-topchat-el')) return;
        var text = cleanLabel(el.textContent);
        if (EXTRA_TAB_LABELS.indexOf(text) >= 0) { el.classList.add('zh-hidden-el'); return; }
        if (el.tagName === 'A') {
          var path = hrefPath(el);
          var isExtra = EXTRA_TAB_PATHS.some(function (p) { return path === p || path.indexOf(p + '/') === 0; });
          var inTabs = !!(el.closest('.AppHeader-Tabs, .AppHeader-Tab, .AppHeader-nav, nav, [class*="Tabs"], [class*="Tab"]'));
          if (isExtra) { el.classList.add('zh-hidden-el'); return; }
          if (inTabs && !allowed[path]) { el.classList.add('zh-hidden-el'); return; }
          // 「首页」和「推荐」href 都是 "/"，按文案区分：保留推荐，隐藏首页
          if (inTabs && path === '/' && text && text !== '推荐' && text !== '知乎') el.classList.add('zh-hidden-el');
        }
      });
    });
  }

  /* ---- 新版顶栏：识别 Logo / 导航 / 搜索框 / 头像，为间距布局打标 ---- */
  function hdrDirectChild(container, el) {
    var cur = el;
    while (cur && cur.parentElement && cur.parentElement !== container) cur = cur.parentElement;
    return (cur && cur.parentElement === container) ? cur : null;
  }

  function hdrCommonAncestor(els, root) {
    var list = [];
    els.forEach(function (e) {
      if (!e || (e !== root && !root.contains(e))) return;
      if (list.some(function (x) { return x === e || x.contains(e); })) return;
      list = list.filter(function (x) { return !e.contains(x); });
      list.push(e);
    });
    if (!list.length) return null;
    var chain = [];
    for (var c = list[0]; c && c !== root; c = c.parentElement) chain.push(c);
    var common = chain;
    for (var i = 1; i < list.length && common.length; i++) {
      var hit = -1;
      for (var j = 0; j < common.length; j++) {
        if (common[j] === list[i] || common[j].contains(list[i])) { hit = j; break; }
      }
      if (hit < 0) return root;
      common = common.slice(hit);
    }
    return common.length ? common[0] : root;
  }

  function tagHeaderLayout() {
    var headers = $$('header.LeanAppHeaderBar, header[class*="LeanAppHeader"]');
    headers.forEach(function (header) {
      if (header.closest('#zh-panel-mask')) return;
      header.classList.add('zh-hdr');
      $$('.zh-hdr-row, .zh-hdr-skin, .zh-hd-logo, .zh-hd-tabs, .zh-hd-tabs-inner, .zh-hd-search, .zh-hd-actions, .zh-hd-actions-first', header).forEach(function (n) {
        n.classList.remove('zh-hdr-row', 'zh-hdr-skin', 'zh-hd-logo', 'zh-hd-tabs', 'zh-hd-tabs-inner', 'zh-hd-search', 'zh-hd-actions', 'zh-hd-actions-first');
      });
      header.classList.remove('zh-hdr-custom', 'zh-hdr-row', 'zh-hdr-skin');

      // 搜索框
      var input = header.querySelector('input[type="search"], input[placeholder*="搜索"], input[name="q"], form input[type="text"]');
      var searchBase = input ? (input.closest('form, [class*="SearchBar"], [class*="searchBar"], [class*="SearchInput"]') || input.parentElement || input) : null;
      if (!searchBase) {
        var sbCands = $$('[class*="SearchBar"], [class*="searchBar"], form[action*="search"]', header).filter(function (el) {
          try { return isVisible(el) && el.getBoundingClientRect().width > 80; } catch (e) { return false; }
        });
        if (sbCands.length) searchBase = sbCands[0];
      }

      // 导航：关注 / 推荐 / 热榜
      var tabLinks = $$('a[href], button, [role="tab"]', header).filter(function (el) {
        if (el.closest('form')) return false;
        if (searchBase && (searchBase === el || searchBase.contains(el))) return false;
        var txt = cleanLabel(el.textContent);
        if (txt === '知乎' || /logo/i.test(String(el.className || ''))) return false;
        if (/^(关注|推荐|热榜|首页)$/.test(txt)) return true;
        if (el.tagName === 'A') {
          var p = hrefPath(el);
          if ((p === '/follow' || p === '/hot') && txt.length <= 6) return true;
        }
        return false;
      });
      if (tabLinks.length < 2) {
        var extraTabs = [];
        $$('a, button, [role="tab"], [role="link"], span, div', header).forEach(function (el) {
          if (el.closest('form')) return;
          if (searchBase && searchBase.contains(el)) return;
          var txt = cleanLabel(el.textContent);
          if (!/^(关注|推荐|热榜)$/.test(txt)) return;
          if (el.children.length > 0 && !el.matches('a, button, [role="tab"], [role="link"]')) return;
          var target = el.closest('a, button, [role="tab"], [role="link"]') || el;
          if (target.closest('form') || !header.contains(target) || !isVisible(target)) return;
          if (extraTabs.indexOf(target) < 0) extraTabs.push(target);
        });
        if (extraTabs.length >= 2) tabLinks = extraTabs;
      }
      var tabsRoot = tabLinks.length >= 2 ? hdrCommonAncestor(tabLinks, header) : null;
      if (tabsRoot === header) tabsRoot = null;
      if (tabsRoot && tabLinks.some(function (a) { return !tabsRoot.contains(a); })) tabsRoot = null;

      // 知乎图标 / Logo
      var logoCands = $$('a[href], [class*="logo"], [class*="Logo"], svg, img', header).filter(function (el) {
        if (el.closest('form')) return false;
        if (searchBase && searchBase.contains(el)) return false;
        if (tabsRoot && tabsRoot.contains(el)) return false;
        if (tabLinks.some(function (t) { return t === el || t.contains(el); })) return false;
        var txt = cleanLabel(el.textContent);
        if (txt.length > 6) return false;
        var cls = String(el.className && el.className.baseVal != null ? el.className.baseVal : (el.className || ''));
        var href = el.getAttribute('href') || '';
        var isLogoish = txt === '知乎' || /logo|zhihu/i.test(cls) || (el.tagName === 'A' && /^(\/|https?:\/\/(www\.)?zhihu\.com\/?|\/\/www\.zhihu\.com\/?)$/.test(href));
        if (!isLogoish) return false;
        if ((el.tagName === 'IMG' || el.tagName === 'SVG') && !txt && !/logo|zhihu/i.test(cls)) return false;
        try { if (!isVisible(el)) return false; } catch (e) { return false; }
        return true;
      });
      var logoOuter = logoCands.filter(function (el) {
        return !logoCands.some(function (o) { return o !== el && o.contains(el); });
      });
      logoOuter.sort(function (a, b) {
        function score(el) {
          var t = cleanLabel(el.textContent) === '知乎' ? 0 : 1;
          var c = /logo/i.test(String(el.className || '')) ? 0 : 1;
          return t + c;
        }
        return score(a) - score(b);
      });
      var logo = logoOuter[0] || null;
      if (!logo) {
        var zh = $$('a, div, span, h1', header).filter(function (el) {
          if (cleanLabel(el.textContent) !== '知乎' || el.children.length > 1) return false;
          if (el.closest('form')) return false;
          if (tabsRoot && tabsRoot.contains(el)) return false;
          try { return isVisible(el); } catch (e) { return false; }
        });
        logo = zh[0] || null;
      }
      // 兜底：按位置找「导航左边、完整落在导航左侧」的可见元素（适配纯 SVG / 图片 Logo）
      if (!logo && tabsRoot) {
        var tabsLeft = 1e9;
        try { tabsLeft = tabsRoot.getBoundingClientRect().left; } catch (e) { }
        var leftCands = $$('a, svg, img, div, span', header).filter(function (el) {
          if (el.closest('form')) return false;
          if (searchBase && (searchBase === el || searchBase.contains(el))) return false;
          if (tabsRoot.contains(el)) return false;
          if (el.children.length > 3) return false;
          try {
            var r = el.getBoundingClientRect();
            return r.width >= 12 && r.height >= 12 && r.right <= tabsLeft + 2 && r.left < tabsLeft - 4;
          } catch (e) { return false; }
        });
        if (leftCands.length) {
          // 取最左、面积最大的外层元素（即 Logo 容器）
          leftCands.sort(function (a, b) {
            var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
            return (ra.left - rb.left) || (rb.width * rb.height - ra.width * ra.height);
          });
          logo = leftCands[0];
        }
      }

      var roles = { logo: logo, tabs: tabsRoot, search: searchBase };
      var foundKeys = Object.keys(roles).filter(function (k) { return roles[k]; });
      if (foundKeys.length < 2) return;
      var rowEl = hdrCommonAncestor(foundKeys.map(function (k) { return roles[k]; }), header) || header;
      if (!rowEl) return;

      var slots = {};
      function put(k, el) { if (el && !slots[k]) slots[k] = el; }
      function assign(container, map, depth) {
        var groups = [];
        Object.keys(map).forEach(function (k) {
          var el = map[k];
          if (!el) return;
          if (el === container) { put(k, container); return; }
          var ch = hdrDirectChild(container, el);
          if (!ch) { put(k, el); return; }
          var g = groups.filter(function (x) { return x.el === ch; })[0];
          if (!g) { g = { el: ch, keys: [] }; groups.push(g); }
          g.keys.push(k);
        });
        groups.forEach(function (g) {
          if (g.keys.length === 1) { put(g.keys[0], g.el); return; }
          if (depth < 4) {
            var sub = {};
            g.keys.forEach(function (k) { sub[k] = map[k]; });
            var before = Object.keys(slots).length;
            assign(g.el, sub, depth + 1);
            if (Object.keys(slots).length === before) g.keys.forEach(function (k) { put(k, g.el); });
          } else {
            g.keys.forEach(function (k) { put(k, g.el); });
          }
        });
      }
      assign(rowEl, roles, 0);

      // 右侧图标 / 头像
      var actionSlots = [];
      var kids = Array.prototype.slice.call(rowEl.children || []);
      var avCands = $$('a[href*="/people/"], a[href*="/org/"], [class*="Avatar"], [class*="avatar"], img[src*="zhimg.com"]', header).filter(function (el) {
        if (el.closest('form')) return false;
        if (searchBase && searchBase.contains(el)) return false;
        if (tabsRoot && tabsRoot.contains(el)) return false;
        if (logo && (logo === el || logo.contains(el))) return false;
        try { return isVisible(el); } catch (e) { return false; }
      });
      var startIdx = -1;
      if (avCands.length) {
        var avatarSlot = hdrDirectChild(rowEl, avCands[avCands.length - 1]);
        if (avatarSlot) startIdx = kids.indexOf(avatarSlot);
      }
      if (startIdx < 0) {
        var lastSlot = null;
        kids.forEach(function (k) {
          if (k === slots.logo || k === slots.tabs || k === slots.search) lastSlot = k;
        });
        if (lastSlot) startIdx = kids.indexOf(lastSlot) + 1;
      }
      if (startIdx >= 0) {
        for (var ai = startIdx; ai < kids.length; ai++) {
          var kk = kids[ai];
          if (!kk || /^(STYLE|SCRIPT|TEMPLATE|LINK)$/.test(kk.tagName)) continue;
          if (kk === slots.logo || kk === slots.tabs || kk === slots.search) continue;
          actionSlots.push(kk);
        }
      }

      header.classList.add('zh-hdr-custom');
      rowEl.classList.add('zh-hdr-row');
      // 行容器本身及其到 header 之间的包裹层设为透明，避免内层白底盖住顶栏配色
      rowEl.classList.add('zh-hdr-skin');
      for (var sk = rowEl.parentElement; sk && sk !== header && header.contains(sk); sk = sk.parentElement) sk.classList.add('zh-hdr-skin');
      if (slots.logo) slots.logo.classList.add('zh-hd-logo');
      if (slots.tabs) {
        slots.tabs.classList.add('zh-hd-tabs');
        if (tabsRoot && tabsRoot !== slots.tabs && slots.tabs.contains(tabsRoot)) tabsRoot.classList.add('zh-hd-tabs-inner');
      }
      if (slots.search) slots.search.classList.add('zh-hd-search');
      actionSlots.forEach(function (a, i) {
        a.classList.add('zh-hd-actions');
        if (i === 0) a.classList.add('zh-hd-actions-first');
      });
    });
  }

  /* ---- 左侧导航 / 右侧栏 / 页脚备案 / 居中 ---- */
  var centeredEls = [];

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    try {
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    } catch (e) { return false; }
  }

  function classifyAsides() {
    var html = document.documentElement;
    var newChrome = !!document.querySelector('header.LeanAppHeaderBar, header[class*="LeanAppHeader"], aside > div > nav');
    html.classList.toggle('zh-layout-new', newChrome);
    $$('aside').forEach(function (a) {
      if (a.closest('.Comments-container, .Modal-wrapper, [role="dialog"], #zh-panel-mask')) return;
      var hasNav = !!a.querySelector('nav');
      var links = a.querySelectorAll('a[href], button').length;
      var left = 0;
      try { left = a.getBoundingClientRect().left; } catch (e) { }
      var isLeft = a.classList.contains('zh-leftnav-el');
      if (!isLeft && hasNav) {
        var nav = a.querySelector('nav');
        var navHasMain = !!(nav && nav.querySelector('a[href="/"], a[href="/follow"], a[href^="/hot"], a[href="/column-square"], a[href*="/ring-feeds"]'));
        if (navHasMain || left <= 120) isLeft = true;
      }
      if (isLeft) { a.classList.add('zh-leftnav-el'); a.classList.remove('zh-rightside-el'); }
      else { a.classList.add('zh-rightside-el'); a.classList.remove('zh-leftnav-el'); }
    });
  }

  function markFooterChain(el) {
    if (!el) return;
    var node = el;
    for (var k = 0; k < 3 && node; k++) {
      if (node === document.body || node === document.documentElement) break;
      node.classList.add('zh-footer-el');
      var par = node.parentElement;
      if (!par || par === document.body || par === document.documentElement) break;
      if (par.querySelector('main, header, .TopstoryItem, .List-item, article, .App-main, .Post-RichText')) break;
      var ptxt = String(par.textContent || '').replace(/\s+/g, '');
      if (ptxt.length > 1600) break;
      node = par;
    }
  }

  function tagFooters() {
    $$('footer').forEach(function (f) { if (!f.closest('#zh-panel-mask')) markFooterChain(f); });
    $$('a[href*="beian.miit.gov.cn"], a[href*="beian.gov.cn"], a[href*="tsm.miit.gov.cn"]').forEach(function (a) {
      if (a.closest('#zh-panel-mask')) return;
      var el = a, best = null;
      for (var i = 0; i < 9 && el && el !== document.body && el !== document.documentElement; i++, el = el.parentElement) {
        if (/^(BODY|HTML)$/.test(el.tagName)) break;
        var txt = String(el.textContent || '').replace(/\s+/g, '');
        if (txt.length > 1600) break;
        if (el.tagName === 'FOOTER' || /footer|rights|copyright|beian/i.test(String(el.className || ''))) { best = el; break; }
        best = el;
      }
      if (best) markFooterChain(best);
    });
  }

  function tagWriteArea() {
    $$('.WriteArea, [class*="WriteArea"]').forEach(function (wa) {
      if (wa.closest('#zh-panel-mask')) return;
      wa.classList.add('zh-write-el');
      var card = wa.closest('.TopstoryItem, .Card, [class*="Publish"], [class*="Compose"]');
      if (!card || card.tagName === 'BODY') return;
      var txt = String(card.textContent || '').replace(/\s+/g, '');
      if (txt.length < 600 && card.querySelectorAll('.ContentItem-title, .RichContent').length === 0) card.classList.add('zh-write-el');
    });
  }

  function findMainColumn() {
    var sels = ['.Topstory-mainColumn', '[class*="Topstory-mainColumn"]', '.Question-mainColumn', '[class*="Question-mainColumn"]',
      '.SearchMain', '[class*="SearchMain"]', '.Post-NormalMain', '.Post-Main', '[class*="Post-Row-Content-left"]',
      '.CollectionsDetailPage-mainColumn', '[class*="CollectionsDetailPage-mainColumn"]', '.ContentLayout-mainColumn', '[class*="ContentLayout-mainColumn"]', '.Club-mainColumn'];
    for (var i = 0; i < sels.length; i++) {
      var list = $$(sels[i]);
      for (var j = 0; j < list.length; j++) {
        if (isVisible(list[j]) && list[j].getBoundingClientRect().width > 320) return list[j];
      }
    }
    var cards = $$('.TopstoryItem, .List-item, .AnswerItem').filter(function (c) {
      return isVisible(c) && !c.closest('.Comments-container, #zh-panel-mask');
    });
    if (!cards.length) return null;
    var a = cards[0], b = cards[cards.length - 1];
    var chain = [];
    for (var x = a; x; x = x.parentElement) chain.push(x);
    for (var y = b; y; y = y.parentElement) { if (chain.indexOf(y) >= 0) return y; }
    return null;
  }

  function applyCentering() {
    centeredEls.forEach(function (el) { try { el.classList.remove('zh-centered-col', 'zh-centered-wrap'); } catch (e) { } });
    centeredEls = [];
    if (!cfg.hideSidebars || !document.body) return;
    var col = findMainColumn();
    if (!col) return;
    col.classList.add('zh-centered-col');
    centeredEls.push(col);
    var el = col.parentElement, steps = 0;
    while (el && el !== document.body && el !== document.documentElement && steps < 6) {
      if (el.id === 'root') break;
      if (el.querySelector('header.LeanAppHeaderBar, header.AppHeader, .AppHeader')) break;
      var hasVisibleAside = Array.prototype.some.call(el.querySelectorAll('aside'), function (a) {
        return !col.contains(a) && isVisible(a);
      });
      if (hasVisibleAside) break;
      el.classList.add('zh-centered-wrap');
      centeredEls.push(el);
      if (el.tagName === 'MAIN' || el.classList.contains('App-main')) break;
      el = el.parentElement;
      steps++;
    }
  }

  var chromeFixTimer = null;
  function scheduleChromeFix() {
    if (chromeFixTimer) return;
    chromeFixTimer = setTimeout(function () { chromeFixTimer = null; processChrome(); }, 260);
  }

  function processChrome() {
    var html = document.documentElement;
    if (!html) return;
    html.classList.toggle('zh-hide-topmsg', !!cfg.hideMsgIcon);
    html.classList.toggle('zh-hide-topchat', !!cfg.hideChatIcon);
    html.classList.toggle('zh-hide-msg', !!(cfg.hideMsgIcon || cfg.hideChatIcon));
    html.classList.toggle('zh-hide-leftnav', !!cfg.hideLeftNav);
    html.classList.toggle('zh-hide-side', !!cfg.hideSidebars);
    html.classList.toggle('zh-hide-write', !!cfg.hideWriteArea);
    classifyAsides();
    tagTopIcons();
    filterTopTabs();
    tagHeaderLayout();
    tagFooters();
    tagWriteArea();
    applyCentering();
  }

  function hideHeaderIcons() { processChrome(); }

  /* =====================================================================
   * 6. 卡片信息解析 / 屏蔽判断
   * ===================================================================== */
  var blockedIndex = { ids: {}, names: {} };
  var niTitleSet = {};

  function buildBlockedIndex() {
    var ids = Object.create(null);
    var names = Object.create(null);
    var all = [].concat(cfg.blacklist.blockedUsers || [], cfg.blacklist.localBlockedUsers || []);
    all.forEach(function (u) {
      if (!u) return;
      if (u.id) ids[String(u.id)] = 1;
      if (u.urlToken) ids['token:' + String(u.urlToken).toLowerCase()] = 1;
      if (u.name && u.name !== '匿名用户') names[String(u.name)] = 1;
    });
    return { ids: ids, names: names };
  }

  function isBlockedAuthor(info, idx) {
    if (!info || !idx) return false;
    if (info.id && idx.ids[String(info.id)]) return true;
    if (info.token && idx.ids['token:' + String(info.token).toLowerCase()]) return true;
    if (info.name && info.name !== '匿名用户' && idx.names[String(info.name)]) return true;
    return false;
  }

  function getCardInfo(root, ci) {
    var zop = parseJSON(ci.getAttribute('data-zop'));
    var extra = parseJSON(ci.getAttribute('data-za-extra-module'));
    var cc = (extra && extra.card && extra.card.content) || {};

    var titleEl = ci.querySelector('.ContentItem-title a, .ContentItem-title');
    var title = String(zop.title || (titleEl && titleEl.textContent) || '').trim().replace(/\s+/g, ' ');

    var authorLink = ci.querySelector('.AuthorInfo-name .UserLink-link') || ci.querySelector('.AuthorInfo .UserLink-link') || ci.querySelector('.UserLink .UserLink-link') || ci.querySelector('.UserLink-link');
    var token = '';
    if (authorLink) {
      var m = (authorLink.getAttribute('href') || '').match(/\/people\/([^/?#]+)/);
      if (m) { try { token = decodeURIComponent(m[1]); } catch (e) { token = m[1]; } }
    }

    var authorName = '';
    if (authorLink && (authorLink.textContent || '').trim()) authorName = authorLink.textContent.trim();
    if (!authorName) {
      var aw = ci.querySelector('.AuthorInfo-name') || ci.querySelector('.AuthorInfo');
      if (aw) authorName = (aw.textContent || '').trim().replace(/\s+/g, ' ');
    }
    if (!authorName && zop.authorName) authorName = String(zop.authorName).trim();
    if (!authorName && cc.author_name) authorName = String(cc.author_name).trim();

    var metaEl = ci.querySelector('.ContentItem-meta');
    var metaText = metaEl ? (metaEl.textContent || '') : '';
    var anonymous = /匿名用户/.test(authorName) || (!token && /匿名用户/.test(metaText));

    // tags
    var tagText = '';
    $$('.LabelContainer-wrapper, .KfeCollection-AnswerTopCard-Container, .ContentItem-meta .Tag, .AnswerItem-extraInfo', ci).forEach(function (el) {
      tagText += ' ' + (el.textContent || '');
    });
    var combined = tagText + ' ' + metaText;
    var yanxuan = !!ci.querySelector('.KfeCollection-AnswerTopCard-Container, .KfeCollection-PaidAnswer, .KfeCollection-AnswerTopCard, .KfeCollection-PayModal, .KfeCollection-AnswerTopCard-Content') ||
      /盐选专栏/.test(combined) || !!cc.paid_info;
    var fictional = /虚构创作|包含虚构创作/.test(combined);
    var ebook = /电子书/.test(combined);

    // votes
    var upvotes = null;
    var vbtn = ci.querySelector('.ContentItem-actions .VoteButton--up') || ci.querySelector('.ContentItem-actions .VoteButton') || ci.querySelector('.VoteButton--up');
    if (vbtn) {
      upvotes = parseCount(vbtn.getAttribute('aria-label'));
      if (upvotes == null) upvotes = parseCount(vbtn.textContent);
    }
    if (upvotes == null && typeof cc.upvote_num === 'number') upvotes = cc.upvote_num;

    // id / type
    var itemId = normalizeId(zop.itemId || cc.token || '');
    if (!itemId) {
      var a = ci.querySelector('a[href*="/answer/"], a[href*="/p/"], a[href*="/zvideo/"]');
      if (a) {
        var mm = (a.getAttribute('href') || '').match(/\/(?:answer|p|zvideo)\/(\d+)/);
        if (mm) itemId = mm[1];
      }
    }
    var type = zop.type || (ci.classList.contains('ArticleItem') ? 'article' : (ci.classList.contains('ZVideoItem') ? 'zvideo' : (ci.classList.contains('PinItem') ? 'pin' : '')));

    return {
      title: title,
      authorName: authorName,
      token: token,
      id: cc.author_member_hash_id ? String(cc.author_member_hash_id) : '',
      anonymous: anonymous,
      fictional: fictional,
      ebook: ebook,
      yanxuan: yanxuan,
      upvotes: upvotes,
      itemId: itemId,
      type: type
    };
  }

  function evaluateCard(root, ci, info) {
    var f = cfg.filter;
    var bl = cfg.blacklist;
    var isFeed = root.classList.contains('TopstoryItem');
    var isSearch = !isFeed && !!root.closest('.SearchMain');
    var isQuestion = !isFeed && !isSearch && (pageTypeNow === 'question' || !!root.closest('.QuestionPage, .QuestionAnswer-content'));

    // 1) 黑名单优先
    if (bl.enabled && isBlockedAuthor(info, blockedIndex)) {
      if (bl.contentMode === 'star') return { star: true, hide: '' };
      if (bl.contentMode === 'hide') return { star: false, hide: '黑名单用户：' + info.authorName };
    }

    // 2) 不感兴趣记录
    if ((isFeed || isSearch) && info.title && niTitleSet[info.title]) {
      return { star: false, hide: '不感兴趣记录' };
    }

    if (!f.enabled) return { star: false, hide: '' };

    var isList = isFeed || isSearch;
    var isAns = isQuestion;
    if (!isList && !isAns) return { star: false, hide: '' };
    if (isList && !f.applyOnList) return { star: false, hide: '' };
    if (isAns && !f.applyOnAnswer) return { star: false, hide: '' };

    // 3) 关键词
    var lowTitle = (info.title || '').toLowerCase();
    if (lowTitle) {
      for (var i = 0; i < f.titleKeywords.length; i++) {
        var k = String(f.titleKeywords[i] || '').trim();
        if (k && lowTitle.indexOf(k.toLowerCase()) !== -1) return { star: false, hide: '标题关键词：' + k };
      }
    }
    if (f.contentKeywords && f.contentKeywords.length) {
      var inner = ci.querySelector('.RichContent-inner');
      var text = inner ? (inner.textContent || '').slice(0, 5000).toLowerCase() : '';
      if (text) {
        for (var j = 0; j < f.contentKeywords.length; j++) {
          var k2 = String(f.contentKeywords[j] || '').trim();
          if (k2 && text.indexOf(k2.toLowerCase()) !== -1) return { star: false, hide: '内容关键词：' + k2 };
        }
      }
    }

    // 4) 低赞
    var threshold = Number(isList ? f.minLikesList : f.minLikesAnswer) || 0;
    if (threshold > 0 && info.upvotes != null && info.upvotes < threshold) {
      return { star: false, hide: '低赞（' + info.upvotes + ' < ' + threshold + '）' };
    }

    // 5) 特殊类型
    if (f.blockAnonymous && info.anonymous) return { star: false, hide: '匿名回答' };
    if (f.blockFictional && info.fictional) return { star: false, hide: '虚构创作' };
    if (f.blockEbook && info.ebook) return { star: false, hide: '电子书' };
    if (f.blockYanxuan && info.yanxuan) return { star: false, hide: '盐选专栏' };

    return { star: false, hide: '' };
  }

  /* =====================================================================
   * 7. 卡片增强：标签 / 不感兴趣 / 屏蔽作者
   * ===================================================================== */
  function detectType(root, ci) {
    if (root.matches('.ZVideoItem, .ZvideoItem') || ci.matches('.ZVideoItem, .ZvideoItem') || ci.querySelector('.ZVideoItem, .ZvideoItem, .VideoAnswerPlayer, .ZVideoItem-video')) return { key: 'video', label: '视频' };
    if (root.matches('.ArticleItem') || ci.matches('.ArticleItem') || ci.querySelector('.ArticleItem')) return { key: 'article', label: '文章' };
    if (root.matches('.PinItem') || ci.matches('.PinItem') || ci.querySelector('.PinItem')) return { key: 'pin', label: '想法' };
    if (root.matches('.TopstoryQuestionAskItem') || ci.matches('.TopstoryQuestionAskItem')) return { key: 'question', label: '提问' };
    return { key: 'answer', label: '问答' };
  }

  function addBadge(root, ci) {
    var title = ci.querySelector('.ContentItem-title');
    if (!title) return;
    var type = detectType(root, ci);
    var badge = title.querySelector(':scope > .zh-type-badge');
    if (!badge) {
      badge = document.createElement('span');
      title.insertBefore(badge, title.firstChild);
    }
    var cls = 'zh-type-badge zh-type-' + type.key;
    if (badge.className !== cls) badge.className = cls;
    if (badge.textContent !== type.label) badge.textContent = type.label;
    title.classList.add('zh-has-badge');
  }

  function addUninterestBtn(root, ci, info) {
    var title = ci.querySelector('.ContentItem-title');
    if (!title || title.querySelector('.zh-uninterest-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'zh-uninterest-btn';
    btn.textContent = '不感兴趣';
    btn.title = '立即隐藏并记录；同时尝试通知知乎减少类似推荐';
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      handleNotInterested(root, ci, info);
    });
    title.appendChild(btn);
  }

  function addAuthorBlockBtn(root, ci, info) {
    if (info.anonymous) return;
    if (!info.token && !info.id) return;
    var actions = ci.querySelector('.ContentItem-actions');
    if (!actions || actions.querySelector('.zh-block-author-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'zh-block-author-btn';
    btn.textContent = '屏蔽作者';
    btn.title = '将「' + (info.authorName || '该用户') + '」加入本地黑名单（可选标签）';
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openTagDialog({ id: info.id || '', name: info.authorName || '该用户', urlToken: info.token || '', tags: [] }, true);
    });
    actions.appendChild(btn);
  }

  // 把「不感兴趣 / 屏蔽作者」收进操作栏的「…」菜单（原按钮仍在 DOM 中，仅隐藏，菜单项触发它们）
  function ensureMoreMenu(root, ci, info) {
    var actions = ci.querySelector('.ContentItem-actions');
    if (!actions) return;
    var hasNi = !!ci.querySelector('.zh-uninterest-btn');
    var hasBlk = !!ci.querySelector('.zh-block-author-btn');
    var wrap = actions.querySelector(':scope > .zh-more-wrap');
    if (!hasNi && !hasBlk) { if (wrap) wrap.remove(); return; }
    if (!wrap) {
      wrap = document.createElement('span');
      wrap.className = 'zh-more-wrap';
      wrap.innerHTML = '<button type="button" class="zh-more-btn" aria-label="更多操作" title="更多操作">⋯</button><div class="zh-more-menu" role="menu"></div>';
      actions.appendChild(wrap);
      wrap.querySelector('.zh-more-btn').addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var wasOpen = wrap.classList.contains('is-open');
        $$('.zh-more-wrap.is-open').forEach(function (w) { w.classList.remove('is-open'); });
        if (!wasOpen) wrap.classList.add('is-open');
      });
      wrap.querySelector('.zh-more-menu').addEventListener('click', function (e) {
        var item = e.target && e.target.closest ? e.target.closest('button[data-more]') : null;
        if (!item) return;
        e.preventDefault(); e.stopPropagation();
        wrap.classList.remove('is-open');
        var target = item.getAttribute('data-more') === 'uninterest' ? ci.querySelector('.zh-uninterest-btn') : ci.querySelector('.zh-block-author-btn');
        if (target) target.click();
      });
    }
    var menu = wrap.querySelector('.zh-more-menu');
    var sig = (hasNi ? '1' : '0') + (hasBlk ? '1' : '0');
    if (menu.getAttribute('data-sig') !== sig) {
      menu.setAttribute('data-sig', sig);
      menu.innerHTML =
        (hasNi ? '<button type="button" role="menuitem" data-more="uninterest" class="zh-more-danger">不感兴趣</button>' : '') +
        (hasBlk ? '<button type="button" role="menuitem" data-more="block">屏蔽作者</button>' : '');
    }
  }

  // 每个问答只保留一个「收起」按钮（知乎部分卡片会同时渲染操作栏和外置两个）
  function dedupeCollapseButtons(root, ci) {
    var scope = ci || root;
    if (!scope) return;
    $$('.zh-dup-collapse', scope).forEach(function (b) {
      var t = normBtnText(b);
      if (t !== '收起' && t !== '收起回答' && t !== '收起全文') b.classList.remove('zh-dup-collapse');
    });
    var list = $$('button, [role="button"], a', scope).filter(function (b) {
      if (b.closest('.Comments-container, .CommentListModal, .Modal-wrapper, .zh-docked-modal, .zh-more-menu')) return false;
      if (!isRendered(b)) return false;
      var tx = normBtnText(b);
      return tx === '收起' || tx === '收起回答' || tx === '收起全文';
    });
    if (list.length <= 1) return;
    var keep = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].matches && list[i].matches('[data-zop-retract-question]')) { keep = list[i]; break; }
    }
    if (!keep) {
      for (var j = 0; j < list.length; j++) {
        if (list[j].closest('.ContentItem-actions')) { keep = list[j]; break; }
      }
    }
    if (!keep) keep = list[0];
    for (var k = 0; k < list.length; k++) list[k].classList.toggle('zh-dup-collapse', list[k] !== keep);
  }

  // 「发布于…」移到卡片右下角（复制到操作栏末尾；原时间隐藏，避免动 React 节点）
  function syncCardTime(root, ci) {
    var time = (ci && ci.querySelector('.ContentItem-time')) || (root && root.querySelector('.ContentItem-time'));
    if (!time) return;
    var actions = ci && ci.querySelector('.ContentItem-actions');
    if (!actions) return;
    var clone = actions.querySelector('.zh-time-inline');
    if (!cfg.moveTimeRight) {
      if (clone) clone.remove();
      time.classList.remove('zh-time-src');
      return;
    }
    var txt = (time.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt) return;
    time.classList.add('zh-time-src');
    if (!clone) {
      clone = document.createElement('span');
      clone.className = 'zh-time-inline';
      actions.appendChild(clone);
    }
    if (clone.textContent !== txt) clone.textContent = txt;
  }

  // 操作栏按钮分类：赞同 / 反对 / 评论 / 收藏 / 喜欢 / 感谢✨ / 分享 / 知乎更多 / 收起 / 其他
  var ACT_KINDS = ['up', 'down', 'comment', 'collect', 'like', 'thank', 'share', 'more', 'collapse', 'other'];
  function clearActionClasses(el) {
    if (!el || !el.classList) return;
    for (var i = 0; i < ACT_KINDS.length; i++) el.classList.remove('zh-act-' + ACT_KINDS[i]);
  }

  // 标记不在操作栏里的原生「收起」按钮（长回答底部等）
  function markCollapseButtons(scope) {
    var list = $$('[data-zop-retract-question], button, [role="button"]', scope || document);
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || el.nodeType !== 1) continue;
      if (el.closest('.zh-more-wrap, .zh-more-menu, #zh-panel-mask, #zh-tag-mask, .zh-docked-modal, .Comments-container, .CommentListModal, .Modal-wrapper')) continue;
      var isRetract = !!(el.matches && el.matches('[data-zop-retract-question]'));
      var tx = normBtnText(el);
      if (!isRetract && tx !== '收起' && tx !== '收起回答' && tx !== '收起全文') continue;
      if (!isRetract && !isRetractBtn(el)) continue;
      if (isRetract && el.querySelector && el.querySelector('.RichText, .RichContent-inner')) continue;
      el.classList.add('zh-act-collapse');
      var p = el.parentElement;
      if (p && p !== el && /^(DIV|SPAN)$/.test(p.tagName) && p.querySelectorAll('button, a, [role="button"]').length === 1) p.classList.add('zh-act-collapse');
    }
  }

  // 给操作栏按钮打标记，便于「单独隐藏各按钮」；评论、收起、分享、时间等都能独立控制
  function markActionButtons(root) {
    var scope = root || document;
    var bars = $$('.ContentItem-actions, .RichContent-actions, .QuestionHeaderActions', scope);
    for (var i = 0; i < bars.length; i++) {
      var bar = bars[i];
      if (bar.closest('#zh-panel-mask, #zh-tag-mask, .zh-docked-modal, .Comments-container, .CommentListModal, .Modal-wrapper')) continue;
      var isHeaderBar = !!(bar.matches && bar.matches('.QuestionHeaderActions'));
      var btns = $$('button, a, [role="button"], .Button', bar);
      for (var j = 0; j < btns.length; j++) {
        var b = btns[j];
        if (b.closest('.zh-more-wrap, .zh-more-menu')) continue;
        if (b.classList.contains('zh-block-author-btn') || b.classList.contains('zh-uninterest-btn') || b.classList.contains('zh-more-btn')) continue;
        clearActionClasses(b);
        var pOld = b.parentElement;
        if (pOld && pOld !== bar && /^(DIV|SPAN)$/.test(pOld.tagName) && pOld.querySelectorAll('button, a, [role="button"]').length === 1) clearActionClasses(pOld);

        var txt = normBtnText(b);
        var rawTxt = String(b.textContent || '').replace(/\s+/g, ' ').trim();
        var attrs = [b.getAttribute('aria-label'), b.getAttribute('title'), b.getAttribute('data-testid'), b.getAttribute('name'), b.getAttribute('id')].join(' ');
        var cls = String(b.className || '') + ' ' + attrs;
        var iconCls = '';
        var icons = $$('svg, [class*="Zi--"], [class*="ZDI--"], [class*="Icon"], i', b);
        for (var k = 0; k < icons.length; k++) {
          var ic = icons[k];
          iconCls += ' ' + String(ic.getAttribute('class') || '') + ' ' + String(ic.getAttribute('data-icon') || '') + ' ' + String(ic.getAttribute('aria-label') || '') + ' ' + String(ic.getAttribute('title') || '');
        }
        var uses = $$('use', b);
        for (var u = 0; u < uses.length; u++) iconCls += ' ' + (uses[u].getAttribute('href') || '') + ' ' + (uses[u].getAttribute('xlink:href') || '');
        var hay = txt + ' ' + rawTxt + ' ' + cls + ' ' + iconCls;
        var kind = '';
        if (/VoteButton--up/.test(cls) || /赞同/.test(txt)) kind = 'up';
        else if (/VoteButton--down/.test(cls) || /反对|^踩/.test(txt)) kind = 'down';
        else if (/^(收起|收起回答|收起全文)$/.test(txt)) kind = 'collapse';
        else if (/评论|Comment/i.test(hay)) kind = 'comment';
        else if (/收藏/i.test(txt) || /Collect|Collection|Bookmark/i.test(cls + ' ' + iconCls) || /Star/i.test(iconCls)) kind = 'collect';
        else if (/喜欢|点赞|Like/i.test(txt + ' ' + cls) || /Heart|ThumbUp|Like/i.test(iconCls)) kind = 'like';
        else if (/感谢|赞赏|打赏|Thank/i.test(hay) || /Sparkle|Magic|(^|[^a-z])AI([^a-z]|$)/i.test(cls + ' ' + iconCls)) kind = 'thank';
        else if (/分享|Share/i.test(hay)) kind = 'share';
        else if (/更多/.test(txt + ' ' + attrs) || /^(…|\.\.\.|⋯|···)$/.test(rawTxt) || /More|Ellipsis|Dots|MoreMenu/i.test(cls + ' ' + iconCls)) kind = 'more';
        else if (!isHeaderBar) kind = 'other';
        if (!kind) continue;

        var kcls = 'zh-act-' + kind;
        b.classList.add(kcls);
        // 若按钮被单独的 div/span 包了一层，一并标记以隐藏整格
        var p = b.parentElement;
        if (p && p !== bar && /^(DIV|SPAN)$/.test(p.tagName) && p.querySelectorAll('button, a, [role="button"]').length === 1) p.classList.add(kcls);
      }
    }
    markCollapseButtons(scope);
  }

  function handleNotInterested(root, ci, info) {
    var title = (info.title || '').trim();
    if (title && !cfg.notInterested.some(function (x) { return x.title === title; })) {
      cfg.notInterested.unshift({ title: title, id: info.itemId || '', ts: Date.now() });
      if (cfg.notInterested.length > 500) cfg.notInterested.length = 500;
      saveConfig();
      niTitleSet[title] = 1;
    }
    root.classList.add('zh-filtered');
    root.dataset.zhReason = '不感兴趣';
    var id = info.itemId;
    if (id && /^\d+$/.test(String(id))) {
      try {
        var body = 'scene_code=RECOMMEND&content_type=1&content_token=' + encodeURIComponent(id) +
          '&uninterested_type=less_similar&feed_deliver_type=Normal&desktop=true';
        apiFetch('/api/v4/zrec-feedback/uninterested', {
          method: 'POST',
          headers: apiHeaders({ 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'x-requested-with': 'XMLHttpRequest' }),
          body: body
        }).then(function (res) {
          showToast(res.ok ? '已屏蔽，并通知知乎减少类似推荐' : '已屏蔽并记录（接口返回 ' + res.status + '，仅本地生效）');
        }).catch(function () {
          showToast('已屏蔽并记录（接口调用失败，仅本地生效）');
        });
      } catch (e) { showToast('已屏蔽并记录（仅本地生效）'); }
    } else {
      showToast('已屏蔽并记录（未找到内容 ID，仅本地生效）');
    }
    if (currentTab === 'uninterest') renderPanelTab(currentTab);
  }

  /* =====================================================================
   * 8. 评论处理（黑名单）& 评论区「屏蔽」按钮
   * ===================================================================== */
  function processComments() {
    if (!document.body) return;
    var items = $$('.CommentItemV2, .CommentItem');
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (item.closest('#zh-panel-mask, #zh-tag-mask')) continue;
      var link = item.querySelector('.UserLink-link');
      if (!link) continue;
      var href = link.getAttribute('href') || '';
      var m = href.match(/\/people\/([^/?#]+)/);
      var token = '';
      if (m) { try { token = decodeURIComponent(m[1]); } catch (e) { token = m[1]; } }
      var name = (link.textContent || '').trim();
      if (!name && !token) continue;
      var blocked = cfg.blacklist.enabled && isBlockedAuthor({ token: token, name: name }, blockedIndex);
      item.classList.toggle('zh-comment-hide', blocked && cfg.blacklist.commentMode === 'hide');
      item.classList.toggle('zh-comment-star', blocked && cfg.blacklist.commentMode === 'star');
      if (!blocked) { item.classList.remove('zh-comment-hide', 'zh-comment-star'); }

      if (!item.querySelector('.zh-cmt-block-btn')) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'zh-cmt-block-btn';
        btn.textContent = '屏蔽';
        btn.title = '屏蔽该评论用户（可选标签）';
        (function (nm, tk) {
          btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            openTagDialog({ id: '', name: nm, urlToken: tk, tags: [] }, true);
          });
        })(name, token);
        link.insertAdjacentElement('afterend', btn);
      }
    }
  }

  /* =====================================================================
   * 9. 回答内链接直达
   * ===================================================================== */
  function extractTargetUrl(href) {
    try {
      var u = new URL(href, location.href);
      var t = u.searchParams.get('target');
      if (!t) return '';
      for (var i = 0; i < 2 && /^https?%3A/i.test(t); i++) {
        try { t = decodeURIComponent(t); } catch (e) { break; }
      }
      if (/^https?:\/\//i.test(t)) return t;
    } catch (e) { }
    return '';
  }

  function fixLinks(root) {
    if (!cfg.directLinks) return;
    var scope = root || document;
    var links = scope.querySelectorAll ? scope.querySelectorAll('a[href*="link.zhihu.com"], a[href^="/link?"]') : [];
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var real = extractTargetUrl(a.href);
      if (real) {
        a.setAttribute('href', real);
        a.setAttribute('rel', 'noopener noreferrer');
        a.setAttribute('target', '_blank');
        a.classList.add('zh-direct-link');
        a.dataset.zhDirect = '1';
      }
    }
  }

  /* =====================================================================
   * 10. 收起 / 展开
   * ===================================================================== */
  function flashElement(el) {
    var r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    var f = document.createElement('div');
    f.className = 'zh-flash-overlay';
    f.style.cssText = 'top:' + (r.top + window.scrollY) + 'px;left:' + r.left + 'px;width:' + r.width + 'px;height:' + Math.min(r.height, 180) + 'px;';
    document.body.appendChild(f);
    setTimeout(function () { f.remove(); }, 1100);
  }

  function canonicalItemRoot(node) {
    if (!node || !node.closest) return null;
    var el = node.closest('.TopstoryItem, .List-item, .AnswerItem, .ContentItem');
    if (!el) return null;
    // 真实页面里 .List-item 可能包住 .TopstoryItem，统一合并到最外层条目
    var p = el.parentElement;
    while (p && p !== document.body && p !== document.documentElement &&
      (p.classList.contains('TopstoryItem') || p.classList.contains('List-item'))) {
      if (!p.closest('#zh-panel-mask, #zh-tag-mask, .Modal-wrapper')) el = p;
      p = p.parentElement;
    }
    return el;
  }

  // 与「知乎-两侧空白快捷收起修复补丁」一致的收起逻辑：
  // 真实知乎里长回答展开后的「收起」按钮带 data-zop-retract-question，点它才会恢复成知乎原生的摘要预览；
  // 评论区展开后对应的按钮文本是「收起评论」。按属性/文本点击，不依赖知乎 CSS 类名，改版也不易失效。
  function isInViewportEl(el) {
    if (!el || !el.isConnected) return false;
    var r = el.getBoundingClientRect();
    var h = window.innerHeight || document.documentElement.clientHeight;
    return r.width > 0 && r.height > 0 && r.top < h && r.bottom > 0;
  }

  function normBtnText(el) {
    return String((el && el.textContent) || '').replace(/[\s\u200b\u00a0]+/g, '');
  }

  // 正文区（主列）实际左右边界：优先用当前可见卡片的实际位置（改版/自定义宽度时也准确），再退回主列与设置宽度
  function getCardBounds() {
    var sel = '.TopstoryItem, .List-item, .AnswerItem, .SearchResult-Card, .Card.AnswerCard, .ContentItem, [class*="TopstoryItem"], [class*="AnswerItem"]';
    var vh = window.innerHeight || document.documentElement.clientHeight || 900;
    var cards = $$(sel).filter(function (c) {
      if (!c || c.closest('#zh-panel-mask, #zh-tag-mask, .Modal-wrapper, .zh-docked-modal, .Comments-container, .CommentListModal, [role="dialog"]')) return false;
      if (!isVisible(c)) return false;
      var r = c.getBoundingClientRect();
      return r.width >= 240 && r.height >= 40 && r.bottom > 0 && r.top < vh;
    });
    if (!cards.length) return null;
    // 嵌套卡片（List-item > TopstoryItem > ContentItem）只保留最外层，避免内层 padding 影响边界
    var outer = cards.filter(function (c) {
      for (var i = 0; i < cards.length; i++) {
        if (cards[i] !== c && cards[i].contains(c)) return false;
      }
      return true;
    });
    if (!outer.length) outer = cards;
    var ls = [], rs = [];
    for (var j = 0; j < outer.length; j++) {
      var rr = outer[j].getBoundingClientRect();
      ls.push(rr.left); rs.push(rr.right);
    }
    ls.sort(function (a, b) { return a - b; });
    rs.sort(function (a, b) { return a - b; });
    var left = ls[Math.floor(ls.length / 2)];
    var right = rs[Math.floor(rs.length / 2)];
    if (right - left < 240) return null;
    return { left: left, right: right };
  }

  function getContentBounds() {
    var cb = getCardBounds();
    if (cb) return cb;
    var col = null;
    try { col = findMainColumn(); } catch (e) { }
    if (col) {
      var cr = col.getBoundingClientRect();
      if (cr.width > 200) return { left: cr.left, right: cr.right };
    }
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var cw = Math.min((cfg.widths && cfg.widths[pageTypeNow]) || 1000, vw);
    return { left: (vw - cw) / 2, right: (vw + cw) / 2 };
  }

  function isInSideBlank(e) {
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var b = getContentBounds();
    var contentW = b.right - b.left;
    if (vw <= contentW + 100) return false; // 窄屏没有两侧留白，不触发
    var marginL = Math.max(b.left, 50);
    var marginR = Math.min(b.right, vw - 50);
    return e.clientX < marginL || e.clientX > marginR;
  }

  // 收起可视区内所有已展开的评论（文本匹配，覆盖内联 / 悬浮面板 / 底部操作栏三种形态）
  function collapseOpenComments() {
    var btns = $$('button');
    var clicked = 0;
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (!b.isConnected) continue;
      if (b.closest('#zh-panel-mask, #zh-tag-mask')) continue;
      if (normBtnText(b).indexOf('收起评论') === -1) continue;
      if (!isInViewportEl(b)) continue;
      try { b.click(); clicked++; } catch (e) { }
    }
    return clicked;
  }

  function clickRetractWithCleanup(btn) {
    if (!btn) return false;
    var item = retractOwner(btn) || canonicalItemRoot(btn);
    if (item && docked && docked.item) {
      var di = docked.item;
      if (di === item || di.contains(item) || item.contains(di)) closeDockedRelated(item);
    }
    try { btn.click(); return true; } catch (e) { return false; }
  }

  // 元素在 DOM 中“已渲染”（不要求位于视口内：长回答读到一半时，卡片底部的「收起」按钮常在屏幕外）
  function isRendered(el) {
    if (!el || !el.isConnected) return false;
    try {
      // 被脚本隐藏的「收起」按钮仍在 DOM 中，可被原生 click 触发（隐藏后仍支持点空白收起）
      if (el.classList && el.classList.contains('zh-act-collapse') && document.documentElement.classList.contains('zh-act-hide-collapse')) return true;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') === 0) return false;
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    } catch (e) { return false; }
  }

  function isRetractBtn(el) {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (el.closest('.Comments-container, .CommentItemV2, .CommentItem, .CommentContent, .CommentListModal, .Modal-wrapper, .zh-docked-modal, #zh-panel-mask, #zh-tag-mask')) return false;
    if (el.matches && el.matches('[data-zop-retract-question]')) {
      return el.matches('button, a, [role="button"], .ContentItem-more') || !el.querySelector('.RichText, .RichContent-inner');
    }
    if (/^(收起|收起回答|收起全文)$/.test(normBtnText(el))) {
      if (canonicalItemRoot(el)) return true;
      try { return !!nearestItemAnchor(el); } catch (e) { return false; }
    }
    return false;
  }

  function retractOwner(btn) {
    var own = canonicalItemRoot(btn);
    if (own) return own;
    try { return nearestItemAnchor(btn); } catch (e) { return null; }
  }

  function collectRetractCandidates() {
    var out = [], seen = [];
    function add(el) {
      if (!el || seen.indexOf(el) !== -1) return;
      if (!isRetractBtn(el) || !isRendered(el)) return;
      seen.push(el);
      out.push({ btn: el, card: retractOwner(el) });
    }
    $$('[data-zop-retract-question]').forEach(add);
    $$('button, [role="button"]').forEach(function (b) {
      if (seen.indexOf(b) !== -1) return;
      var tx = normBtnText(b);
      if (tx === '收起' || tx === '收起回答' || tx === '收起全文') add(b);
    });
    return out;
  }

  // 收起当前点击位置对应的回答（点知乎原生「收起」按钮 → 恢复为摘要 + 阅读全文）
  // 关键点：按点击的纵向位置匹配回答卡片，且不要求「收起」按钮本身在视口内（长回答读到一半时按钮常在屏幕外）
  function collapseCurrentAnswer(e) {
    var vh = window.innerHeight || document.documentElement.clientHeight || 900;
    var vw = window.innerWidth || document.documentElement.clientWidth || 1400;
    var clickY = (e && typeof e.clientY === 'number') ? e.clientY : vh / 2;
    var cands = collectRetractCandidates();
    if (!cands.length) return false;
    var best = null, bestScore = -1e12;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      var br = c.btn.getBoundingClientRect();
      var cr = c.card ? c.card.getBoundingClientRect() : br;
      var score = 0;
      if (c.card) {
        if (clickY >= cr.top - 8 && clickY <= cr.bottom + 8) score += 2000;
        else {
          var dist = clickY < cr.top ? cr.top - clickY : clickY - cr.bottom;
          score -= Math.min(dist, 4000);
        }
        var visH = Math.max(0, Math.min(cr.bottom, vh) - Math.max(cr.top, 0));
        var visW = Math.max(0, Math.min(cr.right, vw) - Math.max(cr.left, 0));
        if (visW < 40) score -= 800;
        score += Math.min(visH, vh) * 0.5;
      } else {
        score -= 200;
      }
      if (br.bottom > 0 && br.top < vh && br.right > 0 && br.left < vw) score += 150;
      if (score > bestScore) { bestScore = score; best = c; }
    }
    if (!best) return false;
    // 至少要跟当前视口有关，避免点顶部空白时误收起屏幕外很远的回答
    var bbr = best.btn.getBoundingClientRect();
    var bcr = best.card ? best.card.getBoundingClientRect() : bbr;
    var btnInView = bbr.bottom > 0 && bbr.top < vh && bbr.right > 0 && bbr.left < vw;
    var cardInView = bcr.bottom > 0 && bcr.top < vh && bcr.right > 0 && bcr.left < vw;
    var clickInsideCard = clickY >= bcr.top - 8 && clickY <= bcr.bottom + 8;
    if (!btnInView && !cardInView && !clickInsideCard) return false;
    return clickRetractWithCleanup(best.btn);
  }

  function collapseOnBlankClick(e) {
    // 先收起展开的评论；本次已经收起了评论，就不再连带收起回答
    var n = collapseOpenComments();
    if (n > 0) {
      // 知乎可能只是隐藏评论弹层而非移除节点，稍后同步取消内嵌状态
      setTimeout(function () {
        if (docked && (!docked.wrapper.isConnected || !isElementVisible(docked.wrapper))) undock();
      }, 200);
      return true;
    }
    // 新版评论按钮文本若不显示「收起评论」，直接收起当前内嵌的评论层
    if (docked && isElementVisible(docked.wrapper)) {
      closeDockedWithModal();
      return true;
    }
    return collapseCurrentAnswer(e);
  }

  /* =====================================================================
   * 11. 评论不弹窗：把评论弹层嵌到条目下方
   * ===================================================================== */
  var docked = null;
  var dockRequest = null;
  var dockRaf = 0;

  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  var lastItemAnchor = null;

  // 找到点击目标所属的回答/文章卡片；不再依赖评论按钮的标签名或 .ContentItem-actions
  function nearestItemAnchor(node) {
    if (!node || node.nodeType !== 1) return null;
    var known = canonicalItemRoot(node);
    if (known) return known;
    var el = node, best = null;
    for (var i = 0; el && el !== document.body && el !== document.documentElement && i < 16; i++, el = el.parentElement) {
      if (!el.querySelectorAll) continue;
      var nt = el.querySelectorAll('.ContentItem-title, .Post-Title').length;
      var nb = el.querySelectorAll('.RichContent, .Post-RichText').length;
      if (nt === 1 || (nt === 0 && nb === 1)) best = el;
      else if (nt > 1 || nb > 1) break;
    }
    return best;
  }

  function findCommentModal() {
    // 不限定 .Modal-wrapper：新版知乎/React 弹层的类名可能变化，按“评论内容 + 浮层祖先”识别
    var markers = $$('.CommentListModal, .Comments-container, .CommentListV2, .CommentTopbar');
    for (var i = 0; i < markers.length; i++) {
      var m = markers[i];
      if (!m.isConnected || !isElementVisible(m)) continue;
      if (m.closest('#zh-panel-mask, #zh-tag-mask, .zh-docked-modal')) continue;
      // 页面本来就内联显示的评论（位于卡片内部）不是弹窗，无需处理
      if (m.closest('.TopstoryItem, .List-item, .AnswerItem, .ContentItem')) continue;

      var w = null, el = m;
      for (var k = 0; el && el !== document.body && el !== document.documentElement && k < 18; k++, el = el.parentElement) {
        if (el.nodeType !== 1) continue;
        var cs = getComputedStyle(el);
        if (cs.position === 'fixed' || el.getAttribute('role') === 'dialog' || /modal|dialog|drawer|popup|overlay/i.test(String(el.className || ''))) w = el;
      }
      if (!w) w = m.closest('.Modal-wrapper, [class*="Modal-wrapper"], [role="dialog"]');
      if (!w) continue;
      if (w === (docked && docked.wrapper)) continue;
      if (w.getAttribute('data-zh-docked') === '1') continue;
      if (w.closest('#zh-panel-mask, #zh-tag-mask')) continue;
      if (!isElementVisible(w)) continue;
      var wcs = getComputedStyle(w);
      if (parseFloat(wcs.opacity) === 0) continue;
      return w;
    }
    return null;
  }

  function findItemByPoint(x, y) {
    var cards = $$('.TopstoryItem, .List-item, .AnswerItem, .ContentItem, .SearchResult-Card');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (c.closest('#zh-panel-mask, #zh-tag-mask, .Modal-wrapper, .zh-docked-modal')) continue;
      var r = c.getBoundingClientRect();
      if (r.width < 60 || r.height < 20) continue;
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return canonicalItemRoot(c) || c;
    }
    return null;
  }

  function scheduleDock(item, node, x, y) {
    dockRequest = { item: item || null, node: node || null, x: x, y: y, ts: Date.now() };
    [60, 180, 400, 800, 1400, 2200].forEach(function (ms) { setTimeout(tryDock, ms); });
  }

  // 把弹层内部仍然是 fixed/absolute 的对话框根节点强制改回文档流（应对哈希类名）
  function flattenInnerDialog(w) {
    if (!w || !w.querySelectorAll) return;
    var nodes = w.querySelectorAll('div, section, dialog, [role="dialog"]');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n === w) continue;
      var cs = getComputedStyle(n);
      if (cs.position === 'fixed' || (cs.position === 'absolute' && n.getAttribute('role') === 'dialog')) {
        n.classList.add('zh-dock-static');
      }
    }
  }

  function tryDock() {
    if (!cfg.inlineComments) { dockRequest = null; return; }
    if (docked) {
      if (!docked.wrapper.isConnected || !isElementVisible(docked.wrapper)) {
        undock();
      } else if (dockRequest && dockRequest.item && dockRequest.item !== docked.item && (Date.now() - dockRequest.ts) < 3000) {
        var ni = dockRequest.item;
        dockRequest = null;
        if (docked.spacer && docked.spacer.parentNode) docked.spacer.parentNode.removeChild(docked.spacer);
        if (ni.parentNode) ni.parentNode.insertBefore(docked.spacer, ni.nextSibling);
        if (docked.item) markCardWithComments(docked.item, false);
        markCardWithComments(ni, true);
        docked.item = ni;
        updateDockLayout();
        return;
      } else {
        return;
      }
    }
    if (!dockRequest || (Date.now() - dockRequest.ts) > 5000) { dockRequest = null; return; }
    var w = findCommentModal();
    if (!w) return;
    var req = dockRequest;
    var item = req.item && req.item.isConnected ? req.item : null;
    if (!item && req.node) item = nearestItemAnchor(req.node);
    if (!item && req.x != null) item = findItemByPoint(req.x, req.y);
    if (!item) return; // 等下一次定时器/交互再判断
    dockRequest = null;
    dockModal(w, item);
  }

  // 标记评论区的回复输入框（「理性发言，友善互动」等），用于整体隐藏
  function markReplyBoxes(scope) {
    var roots = scope ? [scope] : $$('.zh-docked-modal, .Comments-container, .CommentListModal');
    for (var i = 0; i < roots.length; i++) {
      var root = roots[i];
      if (!root || !root.querySelectorAll) continue;
      var fields = $$('textarea, [contenteditable="true"], [contenteditable=""], input[type="text"]', root);
      for (var j = 0; j < fields.length; j++) {
        var f = fields[j];
        // 评论弹层 / 评论容器内的输入框就是回复框，不依赖占位文案或知乎类名
        var editor = f.closest('[class*="CommentEditor"], [class*="ReplyEditor"], [class*="EditorV2"], form[class*="Comment"]');
        if (editor && root.contains(editor) && !editor.querySelector('.CommentItemV2, .CommentItem, .CommentContent, .CommentTopbar')) {
          editor.classList.add('zh-reply-box');
          continue;
        }
        // 没有语义类名（哈希类名）时：从输入框向上找 4 层内的纯编辑器外壳，遇到评论列表/弹层容器立刻停手
        var box = f, p = f.parentElement, steps = 0;
        while (p && p !== root && steps < 4) {
          var pcls = String(p.className || '');
          if (/Modal|CommentList|CommentContent|CommentItem|CommentTopbar|Comments-container/i.test(pcls)) break;
          if (p.querySelector && p.querySelector('.CommentItemV2, .CommentItem, .CommentList, .CommentListV2, .CommentContent, .CommentTopbar')) break;
          if (p.querySelectorAll && p.querySelectorAll('textarea, [contenteditable="true"]').length > 1) break;
          var txt = String(p.textContent || '').replace(/\s+/g, '');
          if (txt.length > 90) break;
          box = p; p = p.parentElement; steps++;
        }
        if (box && box !== root) box.classList.add('zh-reply-box');
      }
      $$('[class*="CommentEditor"], [class*="ReplyEditor"]', root).forEach(function (e) {
        if (e.querySelector('.CommentItemV2, .CommentItem, .CommentContent')) return;
        e.classList.add('zh-reply-box');
      });
    }
  }

  // 标记内嵌评论弹层最外层的对话框卡片，供「无缝衔接 / 隐藏外框」精确套用边框
  function markDockCard(w) {
    if (!w || !w.querySelectorAll) return null;
    var list = $$('.CommentListModal, .Modal, [class*="Modal-modal"], [role="dialog"]', w).filter(function (n) {
      return n !== w && !n.closest('.zh-dock-backdrop');
    });
    var card = null;
    for (var i = 0; i < list.length; i++) {
      var n = list[i], nested = false;
      for (var j = 0; j < list.length; j++) {
        if (list[j] !== n && list[j].contains(n)) { nested = true; break; }
      }
      if (!nested) { card = n; break; }
    }
    if (!card) {
      for (var k = 0; k < w.children.length; k++) {
        var ch = w.children[k];
        if (ch.nodeType === 1 && !ch.classList.contains('zh-dock-backdrop') && getComputedStyle(ch).display !== 'none') { card = ch; break; }
      }
    }
    if (card) card.classList.add('zh-dock-card');
    return card;
  }

  // 给「正在展示评论的回答卡片」打标记（兼容 List-item 包 TopstoryItem 的嵌套结构）
  function markCardWithComments(item, on) {
    if (!item || !item.classList) return;
    var nodes = [item];
    if (item.querySelectorAll) {
      $$('.TopstoryItem, .List-item', item).forEach(function (n) { if (n !== item) nodes.push(n); });
    }
    nodes.forEach(function (n) { n.classList.toggle('zh-card-with-comments', !!on); });
  }

  var DOCK_STYLE_PROPS = ['position', 'right', 'bottom', 'left', 'top', 'width', 'height'];

  function dockModal(w, item) {
    var spacer = document.createElement('div');
    spacer.className = 'zh-comment-spacer';
    if (item.parentNode) item.parentNode.insertBefore(spacer, item.nextSibling);
    // 新版评论弹层的定位写在行内 style 上，先保存原值，关闭内嵌时原样还原（否则再次打开会错位）
    var origStyle = {};
    DOCK_STYLE_PROPS.forEach(function (k) {
      origStyle[k] = { v: w.style.getPropertyValue(k), p: w.style.getPropertyPriority(k) };
    });
    w.classList.add('zh-docked-modal');
    w.setAttribute('data-zh-docked', '1');
    // 隐藏遮罩层（新版匿名遮罩 div 没有语义类名）
    Array.prototype.forEach.call(w.children || [], function (ch) {
      if (ch.nodeType !== 1) return;
      if (ch.matches('.Modal-backdrop, .CommentListModal, .Modal, [role="dialog"], [class*="Modal-modal"], [class*="backdrop"], [class*="Backdrop"]')) return;
      var cs = getComputedStyle(ch);
      if (cs.position === 'absolute' || cs.position === 'fixed') ch.classList.add('zh-dock-backdrop');
    });
    flattenInnerDialog(w);
    var card = markDockCard(w);
    markReplyBoxes(w);
    markCardWithComments(item, true);
    var ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(function () { scheduleDockLayout(); });
      try { ro.observe(w); } catch (e) { }
    }
    docked = { wrapper: w, item: item, spacer: spacer, ro: ro, origStyle: origStyle, card: card };
    updateDockLayout();
    setTimeout(function () { if (docked && docked.wrapper === w) { flattenInnerDialog(w); markReplyBoxes(w); updateDockLayout(); } }, 120);
    setTimeout(function () { if (docked && docked.wrapper === w) { markReplyBoxes(w); updateDockLayout(); } }, 400);
    setTimeout(function () { if (docked && docked.wrapper === w) { flattenInnerDialog(w); markDockCard(w); markReplyBoxes(w); updateDockLayout(); } }, 700);
  }

  function scheduleDockLayout() {
    if (dockRaf) return;
    dockRaf = requestAnimationFrame(function () { dockRaf = 0; updateDockLayout(); });
  }

  function updateDockLayout() {
    if (!docked) return;
    var d = docked;
    if (!d.wrapper.isConnected || !d.item.isConnected) { undock(); return; }
    var merge = !!cfg.mergeComments;
    var r = d.item.getBoundingClientRect();
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var width = Math.max(300, Math.min(r.width, vw - 24));
    var left0 = Math.max(8, Math.min(r.left + (r.width - width) / 2, vw - width - 8));
    // 无缝衔接模式：评论区紧贴卡片底部（0 间距）；普通模式保留 10px 间距
    var top0 = r.bottom + (merge ? 0 : 10);
    var s = d.wrapper.style;
    if (merge) {
      // 评论内容左右内边距对齐回答卡片的文本内边距，看起来是同一张卡片
      var pad = 22;
      try {
        var ip = parseFloat(getComputedStyle(d.item).paddingLeft) || 0;
        if (ip < 4) {
          var inner = d.item.querySelector('.TopstoryItem, .AnswerItem, .ContentItem') || d.item;
          ip = parseFloat(getComputedStyle(inner).paddingLeft) || 0;
        }
        if (ip >= 4) pad = Math.round(ip);
      } catch (e) { }
      s.setProperty('--zh-dock-pad', pad + 'px');
    } else {
      s.removeProperty('--zh-dock-pad');
    }
    s.setProperty('position', 'absolute', 'important');
    s.setProperty('right', 'auto', 'important');
    s.setProperty('bottom', 'auto', 'important');
    s.setProperty('width', width + 'px', 'important');
    s.setProperty('height', 'auto', 'important');
    s.setProperty('left', (left0 + window.scrollX) + 'px', 'important');
    s.setProperty('top', (top0 + window.scrollY) + 'px', 'important');
    // 自动修正偏移（无论 offsetParent 是谁都对齐到条目下方）
    for (var i = 0; i < 2; i++) {
      var cur = d.wrapper.getBoundingClientRect();
      var dx = left0 - cur.left;
      var dy = top0 - cur.top;
      if (Math.abs(dx) < 1.5 && Math.abs(dy) < 1.5) break;
      s.setProperty('left', ((parseFloat(s.left) || 0) + dx) + 'px', 'important');
      s.setProperty('top', ((parseFloat(s.top) || 0) + dy) + 'px', 'important');
    }
    var h = d.wrapper.offsetHeight || 0;
    if (h > 0) {
      var target = h + (merge ? 12 : 8);
      if (Math.abs((parseFloat(d.spacer.style.height) || 0) - target) > 2) d.spacer.style.height = target + 'px';
    }
  }

  function undock() {
    if (!docked) return;
    var d = docked;
    docked = null;
    try { if (d.ro) d.ro.disconnect(); } catch (e) { }
    if (d.wrapper) {
      d.wrapper.classList.remove('zh-docked-modal');
      d.wrapper.removeAttribute('data-zh-docked');
      var os = d.origStyle || {};
      DOCK_STYLE_PROPS.forEach(function (k) {
        var o = os[k];
        if (o && o.v) d.wrapper.style.setProperty(k, o.v, o.p);
        else d.wrapper.style.removeProperty(k);
      });
      $$('.zh-dock-static, .zh-dock-backdrop', d.wrapper).forEach(function (n) { n.classList.remove('zh-dock-static', 'zh-dock-backdrop'); });
      $$('.zh-dock-card', d.wrapper).forEach(function (n) { n.classList.remove('zh-dock-card'); });
      d.wrapper.classList.remove('zh-dock-card');
    }
    if (d.item) markCardWithComments(d.item, false);
    if (d.spacer && d.spacer.parentNode) d.spacer.parentNode.removeChild(d.spacer);
  }

  function hideStaleModal(w) {
    if (!w) return;
    w.setAttribute('data-zh-stale-modal', '1');
    w.classList.add('zh-force-hidden');
  }

  function clearStaleModals() {
    $$('.Modal-wrapper[data-zh-stale-modal]').forEach(function (w) {
      w.classList.remove('zh-force-hidden');
      w.removeAttribute('data-zh-stale-modal');
    });
  }

  function closeDockedWithModal() {
    if (!docked) return;
    var w = docked.wrapper;
    var btn = w.querySelector('.Modal-close, button[aria-label="关闭"], [aria-label="关闭"], [aria-label="Close"], .Modal-closeButton, [class*="Modal-close"], [class*="Zi--Close"]');
    undock();
    if (btn) { try { btn.click(); } catch (e) { } }
    try {
      var esc = new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true });
      document.dispatchEvent(esc);
    } catch (e) { }
    setTimeout(function () {
      if (w.isConnected && isElementVisible(w) && !w.classList.contains('zh-docked-modal')) {
        var btn2 = w.querySelector('.Modal-close, [aria-label="关闭"], [aria-label="Close"], [class*="Modal-close"], [class*="Close"]');
        if (btn2) { try { btn2.click(); } catch (e) { } }
        setTimeout(function () {
          if (w.isConnected && isElementVisible(w) && !w.classList.contains('zh-docked-modal')) hideStaleModal(w);
        }, 180);
      }
    }, 120);
  }

  function closeDockedRelated(el) {
    if (!docked) return;
    var di = docked.item;
    if (!di) return;
    if (di === el || el.contains(di) || di.contains(el)) closeDockedWithModal();
  }

  /* =====================================================================
   * 12. 主处理流程
   * ===================================================================== */
  var lastHref = '';
  var scanTimer = null;

  function getCardRoots() {
    var set = [];
    var seen = [];
    var nodes = $$('.ContentItem');
    for (var i = 0; i < nodes.length; i++) {
      var ci = nodes[i];
      if (ci.closest('#zh-panel-mask, #zh-tag-mask, .GlobalSideBar, .Question-sideColumn, .Topstory-sideColumn, .SearchSideBar, .Recommendations-Main, .Comments-container, .CommentItemV2, .CommentItem, .zh-docked-modal')) continue;
      var root = ci.closest('.TopstoryItem') || ci.closest('.List-item') || ci.closest('.AnswerItem') || ci;
      if (seen.indexOf(root) === -1) { seen.push(root); set.push(root); }
    }
    return set;
  }

  function processCard(root) {
    var ci = root.matches && root.matches('.ContentItem') ? root : root.querySelector('.ContentItem');
    if (!ci) return;
    var info;
    try { info = getCardInfo(root, ci); } catch (e) { return; }
    var ev = evaluateCard(root, ci, info);

    if (ev.hide) {
      root.classList.add('zh-filtered');
      root.dataset.zhReason = ev.hide;
    } else {
      root.classList.remove('zh-filtered');
      delete root.dataset.zhReason;
    }

    if (ev.star) {
      root.classList.add('zh-blockstar');
      if (!ci.querySelector('.zh-star-placeholder')) {
        var ph = document.createElement('div');
        ph.className = 'zh-star-placeholder';
        ph.textContent = '*** 该内容来自黑名单用户，已替换为 ***';
        ci.insertBefore(ph, ci.firstChild);
      }
    } else {
      root.classList.remove('zh-blockstar');
      $$('.zh-star-placeholder', root).forEach(function (n) { n.remove(); });
    }

    var isFeed = root.classList.contains('TopstoryItem');
    var isSearch = !isFeed && !!root.closest('.SearchMain');

    if ((isFeed || isSearch) && cfg.showTypeLabels) addBadge(root, ci);
    else { $$('.zh-type-badge', root).forEach(function (n) { n.remove(); }); $$('.ContentItem-title.zh-has-badge', root).forEach(function (n) { n.classList.remove('zh-has-badge'); }); }

    if (isFeed && !ev.hide && !ev.star) addUninterestBtn(root, ci, info);
    addAuthorBlockBtn(root, ci, info);
    ensureMoreMenu(root, ci, info);
    dedupeCollapseButtons(root, ci);
    syncCardTime(root, ci);
  }

  function processAll() {
    if (!document.body) return;
    // URL 变化（SPA 路由）
    if (location.href !== lastHref) {
      lastHref = location.href;
      applyPageClass();
    }
    blockedIndex = buildBlockedIndex();
    niTitleSet = {};
    (cfg.notInterested || []).forEach(function (x) { if (x && x.title) niTitleSet[x.title] = 1; });

    var html = document.documentElement;
    html.classList.toggle('zh-beautify', !!cfg.beautifyFeed);
    html.classList.toggle('zh-hover', !!cfg.hoverHighlight);
    html.classList.toggle('zh-typo', true);
    html.classList.toggle('zh-media', true);

    processChrome();
    scheduleChromeFix();

    var roots = getCardRoots();
    for (var i = 0; i < roots.length; i++) {
      try { processCard(roots[i]); } catch (e) { }
    }
    processComments();
    markReplyBoxes();
    markActionButtons(document);
    fixLinks(document);

    // 已展开的内嵌评论是否被关闭
    if (docked && (!docked.wrapper.isConnected || !isElementVisible(docked.wrapper))) undock();

    var st = document.getElementById('zh-stat-filtered');
    if (st) st.textContent = String($$('.zh-filtered').length);
  }

  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(function () {
      scanTimer = null;
      processAll();
    }, 140);
  }

  /* =====================================================================
   * 13. 全局事件
   * ===================================================================== */
  var eventsBound = false;

  function bindGlobalEvents() {
    if (eventsBound) return;
    eventsBound = true;

    // 点击内嵌评论框的关闭按钮后，及时取消内嵌状态（防止知乎只是隐藏弹层而非移除节点）
    document.addEventListener('click', function (e) {
      if (!docked) return;
      var t = e.target;
      if (!t || !t.closest || !docked.wrapper.contains(t)) return;
      if (t.closest('.Modal-close, button[aria-label="关闭"], [aria-label="关闭"], .Modal-closeButton')) {
        setTimeout(function () { if (docked) undock(); }, 80);
      }
    }, true);

    // 点击捕获：直达链接 / 评论按钮 → 内嵌展开 / 空白处折叠
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (cfg.hideSidebars) applyCentering(); }, 200);
    });

    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || t.nodeType !== 1) return;
      if (t.closest('#zh-panel-mask, #zh-tag-mask, #zh-gear, .zh-docked-modal')) return;

      // 1) 外链直达（兜底）
      if (cfg.directLinks) {
        var a = t.closest('a[href]');
        if (a) {
          var href = a.getAttribute('href') || '';
          if (a.dataset.zhDirect === '1' || /link\.zhihu\.com/.test(href) || /^\/link\?/.test(href)) {
            var real = extractTargetUrl(a.href);
            if (real) {
              e.preventDefault();
              e.stopPropagation();
              window.open(real, '_blank', 'noopener,noreferrer');
              return;
            }
          }
        }
      }

      // 2) 评论：不限定按钮类名/标签，记录锚点并等待评论弹层出现后内嵌到条目下方
      if (cfg.inlineComments) {
        var anchor = nearestItemAnchor(t);
        if (anchor) lastItemAnchor = anchor;
        var labelEl = t.closest('button, a, [role="button"]') || t;
        var labelTxt = normBtnText(labelEl);
        if (labelTxt.length > 30) labelTxt = normBtnText(t);
        var isCollapseClick = /收起评论/.test(labelTxt) && labelTxt.length <= 24;
        if (isCollapseClick) {
          // 这是关闭评论的点击，不要重新内嵌；稍后同步取消内嵌状态
          setTimeout(function () {
            if (docked && (!docked.wrapper.isConnected || !isElementVisible(docked.wrapper))) undock();
          }, 220);
        } else if (!t.closest('.Modal-wrapper, [role="dialog"]') || !findCommentModal()) {
          clearStaleModals();
          scheduleDock(anchor || lastItemAnchor, t, e.clientX, e.clientY);
        }
      }
    }, true);

    // 空白处收起（独立捕获，参考「知乎-两侧空白快捷收起修复补丁」的可靠做法）：
    // 先收起已展开的评论，再收起可视区内已展开的回答；捕获阶段触发，避免被页面 stopPropagation 拦截
    document.addEventListener('click', function (e) {
      if (!cfg.clickBlankCollapse) return;
      if (e.button !== 0) return;
      var t = e.target;
      if (!t || t.nodeType !== 1) return;
      if (t.closest('#zh-panel-mask, #zh-tag-mask, #zh-gear, .Modal-wrapper')) return;
      // 避开链接/按钮等可交互元素，防止误触
      if (t.closest('a, button, input, textarea, select, video, audio, label, [contenteditable="true"], [role="button"], [role="link"], [role="textbox"], [role="tab"]')) return;
      var sel = window.getSelection && window.getSelection();
      if (sel && String(sel).trim().length > 0) return;
      if (!isInSideBlank(e)) return;
      collapseOnBlankClick(e);
    }, true);

    // 右键点两侧空白 → 回到顶部（同参考补丁）
    document.addEventListener('contextmenu', function (e) {
      if (!cfg.clickBlankCollapse) return;
      var t = e.target;
      if (t && t.closest && t.closest('#zh-panel-mask, #zh-tag-mask, .Modal-wrapper')) return;
      if (!isInSideBlank(e)) return;
      e.preventDefault();
      window.scrollTo(0, 0);
    }, true);

    // 滚动/缩放时重算内嵌评论位置（防止条目宽度变化）
    window.addEventListener('resize', function () { if (docked) scheduleDockLayout(); });
    document.addEventListener('scroll', function () { if (docked) scheduleDockLayout(); }, true);

    // 点击菜单外部关闭「…」更多菜单
    document.addEventListener('click', function (e) {
      var t = e.target;
      $$('.zh-more-wrap.is-open').forEach(function (w) {
        if (!t || !w.contains(t)) w.classList.remove('is-open');
      });
    });

    // Esc 关闭面板/标签弹窗
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      $$('.zh-more-wrap.is-open').forEach(function (w) { w.classList.remove('is-open'); });
      var tm = document.getElementById('zh-tag-mask');
      if (tm) { tm.remove(); return; }
      var pm = document.getElementById('zh-panel-mask');
      if (pm) pm.remove();
    });
  }

  function startObserver() {
    if (!window.MutationObserver) return;
    var obs = new MutationObserver(function (muts) {
      var hasAdded = false;
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].addedNodes && muts[i].addedNodes.length) { hasAdded = true; break; }
      }
      if (hasAdded) {
        scheduleScan();
        if (dockRequest) tryDock();
        else if (cfg.inlineComments && !docked) {
          // 键盘快捷键或异步重渲染打开评论弹层时，也能兜底内嵌
          for (var m = 0; m < muts.length; m++) {
            var an = muts[m].addedNodes || [];
            for (var n = 0; n < an.length; n++) {
              var nd = an[n];
              if (nd.nodeType === 1 && (nd.matches('.Modal-wrapper, [role="dialog"]') ||
                (nd.querySelector && nd.querySelector('.Comments-container, .CommentListV2, .CommentTopbar')))) {
                if (findCommentModal()) scheduleDock(lastItemAnchor, null, null, null);
                break;
              }
            }
          }
        }
      } else if (docked && !docked.wrapper.isConnected) {
        undock();
      }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  /* =====================================================================
   * 14. 设置面板
   * ===================================================================== */
  var UI_CSS = [
    '#zh-gear{position:fixed;right:18px;bottom:86px;z-index:2147483000;width:42px;height:42px;border-radius:50%;border:none;background:#1772f6;color:#fff;font-size:19px;line-height:42px;text-align:center;cursor:pointer;box-shadow:0 4px 14px rgba(23,114,246,.4);opacity:.9;transition:transform .15s,opacity .15s;padding:0;}',
    '#zh-gear:hover{opacity:1;transform:scale(1.07);}',
    '#zh-toast{position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:2147483600;background:rgba(20,24,32,.92);color:#fff;font:14px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;padding:10px 18px;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:70vw;pointer-events:none;opacity:0;transition:opacity .2s;}',
    '#zh-toast.zh-show{opacity:1;}',
    '#zh-panel-mask{position:fixed;inset:0;z-index:2147483500;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;font-size:14px;line-height:1.55;color:#1f2329;text-align:left;}',
    '#zh-panel-mask *{box-sizing:border-box;}',
    '#zh-panel{width:min(920px,95vw);height:min(700px,90vh);background:#fff;border-radius:16px;box-shadow:0 24px 70px rgba(0,0,0,.35);display:flex;flex-direction:column;overflow:hidden;}',
    '.zh-panel-head{display:flex;align-items:center;justify-content:space-between;padding:13px 20px;border-bottom:1px solid #eef0f3;background:#fafbfc;flex:none;}',
    '.zh-panel-title{font-size:16px;font-weight:700;color:#111827;}',
    '.zh-panel-title small{font-weight:400;color:#9ca3af;margin-left:8px;font-size:12px;}',
    '.zh-panel-close{border:none;background:transparent;font-size:17px;color:#6b7280;cursor:pointer;width:32px;height:32px;border-radius:8px;line-height:32px;}',
    '.zh-panel-close:hover{background:#eef0f3;color:#111;}',
    '.zh-panel-body{flex:1;display:flex;min-height:0;}',
    '.zh-tabs{width:148px;flex:none;background:#f7f8fa;border-right:1px solid #eef0f3;padding:10px 8px;display:flex;flex-direction:column;gap:2px;overflow:auto;}',
    '.zh-tab{border:none;background:transparent;text-align:left;padding:9px 12px;border-radius:8px;font-size:14px;color:#4b5563;cursor:pointer;line-height:1.5;white-space:nowrap;}',
    '.zh-tab:hover{background:#eef1f5;}',
    '.zh-tab.is-active{background:#e8f1ff;color:#1772f6;font-weight:600;}',
    '.zh-content{flex:1;overflow-y:auto;padding:18px 24px 30px;}',
    '.zh-sec-title{font-size:13px;font-weight:700;color:#6b7280;letter-spacing:.5px;margin:20px 0 6px;padding-bottom:6px;border-bottom:1px dashed #e5e7eb;}',
    '.zh-sec-title:first-child{margin-top:0;}',
    '.zh-row{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:9px 2px;cursor:pointer;}',
    '.zh-row-main{display:flex;flex-direction:column;}',
    '.zh-row-main b{font-weight:500;color:#1f2329;font-size:14px;}',
    '.zh-row-main i{font-style:normal;font-size:12px;color:#9ca3af;margin-top:2px;}',
    '.zh-row input[type=checkbox]{width:18px;height:18px;accent-color:#1772f6;flex:none;margin-top:2px;cursor:pointer;}',
    '.zh-num{display:flex;align-items:center;justify-content:space-between;padding:5px 2px;font-size:14px;color:#374151;gap:10px;}',
    '.zh-num-in{display:flex;align-items:center;gap:4px;flex:none;}',
    '.zh-num input,.zh-input{width:84px;padding:5px 8px;border:1px solid #d1d5db;border-radius:7px;font-size:14px;outline:none;color:#111827;background:#fff;}',
    '.zh-num input:focus,.zh-input:focus,.zh-content textarea:focus{border-color:#1772f6;box-shadow:0 0 0 3px rgba(23,114,246,.12);}',
    '.zh-num em{font-style:normal;color:#9ca3af;font-size:12px;}',
    '.zh-grid5{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:2px 24px;}',
    '.zh-content textarea{width:100%;border:1px solid #d1d5db;border-radius:8px;padding:8px 10px;font-size:13px;line-height:1.6;resize:vertical;font-family:inherit;outline:none;color:#111827;background:#fff;}',
    '.zh-field{display:block;margin:10px 0;}',
    '.zh-field>span{display:block;font-size:13px;color:#4b5563;margin-bottom:5px;font-weight:500;}',
    '.zh-btn{display:inline-flex;align-items:center;gap:6px;border:1px solid #d1d5db;background:#fff;color:#374151;padding:6px 12px;border-radius:8px;font-size:13px;cursor:pointer;line-height:1.4;}',
    '.zh-btn:hover{border-color:#1772f6;color:#1772f6;}',
    '.zh-btn.zh-primary{background:#1772f6;border-color:#1772f6;color:#fff;}',
    '.zh-btn.zh-primary:hover{background:#0f63dd;color:#fff;}',
    '.zh-btn.zh-danger{color:#dc2626;border-color:#fca5a5;}',
    '.zh-btn.zh-danger:hover{background:#fef2f2;}',
    '.zh-btn:disabled{opacity:.55;cursor:not-allowed;}',
    '.zh-btn-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0;}',
    '.zh-theme-chips,.zh-tag-chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px;}',
    '.zh-theme-chip{border:1px solid #d1d5db;background:#fff;border-radius:999px;padding:6px 14px;font-size:13px;cursor:pointer;color:#374151;display:inline-flex;align-items:center;gap:6px;}',
    '.zh-theme-chip i{width:14px;height:14px;border-radius:50%;display:inline-block;border:1px solid rgba(0,0,0,.12);}',
    '.zh-theme-chip.is-on{border-color:#1772f6;color:#1772f6;background:#eff6ff;font-weight:600;}',
    '.zh-chip{border:1px solid #d1d5db;background:#fff;border-radius:999px;padding:4px 12px;font-size:12px;cursor:pointer;color:#4b5563;}',
    '.zh-chip.is-on{background:#1772f6;border-color:#1772f6;color:#fff;}',
    '.zh-hint{font-size:12px;color:#9ca3af;line-height:1.75;margin:6px 0;}',
    '.zh-li{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid #eef0f3;border-radius:8px;margin-bottom:6px;background:#fafbfc;}',
    '.zh-li-main{flex:1;min-width:0;}',
    '.zh-li-name{font-size:13px;color:#1f2329;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;}',
    '.zh-li-name i{font-style:normal;color:#9ca3af;font-weight:400;margin-left:6px;font-size:12px;}',
    '.zh-li-sub{font-size:12px;color:#9ca3af;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;margin-top:2px;}',
    '.zh-li-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;}',
    '.zh-tag{font-size:11px;background:#eef4ff;color:#2563eb;padding:1px 7px;border-radius:999px;}',
    '.zh-mini{border:none;background:transparent;color:#6b7280;font-size:12px;cursor:pointer;padding:3px 6px;border-radius:6px;flex:none;}',
    '.zh-mini:hover{background:#eef1f5;color:#111;}',
    '.zh-mini.zh-danger:hover{color:#dc2626;background:#fef2f2;}',
    '.zh-status{font-size:12px;color:#6b7280;margin-left:6px;}',
    '.zh-badge-count{display:inline-block;background:#eef4ff;color:#2563eb;border-radius:999px;padding:1px 8px;font-size:12px;margin-left:6px;}',
    '.zh-empty{font-size:12px;color:#9ca3af;padding:8px 2px;}',
    '#zh-tag-mask{position:fixed;inset:0;z-index:2147483550;background:rgba(15,23,42,.5);display:flex;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;font-size:14px;line-height:1.55;color:#1f2329;text-align:left;}',
    '#zh-tag-mask *{box-sizing:border-box;}',
    '#zh-tag-box{width:min(470px,92vw);background:#fff;border-radius:14px;padding:20px 22px;box-shadow:0 20px 60px rgba(0,0,0,.35);}',
    '.zh-tag-h{font-size:15px;font-weight:700;margin-bottom:4px;}',
    '.zh-tag-tip{font-size:12px;color:#9ca3af;margin-bottom:8px;}',
    '.zh-tag-custom{display:flex;gap:8px;margin:4px 0 14px;}',
    '.zh-tag-custom input{flex:1;border:1px solid #d1d5db;border-radius:8px;padding:6px 10px;font-size:13px;outline:none;}',
    '.zh-tag-foot{display:flex;gap:8px;align-items:center;justify-content:flex-end;}',
    '.zh-range{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:8px 2px;}',
    '.zh-range-main{display:flex;flex-direction:column;min-width:0;}',
    '.zh-range-main b{font-weight:500;color:#1f2329;font-size:14px;}',
    '.zh-range-main i{font-style:normal;font-size:12px;color:#9ca3af;margin-top:2px;}',
    '.zh-range-ctl{display:flex;align-items:center;gap:10px;flex:none;width:210px;}',
    '.zh-range input[type=range]{flex:1;accent-color:#1772f6;cursor:pointer;}',
    '.zh-range-ctl em{font-style:normal;font-size:12px;color:#6b7280;width:46px;text-align:right;flex:none;font-variant-numeric:tabular-nums;}',
    '.zh-bg-box{border:1px solid #eef0f3;border-radius:10px;padding:10px 12px 4px;margin:8px 0 4px;background:#fafbfc;}',
    '.zh-bg-pick,.zh-bg-url{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;}',
    '.zh-bg-pick label.zh-btn{cursor:pointer;}',
    '.zh-pal{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 8px;}',
    '.zh-pal span{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#4b5563;background:#fff;border:1px solid #e5e7eb;border-radius:999px;padding:2px 9px 2px 4px;}',
    '.zh-pal i{width:16px;height:16px;border-radius:50%;display:inline-block;border:1px solid rgba(0,0,0,.12);}'
  ].join('\n');

  function injectUIStyle() {
    if (document.getElementById('zh-reader-ui-style')) return;
    var s = document.createElement('style');
    s.id = 'zh-reader-ui-style';
    s.textContent = UI_CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function ensureGear() {
    if (!document.body || document.getElementById('zh-gear')) return;
    var g = document.createElement('button');
    g.id = 'zh-gear';
    g.type = 'button';
    g.title = '知乎清爽阅读 · 设置';
    g.textContent = '⚙';
    g.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openPanel(); });
    document.body.appendChild(g);
  }

  var currentTab = 'layout';
  var TABS = [
    ['layout', '布局与外观'],
    ['interact', '交互增强'],
    ['type', '字号与尺寸'],
    ['filter', '屏蔽内容'],
    ['uninterest', '不感兴趣'],
    ['blacklist', '黑名单'],
    ['io', '导入导出']
  ];
  var THEME_OPTS = [
    ['default', '默认（原版白）', '#ffffff'],
    ['paper', '暖纸护眼', '#f4f0e5'],
    ['green', '护眼绿', '#dfeadb'],
    ['blue', '浅蓝灰', '#e8eef5'],
    ['dark', '夜间深色', '#111317'],
    ['custom', '自定义', '']
  ];

  function cbRow(path, label, hint) {
    return '<label class="zh-row"><span class="zh-row-main"><b>' + esc(label) + '</b>' + (hint ? '<i>' + esc(hint) + '</i>' : '') + '</span><input type="checkbox" data-path="' + path + '"' + (getPath(cfg, path) ? ' checked' : '') + '></label>';
  }
  function numRow(path, label, unit, min, max, step) {
    return '<label class="zh-num"><span>' + esc(label) + '</span><span class="zh-num-in"><input type="number" data-path="' + path + '" value="' + (Number(getPath(cfg, path)) || 0) + '" min="' + (min == null ? 0 : min) + '" max="' + (max == null ? 99999 : max) + '"' + (step ? ' step="' + step + '"' : '') + '><em>' + esc(unit || '') + '</em></span></label>';
  }
  function selRow(path, label, opts) {
    var cur = getPath(cfg, path);
    return '<label class="zh-num"><span>' + esc(label) + '</span><select class="zh-input" data-path="' + path + '" style="width:112px;">' + opts.map(function (o) {
      return '<option value="' + o[0] + '"' + (cur === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select></label>';
  }

  function rangeRow(path, label, hint, min, max, step, unit) {
    var v = Number(getPath(cfg, path));
    if (!isFinite(v)) v = min;
    return '<label class="zh-range"><span class="zh-range-main"><b>' + esc(label) + '</b>' + (hint ? '<i>' + esc(hint) + '</i>' : '') + '</span><span class="zh-range-ctl"><input type="range" data-path="' + path + '" data-live="1" data-unit="' + esc(unit || '') + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"><em data-range-val="' + path + '">' + v + esc(unit || '') + '</em></span></label>';
  }
  function paletteChipsHTML(pal) {
    if (!pal || !pal.top) return '<div class="zh-hint">尚未取色：选择本地图片或点「重新从图片取色」，这里会显示从图片取到的颜色。</div>';
    return '<div class="zh-pal">' + [['顶部', pal.top], ['中部', pal.mid || pal.avg], ['底部', pal.bottom], ['主色', pal.accent]]
      .filter(function (x) { return /^#[0-9a-f]{6}$/i.test(x[1] || ''); })
      .map(function (x) { return '<span><i style="background:' + x[1] + '"></i>' + esc(x[0]) + ' ' + esc(String(x[1]).toUpperCase()) + '</span>'; }).join('') + '</div>';
  }

  function parseKeywords(text) {
    var seen = {};
    var out = [];
    String(text || '').split(/[\n,，;；]+/).forEach(function (s) {
      s = s.trim();
      if (s && !seen[s]) { seen[s] = 1; out.push(s); }
    });
    return out;
  }

  function fmtTime(ts) {
    try {
      var d = new Date(ts);
      function p(n) { return String(n).padStart(2, '0'); }
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }

  function userRowHTML(u, type, idx) {
    var tags = (u.tags || []).map(function (t) { return '<span class="zh-tag">' + esc(t) + '</span>'; }).join('');
    return '<div class="zh-li"><div class="zh-li-main"><span class="zh-li-name">' + esc(u.name || '(未命名)') + (u.urlToken ? '<i>@' + esc(u.urlToken) + '</i>' : '') + '</span>' +
      (tags ? '<div class="zh-li-tags">' + tags + '</div>' : '') + '</div>' +
      '<button type="button" class="zh-mini" data-action="editTags" data-type="' + type + '" data-idx="' + idx + '">标签</button>' +
      '<button type="button" class="zh-mini zh-danger" data-action="delUser" data-type="' + type + '" data-idx="' + idx + '">移除</button></div>';
  }

  var TAB_HTML = {
    layout: function () {
      var w = cfg.widths;
      var chips = THEME_OPTS.map(function (o) {
        return '<button type="button" class="zh-theme-chip' + (cfg.theme === o[0] ? ' is-on' : '') + '" data-action="theme" data-theme="' + o[0] + '">' + (o[2] ? '<i style="background:' + o[2] + '"></i>' : '') + esc(o[1]) + '</button>';
      }).join('');
      return '' +
        '<div class="zh-sec-title">顶栏与页面</div>' +
        cbRow('hideMsgIcon', '隐藏顶部「消息 / 通知」图标', '顶栏保留：关注 / 推荐 / 热榜 / 搜索框 / 头像') +
        cbRow('hideChatIcon', '隐藏顶部「私信」图标', '顶部的私信气泡按钮') +
        cbRow('hideLeftNav', '隐藏左侧导航（首页 / 专栏 / 圈子 等）', '新版知乎左侧整条导航栏，隐藏后正文区域更宽、更居中') +
        cbRow('keepOnlyMainTabs', '顶栏只保留 关注 / 推荐 / 热榜', '隐藏顶栏与导航里的 首页 / 专栏 / 圈子 / AI Works / 故事 / 创作中心 等入口') +
        cbRow('hideSidebars', '隐藏右侧栏与页脚备案信息', '右侧创作中心 / 作者卡片 / 推荐关注，以及底部或右侧的 ICP 备案页脚；正文按设定宽度居中') +
        cbRow('hideWriteArea', '隐藏「分享此刻的想法」框', '首页顶部的发布框') +
        '<div class="zh-sec-title">顶栏配色与间距</div>' +
        selRow('header.bg', '顶栏背景', [['card', '跟随卡片（与主体一致）'], ['glass', '毛玻璃半透明'], ['none', '不修改（知乎原样）']]) +
        selRow('header.align', '顶栏内容范围', [['content', '与正文同宽居中'], ['full', '通栏（左右贴边）']]) +
        selRow('header.dist', '顶栏排布方式', [['center', '整组居中（推荐）'], ['right', 'Logo靠左 · 头像靠右']]) +
        rangeRow('header.gapLogo', '知乎图标 ↔ 导航间距', '知乎 Logo 与「关注 / 推荐 / 热榜」之间的距离', 0, 120, 1, 'px') +
        rangeRow('header.gapTabs', '导航项间距', '关注 / 推荐 / 热榜 三个选项之间的间隔', 4, 60, 1, 'px') +
        rangeRow('header.gapSearch', '导航 ↔ 搜索框间距', '热榜与搜索框之间的距离', 0, 120, 1, 'px') +
        rangeRow('header.searchWidth', '搜索框宽度', '搜索框的总宽度；居中排布时越大，整组越宽', 200, 720, 4, 'px') +
        rangeRow('header.gapActions', '搜索框 ↔ 头像间距', '整组居中时是实际间距；Logo靠左·头像靠右时是最小间距', 0, 160, 1, 'px') +
        rangeRow('header.padX', '顶栏左右留白', '顶栏内容离窗口左右边缘的距离', 0, 100, 1, 'px') +
        '<div class="zh-btn-row"><button type="button" class="zh-btn" data-action="resetHeader">恢复默认顶栏间距</button><span class="zh-hint">拖动滑块实时生效；顶栏颜色默认跟随卡片，和正文主体保持一致。</span></div>' +
        '<div class="zh-sec-title">页面宽度（px）</div>' +
        '<div class="zh-grid5">' +
        numRow('widths.home', '首页', 'px', 600, 3000) +
        numRow('widths.question', '问题页', 'px', 600, 3000) +
        numRow('widths.search', '搜索页', 'px', 600, 3000) +
        numRow('widths.collection', '收藏页', 'px', 600, 3000) +
        numRow('widths.article', '文章页', 'px', 600, 3000) +
        '</div>' +
        '<div class="zh-btn-row"><button type="button" class="zh-btn" data-action="resetWidths">全部恢复 1000px</button><span class="zh-hint">修改后立即生效；仅在「隐藏左右侧栏」开启时生效。</span></div>' +
        '<div class="zh-sec-title">阅读背景色</div>' +
        '<div class="zh-theme-chips">' + chips + '</div>' +
        '<div class="zh-row"><span class="zh-row-main"><b>自定义背景色</b><i>选择「自定义」后使用该颜色；会自动匹配文字深浅</i></span><input type="color" data-path="customBg" value="' + esc(/^#[0-9a-f]{6}$/i.test(cfg.customBg) ? cfg.customBg : '#f6f3ea') + '" style="width:44px;height:28px;border:none;background:transparent;cursor:pointer;"></div>' +
        '<div class="zh-sec-title">自定义背景图片</div>' +
        cbRow('bgImage.enabled', '启用自定义背景图片', '图片固定铺满整个窗口垫在最底层，卡片与文字浮在上面；可在下方调节图片模糊、不透明度和遮罩') +
        '<div class="zh-bg-box">' +
        '<div class="zh-bg-pick"><label class="zh-btn" for="zh-bg-file">选择本地图片</label><input type="file" id="zh-bg-file" accept="image/*" hidden><button type="button" class="zh-btn" data-action="clearBgImage">移除本地图片</button><span class="zh-status" id="zh-bg-status">' + (bgImgData ? '已保存本地图片（自动压缩后存在本地）' : '未选择本地图片') + '</span></div>' +
        '<div class="zh-bg-url"><input class="zh-input" id="zh-bg-url" placeholder="或粘贴图片直链 https://…/bg.jpg" value="' + esc((cfg.bgImage || {}).url || '') + '" style="flex:1;min-width:200px;"><button type="button" class="zh-btn" data-action="applyBgUrl">应用链接</button></div>' +
        paletteChipsHTML((cfg.bgImage || {}).palette) +
        rangeRow('bgImage.opacity', '背景图片不透明度', '0 = 完全透明看不见，100 = 原图完整显示', 0, 100, 1, '%') +
        rangeRow('bgImage.overlay', '图片同色系渐变遮罩', '按图片取色生成上中下渐变，越高越接近纯色、文字越清楚；0 = 不加遮罩', 0, 100, 1, '%') +
        rangeRow('bgImage.cardOpacity', '卡片不透明度', '越低背景图越能透过卡片；建议 70% 以上保证可读', 15, 100, 1, '%') +
        rangeRow('bgImage.blur', '背景图片模糊', '柔化背景图细节，避免抢正文注意力', 0, 40, 1, 'px') +
        cbRow('bgImage.sample', '配色跟随图片（自动取色 + 渐变）', '从图片取上/中/下与主色，自动决定深浅文字、卡片和渐变背景；关闭则沿用上面选的阅读背景色主题') +
        '<div class="zh-btn-row"><button type="button" class="zh-btn" data-action="resampleBg">重新从图片取色</button><button type="button" class="zh-btn" data-action="resetBgImage">恢复默认背景参数</button></div>' +
        '<div class="zh-hint">本地图片会自动压缩到最长边 1920px 后保存在浏览器本地（不随配置导出）；图片链接需要重新取色时会尝试拉取像素，受图片站点跨域限制时仅显示图片、不自动取色。</div>' +
        '</div>' +
        '<div class="zh-sec-title">推荐页美化</div>' +
        cbRow('beautifyFeed', '问答卡片美化', '圆角卡片、留白与阴影，更适合长时间阅读') +
        cbRow('hoverHighlight', '悬停显示浅蓝色聚焦框', '鼠标移到回答 / 卡片上时出现浅蓝描边') +
        cbRow('showTypeLabels', '显示信息流标签', '在标题左侧同行显示：问答 / 文章 / 视频 / 想法 / 提问') +
        cbRow('iosActions', 'iOS 风格操作栏', '把赞同 / 反对 / 评论 / 收藏 / 分享这一行美化成胶囊按钮、圆角图标与克制的蓝灰配色') +
        cbRow('hideExtraActions', '「不感兴趣 / 屏蔽作者」收进「…」菜单', '隐藏卡片右上角的「不感兴趣」与右下角的「屏蔽作者」，统一放进操作栏的省略号菜单') +
        cbRow('flatActions', '去掉操作栏外框，融入问答卡片', '去掉赞同 / 评论 / 收藏这一行外面的长条边框、底色和阴影，贴合卡片底部') +
        cbRow('moveTimeRight', '「发布于…」移到卡片右下角', '把发布时间从正文左下方移到操作栏最右侧') +
        '<div class="zh-sec-title">操作栏按钮隐藏（可单独勾选）</div>' +
        cbRow('actionHide.vote', '隐藏「赞同」按钮', '只隐藏赞同胶囊；其余按钮、收起、时间仍保留') +
        cbRow('actionHide.downvote', '隐藏「反对」按钮', '只隐藏反对（踩）按钮') +
        cbRow('actionHide.comment', '隐藏「评论」按钮', '只隐藏评论入口；评论总数不再显示') +
        cbRow('actionHide.collect', '隐藏「收藏」按钮', '只隐藏收藏按钮') +
        cbRow('actionHide.like', '隐藏「喜欢 / 点赞」按钮', '只隐藏喜欢（点赞）按钮') +
        cbRow('actionHide.thank', '隐藏「感谢 / ✦ 闪光」按钮', '隐藏操作栏里带 ✦ 闪光图标的按钮（感谢 / AI 解读等，按文案与图标自动识别）') +
        cbRow('actionHide.share', '隐藏「分享」按钮', '只隐藏分享按钮') +
        cbRow('actionHide.more', '隐藏知乎自带「…」更多按钮', '隐藏知乎原生的省略号菜单（分享 / 举报 / 不感兴趣等入口）') +
        cbRow('actionHide.moreMenu', '隐藏脚本「…」菜单按钮', '隐藏脚本添加的省略号按钮；隐藏后将无法从操作栏打开「不感兴趣 / 屏蔽作者」菜单') +
        cbRow('actionHide.collapse', '隐藏「收起」按钮', '隐藏收起胶囊；仍可点击旁边空白处收起回答，不影响折叠功能') +
        cbRow('actionHide.other', '隐藏其他未识别按钮', '兜底项：隐藏操作栏里以上未匹配到的按钮（如新版图标、额外功能入口）') +
        '<div class="zh-sec-title">操作栏按钮颜色</div>' +
        '<div class="zh-row"><span class="zh-row-main"><b>赞同按钮</b><i>赞同胶囊的主色（文字保持白色）</i></span><input type="color" data-path="actionColors.vote" value="' + esc(/^#[0-9a-f]{6}$/i.test((cfg.actionColors || {}).vote || '') ? cfg.actionColors.vote : '#007aff') + '" style="width:44px;height:28px;border:none;background:transparent;cursor:pointer;"></div>' +
        '<div class="zh-row"><span class="zh-row-main"><b>评论按钮</b><i>评论胶囊的图标与文字颜色（底色自动取同色浅底）</i></span><input type="color" data-path="actionColors.comment" value="' + esc(/^#[0-9a-f]{6}$/i.test((cfg.actionColors || {}).comment || '') ? cfg.actionColors.comment : '#6b7280') + '" style="width:44px;height:28px;border:none;background:transparent;cursor:pointer;"></div>' +
        '<div class="zh-row"><span class="zh-row-main"><b>收藏按钮</b><i>收藏胶囊的图标与文字颜色（底色自动取同色浅底）</i></span><input type="color" data-path="actionColors.collect" value="' + esc(/^#[0-9a-f]{6}$/i.test((cfg.actionColors || {}).collect || '') ? cfg.actionColors.collect : '#6b7280') + '" style="width:44px;height:28px;border:none;background:transparent;cursor:pointer;"></div>' +
        '<div class="zh-btn-row"><button type="button" class="zh-btn" data-action="resetActionColors">恢复默认颜色</button><span class="zh-hint">以上颜色仅在「iOS 风格操作栏」开启时生效。</span></div>';
    },
    interact: function () {
      return '' +
        '<div class="zh-sec-title">阅读交互</div>' +
        cbRow('clickBlankCollapse', '点击旁边空白处，收起回答和评论', '先收起已展开的评论（收起评论），再点空白收起当前点击高度对应的回答（恢复为摘要 + 阅读全文，按钮在屏幕外也能收起）；右键空白回到顶部') +
        cbRow('inlineComments', '查看评论不弹窗，直接在下方展开', '点评论按钮后，原评论弹层会内嵌展开在该条回答下方，不遮挡页面') +
        cbRow('hideReplyBox', '隐藏评论区回复框', '隐藏评论区顶部的「理性发言，友善互动」输入框，只看评论') +
        cbRow('hideCommentFrame', '隐藏评论区外框线', '去掉内嵌评论区四周的边框、阴影和轮廓线，让评论直接浮在页面上') +
        cbRow('mergeComments', '评论与问答无缝衔接成一个整体', '内嵌评论区紧贴回答卡片底部，沿用回答卡片的底色、边框和左右内边距，去掉独立卡片的割裂感') +
        cbRow('directLinks', '回答内链接直接跳转目标网站', '跳过 link.zhihu.com 中转与安全提示页') +
        '<div class="zh-sec-title">使用说明</div>' +
        '<div class="zh-hint">· 点击正文两侧空白：先收起已展开的评论，再点一次收起当前可视区内已展开的回答（走知乎原生收起，恢复为摘要预览 + 阅读全文）。<br>· 评论内嵌展开依赖知乎自己的评论框，若知乎改版导致定位不准，可关闭此项回退为原弹窗。<br>· 外部链接拦截只作用于 <b>link.zhihu.com/?target=…</b> 形式的中转链接，站内链接不受影响。</div>';
    },
    type: function () {
      return '' +
        '<div class="zh-sec-title">字号（px）</div>' +
        '<div class="zh-grid2">' +
        numRow('fonts.listTitle', '列表标题', 'px', 12, 40) +
        numRow('fonts.listContent', '列表内容', 'px', 12, 40) +
        numRow('fonts.answerTitle', '回答标题', 'px', 12, 40) +
        numRow('fonts.answerContent', '回答内容', 'px', 12, 40) +
        numRow('fonts.articleTitle', '文章标题', 'px', 12, 60) +
        numRow('fonts.articleContent', '文章内容', 'px', 12, 40) +
        numRow('fonts.lineHeight', '正文行高', '', 1.2, 3, 0.05) +
        '</div>' +
        '<div class="zh-sec-title">图片 / 视频尺寸</div>' +
        '<div class="zh-grid2">' +
        numRow('media.imgMaxHeight', '图片最大高度', 'px（0 不限）', 0, 5000) +
        numRow('media.imgMaxWidth', '图片最大宽度', 'px（0 不限）', 0, 5000) +
        numRow('media.videoMaxHeight', '视频最大高度', 'px（0 不限）', 0, 5000) +
        numRow('media.listImgWidth', '列表图片宽度', 'px（0 默认）', 0, 2000) +
        '</div>' +
        '<div class="zh-hint">图片按比例缩放（object-fit: contain），不会拉伸变形。</div>';
    },
    filter: function () {
      var f = cfg.filter;
      return '' +
        cbRow('filter.enabled', '启用内容屏蔽', '关闭后仅保留黑名单与「不感兴趣」记录生效') +
        '<label class="zh-field"><span>标题关键词（每行一个，也可用逗号分隔）</span><textarea data-path="filter.titleKeywords" rows="3" placeholder="例：引战&#10;抽奖">' + esc((f.titleKeywords || []).join('\n')) + '</textarea></label>' +
        '<label class="zh-field"><span>内容关键词（匹配回答/列表正文，命中即隐藏）</span><textarea data-path="filter.contentKeywords" rows="3" placeholder="例：加微信&#10;私信我">' + esc((f.contentKeywords || []).join('\n')) + '</textarea></label>' +
        '<div class="zh-sec-title">低赞屏蔽</div>' +
        '<div class="zh-grid2">' +
        numRow('filter.minLikesList', '列表低赞内容（低于 N 赞）', '赞，0=关闭', 0, 100000) +
        numRow('filter.minLikesAnswer', '低赞回答（低于 N 赞）', '赞，0=关闭', 0, 100000) +
        '</div>' +
        '<div class="zh-sec-title">按类型屏蔽</div>' +
        cbRow('filter.blockAnonymous', '屏蔽匿名回答', '作者显示为「匿名用户」的回答') +
        cbRow('filter.blockFictional', '屏蔽「虚构创作」', '带虚构创作标签的回答 / 内容') +
        cbRow('filter.blockEbook', '屏蔽「电子书」', '带电子书标签的回答 / 内容') +
        cbRow('filter.blockYanxuan', '屏蔽盐选专栏回答', '盐选专栏 / 付费盐选内容') +
        '<div class="zh-sec-title">生效范围</div>' +
        cbRow('filter.applyOnList', '列表页（首页推荐 / 关注 / 搜索）', '') +
        cbRow('filter.applyOnAnswer', '回答页（问题详情下的全部回答）', '') +
        '<div class="zh-hint">当前页面已屏蔽：<span class="zh-badge-count" id="zh-stat-filtered">' + $$('.zh-filtered').length + '</span> 条（仅统计本次打开页面）</div>';
    },
    uninterest: function () {
      var list = cfg.notInterested || [];
      var rows = list.length ? list.map(function (it, i) {
        return '<div class="zh-li"><div class="zh-li-main"><span class="zh-li-name">' + esc(it.title || '(无标题)') + '</span><span class="zh-li-sub">' + esc(fmtTime(it.ts)) + (it.id ? ' · ID ' + esc(it.id) : '') + '</span></div>' +
          '<button type="button" class="zh-mini zh-danger" data-action="delNi" data-idx="' + i + '">移除</button></div>';
      }).join('') : '<div class="zh-empty">暂无记录。点击推荐页卡片标题右侧的「不感兴趣」即可隐藏并记录。</div>';
      return '' +
        '<div class="zh-sec-title">不感兴趣记录 <span class="zh-badge-count">' + list.length + ' / 500</span></div>' +
        '<div class="zh-hint">点击「不感兴趣」后会：① 立即隐藏该条；② 尝试调用知乎 <code>/api/v4/zrec-feedback/uninterested</code> 接口减少类似推荐；③ 记录标题，之后知乎再次推送同样标题的内容会自动隐藏。</div>' +
        '<div class="zh-btn-row"><button type="button" class="zh-btn zh-danger" data-action="clearNi">清空全部记录</button></div>' +
        '<div id="zh-ni-list">' + rows + '</div>';
    },
    blacklist: function () {
      var bl = cfg.blacklist;
      var zh = bl.blockedUsers || [];
      var local = bl.localBlockedUsers || [];
      var zhRows = zh.length ? zh.map(function (u, i) { return userRowHTML(u, 'zhihu', i); }).join('') : '<div class="zh-empty">还没有同步知乎黑名单。</div>';
      var localRows = local.length ? local.map(function (u, i) { return userRowHTML(u, 'local', i); }).join('') : '<div class="zh-empty">本地黑名单为空。可在回答/评论旁点「屏蔽作者 / 屏蔽」添加。</div>';
      return '' +
        cbRow('blacklist.enabled', '启用黑名单', '对黑名单用户的内容 / 评论生效') +
        '<div class="zh-grid2">' +
        selRow('blacklist.contentMode', '其发布的内容', [['hide', '隐藏'], ['star', '替换为 *']]) +
        selRow('blacklist.commentMode', '其发布的评论', [['hide', '隐藏'], ['star', '替换为 *']]) +
        '</div>' +
        '<div class="zh-sec-title">知乎黑名单 <span class="zh-badge-count">' + zh.length + ' 人</span></div>' +
        '<div class="zh-btn-row"><button type="button" class="zh-btn" data-action="syncBlacklist">同步知乎黑名单</button><button type="button" class="zh-btn zh-danger" data-action="clearZhihu">清空已同步</button><span class="zh-status" id="zh-bl-status"></span></div>' +
        '<div class="zh-hint">从知乎账号同步屏蔽名单（分页读取 <code>/api/v3/settings/blocked_users</code>），同步后会保留你之前给这些用户打的标签。</div>' +
        '<div id="zh-bl-zhihu">' + zhRows + '</div>' +
        '<div class="zh-sec-title">本地黑名单 <span class="zh-badge-count">' + local.length + ' 人</span></div>' +
        '<div class="zh-btn-row"><input class="zh-input" id="zh-bl-name" placeholder="昵称（必填）" style="width:130px;"><input class="zh-input" id="zh-bl-token" placeholder="主页链接或 url_token（选填）" style="width:210px;"><button type="button" class="zh-btn zh-primary" data-action="addLocal">添加</button><button type="button" class="zh-btn zh-danger" data-action="clearLocal">清空本地</button></div>' +
        '<div class="zh-hint">主页链接示例：https://www.zhihu.com/people/xxxx ，直接粘贴整段即可。添加后可在列表里点「标签」分类。</div>' +
        '<div id="zh-bl-local">' + localRows + '</div>';
    },
    io: function () {
      return '' +
        '<div class="zh-sec-title">导出配置</div>' +
        '<div class="zh-hint">导出内容包含：全部开关、宽度 / 字号、关键词、知乎黑名单、本地黑名单（含标签）、不感兴趣记录。</div>' +
        '<div class="zh-btn-row"><button type="button" class="zh-btn zh-primary" data-action="exportConfig">生成导出内容</button><button type="button" class="zh-btn" data-action="copyConfig">复制到剪贴板</button><button type="button" class="zh-btn" data-action="downloadConfig">下载 JSON 文件</button><span class="zh-status" id="zh-io-status"></span></div>' +
        '<textarea id="zh-io-text" rows="8" placeholder="点击「生成导出内容」后这里会出现 JSON；也可以把别人分享的 JSON 粘贴到这里再导入"></textarea>' +
        '<div class="zh-sec-title">导入配置</div>' +
        '<div class="zh-btn-row"><input type="file" id="zh-io-file" accept=".json,application/json" style="font-size:12px;"><button type="button" class="zh-btn" data-action="importMerge">合并导入</button><button type="button" class="zh-btn zh-danger" data-action="importOverwrite">覆盖导入</button><span class="zh-status" id="zh-io-msg"></span></div>' +
        '<div class="zh-hint"><b>合并导入</b>：只把黑名单、关键词、不感兴趣记录合并进来（用户按 ID / url_token / 昵称去重并合并标签），其余开关保持当前设置。<br><b>覆盖导入</b>：用导入的配置完整替换当前配置。</div>';
    }
  };

  function renderPanelTab(tab) {
    currentTab = tab;
    var content = document.getElementById('zh-tab-content');
    if (!content) return;
    content.innerHTML = (TAB_HTML[tab] || TAB_HTML.layout)();
    $$('#zh-panel .zh-tab').forEach(function (b) { b.classList.toggle('is-active', b.dataset.tab === tab); });
    content.scrollTop = 0;
  }

  function openPanel(tab) {
    if (document.getElementById('zh-panel-mask')) return;
    var mask = document.createElement('div');
    mask.id = 'zh-panel-mask';
    mask.innerHTML = '<div id="zh-panel" role="dialog" aria-label="知乎清爽阅读设置">' +
      '<div class="zh-panel-head"><div class="zh-panel-title">知乎清爽阅读 <small>v2.3.0 · 设置自动保存并立即生效</small></div><button type="button" class="zh-panel-close" data-action="closePanel" title="关闭 (Esc)">✕</button></div>' +
      '<div class="zh-panel-body"><nav class="zh-tabs">' + TABS.map(function (t) {
        return '<button type="button" class="zh-tab" data-tab="' + t[0] + '">' + esc(t[1]) + '</button>';
      }).join('') + '</nav><div class="zh-content" id="zh-tab-content"></div></div></div>';
    document.body.appendChild(mask);
    renderPanelTab(tab || 'layout');

    mask.addEventListener('change', function (e) {
      var el = e.target;
      var path = el && el.getAttribute && el.getAttribute('data-path');
      if (!path) return;
      var val;
      if (el.type === 'checkbox') val = el.checked;
      else if (el.type === 'number') val = el.value === '' ? 0 : Number(el.value);
      else if (el.type === 'range') val = Number(el.value);
      else if (path === 'filter.titleKeywords' || path === 'filter.contentKeywords') val = parseKeywords(el.value);
      else val = el.value;
      setPath(cfg, path, val);
      saveConfig();
      applyAll();
    });

    // 滑块实时预览（背景图片参数），关键词输入时实时生效（防抖）
    var kwTimer = null;
    var liveTimer = null;
    mask.addEventListener('input', function (e) {
      var el = e.target;
      var path = el && el.getAttribute && el.getAttribute('data-path');
      if (!path) return;
      if (el.type === 'range' && el.getAttribute('data-live')) {
        var rv = Number(el.value);
        setPath(cfg, path, rv);
        var out = mask.querySelector('[data-range-val="' + path + '"]');
        if (out) out.textContent = rv + (el.getAttribute('data-unit') || '');
        clearTimeout(liveTimer);
        liveTimer = setTimeout(function () { saveConfig(); updateCSS(); applyTheme(); }, 60);
        return;
      }
      if (path !== 'filter.titleKeywords' && path !== 'filter.contentKeywords') return;
      setPath(cfg, path, parseKeywords(el.value));
      clearTimeout(kwTimer);
      kwTimer = setTimeout(function () { saveConfig(); applyAll(); }, 320);
    });

    mask.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      var tabBtn = t.closest('.zh-tab');
      if (tabBtn) { renderPanelTab(tabBtn.dataset.tab); return; }

      var el = t.closest('[data-action]');
      if (!el) {
        if (t === mask) mask.remove();
        return;
      }
      var action = el.dataset.action;
      if (action === 'closePanel') { mask.remove(); return; }

      if (action === 'theme') {
        cfg.theme = el.dataset.theme;
        saveConfig();
        applyAll();
        renderPanelTab('layout');
        return;
      }
      if (action === 'resetActionColors') {
        cfg.actionColors = { vote: '#007aff', comment: '#6b7280', collect: '#6b7280' };
        saveConfig(); applyAll(); renderPanelTab('layout');
        return;
      }
      if (action === 'clearBgImage') { clearBgImage(); return; }
      if (action === 'applyBgUrl') { applyBgUrlFromPanel(); return; }
      if (action === 'resampleBg') { resampleBgImage(); return; }
      if (action === 'resetBgImage') {
        cfg.bgImage.opacity = 85; cfg.bgImage.overlay = 45; cfg.bgImage.cardOpacity = 92; cfg.bgImage.blur = 0; cfg.bgImage.sample = true;
        saveConfig(); applyAll(); renderPanelTab('layout');
        return;
      }
      if (action === 'resetHeader') {
        cfg.header = clone(DEFAULT_CFG.header);
        saveConfig(); applyAll(); renderPanelTab('layout');
        return;
      }
      if (action === 'resetWidths') {
        ['home', 'question', 'search', 'collection', 'article'].forEach(function (k) { cfg.widths[k] = 1000; });
        saveConfig(); applyAll(); renderPanelTab('layout');
        return;
      }
      if (action === 'syncBlacklist') { doSyncZhihuBlacklist(el); return; }
      if (action === 'clearZhihu') {
        if (!confirm('确定清空已同步的知乎黑名单吗？（不会影响知乎服务器上的名单）')) return;
        cfg.blacklist.blockedUsers = [];
        saveConfig(); applyAll(); renderPanelTab('blacklist');
        return;
      }
      if (action === 'clearLocal') {
        if (!confirm('确定清空本地黑名单吗？')) return;
        cfg.blacklist.localBlockedUsers = [];
        saveConfig(); applyAll(); renderPanelTab('blacklist');
        return;
      }
      if (action === 'addLocal') { addLocalFromInputs(); return; }
      if (action === 'delUser') {
        var arr = el.dataset.type === 'zhihu' ? cfg.blacklist.blockedUsers : cfg.blacklist.localBlockedUsers;
        arr.splice(Number(el.dataset.idx), 1);
        saveConfig(); applyAll(); renderPanelTab('blacklist');
        return;
      }
      if (action === 'editTags') {
        var list = el.dataset.type === 'zhihu' ? cfg.blacklist.blockedUsers : cfg.blacklist.localBlockedUsers;
        var u = list[Number(el.dataset.idx)];
        if (u) openTagDialog(u, false, el.dataset.type);
        return;
      }
      if (action === 'delNi') {
        cfg.notInterested.splice(Number(el.dataset.idx), 1);
        saveConfig(); applyAll(); renderPanelTab('uninterest');
        return;
      }
      if (action === 'clearNi') {
        if (!cfg.notInterested.length) return;
        if (!confirm('确定清空全部「不感兴趣」记录吗？')) return;
        cfg.notInterested = [];
        saveConfig(); applyAll(); renderPanelTab('uninterest');
        return;
      }
      if (action === 'exportConfig') { doExport(); return; }
      if (action === 'copyConfig') { doCopyExport(); return; }
      if (action === 'downloadConfig') { doDownloadExport(); return; }
      if (action === 'importMerge') { doImport(false); return; }
      if (action === 'importOverwrite') { doImport(true); return; }
    });

    mask.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'zh-bg-file') {
        var bf = e.target.files && e.target.files[0];
        if (bf) handleBgFile(bf);
        return;
      }
      if (e.target && e.target.id === 'zh-io-file') {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          var ta = document.getElementById('zh-io-text');
          if (ta) ta.value = String(reader.result || '');
          setIoStatus('已读取文件：' + f.name);
        };
        reader.readAsText(f);
      }
    });
  }

  function setIoStatus(msg) {
    var s = document.getElementById('zh-io-status') || document.getElementById('zh-io-msg');
    if (s) s.textContent = msg || '';
  }

  function exportObject() {
    return { app: 'zhihu-reader', version: '2.3.0', exportedAt: new Date().toISOString(), config: cfg };
  }
  function doExport() {
    var ta = document.getElementById('zh-io-text');
    if (ta) { ta.value = JSON.stringify(exportObject(), null, 2); setIoStatus('已生成，共 ' + ta.value.length + ' 字符'); }
  }
  function doCopyExport() {
    var ta = document.getElementById('zh-io-text');
    if (!ta || !ta.value.trim()) doExport();
    if (!ta.value.trim()) return;
    var text = ta.value;
    function ok() { setIoStatus('已复制到剪贴板'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok).catch(function () { ta.select(); document.execCommand('copy'); ok(); });
    } else { ta.select(); document.execCommand('copy'); ok(); }
  }
  function doDownloadExport() {
    var ta = document.getElementById('zh-io-text');
    if (!ta || !ta.value.trim()) doExport();
    var blob = new Blob([ta.value], { type: 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    var d = new Date();
    function p(n) { return String(n).padStart(2, '0'); }
    a.href = URL.createObjectURL(blob);
    a.download = 'zhihu-reader-config-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    setIoStatus('已下载');
  }

  function normalizeIncoming(obj) {
    if (!obj || typeof obj !== 'object') throw new Error('内容不是有效的 JSON 对象');
    var src = (obj.config && typeof obj.config === 'object') ? obj.config : obj;
    if ((Array.isArray(obj.blockedUsers) || Array.isArray(obj.localBlockedUsers)) && !src.blacklist) {
      src = Object.assign({}, src, {
        blacklist: {
          blockedUsers: Array.isArray(obj.blockedUsers) ? obj.blockedUsers : [],
          localBlockedUsers: Array.isArray(obj.localBlockedUsers) ? obj.localBlockedUsers : []
        }
      });
    }
    return mergeDefaults(DEFAULT_CFG, src);
  }

  function mergeUsers(a, b) {
    var map = new Map();
    function keyOf(u) { return String(u.id || u.urlToken || u.name || '').toLowerCase(); }
    [].concat(a || [], b || []).forEach(function (u) {
      if (!u) return;
      var k = keyOf(u);
      if (!k) return;
      var prev = map.get(k);
      if (prev) {
        var tags = Array.from(new Set([].concat(prev.tags || [], u.tags || [])));
        map.set(k, Object.assign({}, prev, u, { tags: tags }));
      } else {
        var copy = Object.assign({}, u);
        copy.tags = Array.isArray(u.tags) ? u.tags.slice() : [];
        map.set(k, copy);
      }
    });
    return Array.from(map.values());
  }

  function mergeNotInterested(a, b) {
    var seen = {};
    var out = [];
    [].concat(a || [], b || []).forEach(function (it) {
      if (!it) return;
      var k = String(it.title || it.id || '');
      if (!k || seen[k]) return;
      seen[k] = 1;
      out.push(it);
    });
    return out;
  }

  function doImport(overwrite) {
    var ta = document.getElementById('zh-io-text');
    var msg = document.getElementById('zh-io-msg');
    var text = ta ? ta.value.trim() : '';
    if (!text) { if (msg) msg.textContent = '请先粘贴 JSON 或选择文件'; return; }
    var inc;
    try { inc = normalizeIncoming(JSON.parse(text)); } catch (e) {
      if (msg) msg.textContent = '解析失败：' + e.message;
      return;
    }
    if (overwrite) {
      if (!confirm('覆盖导入会完全替换当前全部设置（含黑名单、关键词等），确定继续吗？')) return;
      cfg = inc;
    } else {
      cfg.blacklist.blockedUsers = mergeUsers(cfg.blacklist.blockedUsers, inc.blacklist.blockedUsers);
      cfg.blacklist.localBlockedUsers = mergeUsers(cfg.blacklist.localBlockedUsers, inc.blacklist.localBlockedUsers);
      cfg.filter.titleKeywords = Array.from(new Set([].concat(cfg.filter.titleKeywords || [], inc.filter.titleKeywords || [])));
      cfg.filter.contentKeywords = Array.from(new Set([].concat(cfg.filter.contentKeywords || [], inc.filter.contentKeywords || [])));
      cfg.notInterested = mergeNotInterested(cfg.notInterested, inc.notInterested);
    }
    saveConfig();
    applyAll();
    renderPanelTab(currentTab);
    var sum = '合并完成：知乎黑名单 ' + cfg.blacklist.blockedUsers.length + ' 人，本地黑名单 ' + cfg.blacklist.localBlockedUsers.length + ' 人，标题词 ' + cfg.filter.titleKeywords.length + ' 个，内容词 ' + cfg.filter.contentKeywords.length + ' 个。';
    setIoStatus(overwrite ? '覆盖导入完成' : sum);
    void msg;
  }

  function addLocalFromInputs() {
    var nameEl = document.getElementById('zh-bl-name');
    var tokenEl = document.getElementById('zh-bl-token');
    var name = nameEl ? nameEl.value.trim() : '';
    var tokenRaw = tokenEl ? tokenEl.value.trim() : '';
    if (!name && !tokenRaw) { showToast('请填写昵称或主页链接'); return; }
    var token = tokenRaw;
    var m = tokenRaw.match(/\/people\/([^/?#\s]+)/);
    if (m) token = decodeURIComponent(m[1]);
    var user = { id: '', name: name || token, urlToken: token, tags: [] };
    openTagDialog(user, true, 'local', function () { renderPanelTab('blacklist'); });
  }

  async function doSyncZhihuBlacklist(btn) {
    var status = document.getElementById('zh-bl-status');
    function say(s) { if (status) status.textContent = s; }
    if (btn) btn.disabled = true;
    say('正在同步…');
    try {
      var out = [];
      var offset = 0;
      var oldAll = [].concat(cfg.blacklist.blockedUsers || [], cfg.blacklist.localBlockedUsers || []);
      var total = 0;
      for (var page = 0; page < 200; page++) {
        var res = await apiFetch('https://www.zhihu.com/api/v3/settings/blocked_users?offset=' + offset + '&limit=20', {
          method: 'GET',
          headers: apiHeaders({ 'accept': 'application/json, text/plain, */*', 'x-requested-with': 'XMLHttpRequest' })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status + (res.status === 403 ? '（接口校验或未登录）' : ''));
        var j = await res.json();
        var data = j.data || [];
        if (j.paging && j.paging.totals) total = j.paging.totals;
        data.forEach(function (u) {
          var prev = oldAll.filter(function (x) { return x && ((u.id && x.id === u.id) || (u.url_token && x.urlToken && x.urlToken === u.url_token)); })[0];
          out.push({ id: u.id || '', name: u.name || u.url_token || '', urlToken: u.url_token || u.urlToken || '', tags: (prev && prev.tags) ? prev.tags.slice() : [] });
        });
        if ((j.paging && j.paging.is_end) || data.length === 0) break;
        offset += 20;
      }
      cfg.blacklist.blockedUsers = out;
      saveConfig();
      applyAll();
      say('已同步 ' + out.length + ' 人' + (total && total !== out.length ? '（服务器共 ' + total + ' 人）' : ''));
      if (currentTab === 'blacklist') renderPanelTab('blacklist');
      setTimeout(function () { var s2 = document.getElementById('zh-bl-status'); if (s2) s2.textContent = '已同步 ' + out.length + ' 人'; }, 0);
    } catch (e) {
      say('同步失败：' + (e && e.message ? e.message : e));
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ---------------- 标签选择弹窗 ---------------- */
  var tagState = null;

  function openTagDialog(user, isNew, sourceType, onDone) {
    var old = document.getElementById('zh-tag-mask');
    if (old) old.remove();
    var initialTags = Array.isArray(user.tags) ? user.tags.slice() : [];
    tagState = { user: { id: user.id || '', name: user.name || '', urlToken: user.urlToken || '', tags: initialTags }, isNew: !!isNew, sourceType: sourceType || 'local', onDone: onDone || null };

    function allTags() {
      var out = PRESET_TAGS.slice();
      tagState.user.tags.forEach(function (t) { if (out.indexOf(t) === -1) out.push(t); });
      return out;
    }
    function renderChips() {
      var box = document.querySelector('#zh-tag-mask .zh-tag-chips');
      if (!box) return;
      box.innerHTML = allTags().map(function (t) {
        var on = tagState.user.tags.indexOf(t) !== -1;
        return '<button type="button" class="zh-chip' + (on ? ' is-on' : '') + '" data-tag="' + esc(t) + '">' + esc(t) + '</button>';
      }).join('');
    }

    var mask = document.createElement('div');
    mask.id = 'zh-tag-mask';
    mask.innerHTML = '<div id="zh-tag-box">' +
      '<div class="zh-tag-h">' + (isNew ? '屏蔽用户' : '编辑黑名单用户') + '：<span>' + esc(user.name || '(未命名)') + '</span></div>' +
      '<div class="zh-tag-tip">选择标签（可多选，方便以后在黑名单里管理）：</div>' +
      '<div class="zh-tag-chips"></div>' +
      '<div class="zh-tag-custom"><input id="zh-tag-input" placeholder="自定义标签，回车添加"><button type="button" class="zh-btn" id="zh-tag-addbtn">添加</button></div>' +
      '<div class="zh-tag-foot">' +
      (isNew ? '' : '<button type="button" class="zh-btn zh-danger" id="zh-tag-unblock" style="margin-right:auto;">解除屏蔽</button>') +
      '<button type="button" class="zh-btn" id="zh-tag-cancel">取消</button>' +
      '<button type="button" class="zh-btn zh-primary" id="zh-tag-ok">' + (isNew ? '确认屏蔽' : '保存标签') + '</button>' +
      '</div></div>';
    document.body.appendChild(mask);
    renderChips();

    function addCustomTag() {
      var inp = document.getElementById('zh-tag-input');
      var t = inp ? inp.value.trim() : '';
      if (!t) return;
      if (t.length > 16) t = t.slice(0, 16);
      if (tagState.user.tags.indexOf(t) === -1) tagState.user.tags.push(t);
      inp.value = '';
      renderChips();
    }

    mask.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var chip = t.closest('.zh-chip');
      if (chip) {
        var tag = chip.getAttribute('data-tag');
        var i = tagState.user.tags.indexOf(tag);
        if (i === -1) tagState.user.tags.push(tag); else tagState.user.tags.splice(i, 1);
        renderChips();
        return;
      }
      if (t.id === 'zh-tag-addbtn') { addCustomTag(); return; }
      if (t.id === 'zh-tag-cancel') { mask.remove(); return; }
      if (t === mask) { mask.remove(); return; }
      if (t.id === 'zh-tag-unblock') {
        removeUserEverywhere(tagState.user);
        saveConfig(); applyAll();
        mask.remove();
        if (typeof tagState.onDone === 'function') tagState.onDone();
        if (document.getElementById('zh-panel-mask') && currentTab === 'blacklist') renderPanelTab('blacklist');
        showToast('已解除屏蔽：' + (tagState.user.name || '该用户'));
        return;
      }
      if (t.id === 'zh-tag-ok') {
        var u = tagState.user;
        if (u.name === '匿名用户' && !u.urlToken && !u.id) { showToast('匿名用户无法单独屏蔽'); return; }
        var ref = findUserRef(u);
        var tags = u.tags.slice();
        if (ref) {
          ref.arr[ref.i].tags = tags;
          if (u.urlToken && !ref.arr[ref.i].urlToken) ref.arr[ref.i].urlToken = u.urlToken;
          if (u.id && !ref.arr[ref.i].id) ref.arr[ref.i].id = u.id;
          if (!ref.arr[ref.i].name) ref.arr[ref.i].name = u.name;
        } else {
          var id = u.id || (u.urlToken ? '' : 'local_' + Date.now().toString(36));
          cfg.blacklist.localBlockedUsers.push({ id: id, name: u.name || u.urlToken || '未命名', urlToken: u.urlToken || '', tags: tags });
        }
        saveConfig(); applyAll();
        mask.remove();
        if (typeof tagState.onDone === 'function') tagState.onDone();
        if (document.getElementById('zh-panel-mask') && currentTab === 'blacklist') renderPanelTab('blacklist');
        showToast((tagState.isNew ? '已屏蔽：' : '已保存标签：') + (u.name || '该用户'));
      }
    });

    mask.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.id === 'zh-tag-input') { e.preventDefault(); addCustomTag(); }
    });
    setTimeout(function () { var inp = document.getElementById('zh-tag-input'); if (inp) inp.focus(); }, 30);
  }

  function findUserRef(user) {
    var keys = ['blockedUsers', 'localBlockedUsers'];
    for (var k = 0; k < keys.length; k++) {
      var arr = cfg.blacklist[keys[k]] || [];
      for (var i = 0; i < arr.length; i++) {
        var u = arr[i];
        if (!u) continue;
        if (user.id && u.id && u.id === user.id) return { arr: arr, i: i, list: keys[k] };
        if (user.urlToken && u.urlToken && String(u.urlToken).toLowerCase() === String(user.urlToken).toLowerCase()) return { arr: arr, i: i, list: keys[k] };
        if (user.name && u.name === user.name && !u.urlToken && !u.id) return { arr: arr, i: i, list: keys[k] };
      }
    }
    return null;
  }

  function removeUserEverywhere(user) {
    ['blockedUsers', 'localBlockedUsers'].forEach(function (k) {
      var arr = cfg.blacklist[k] || [];
      cfg.blacklist[k] = arr.filter(function (u) {
        if (!u) return false;
        if (user.id && u.id && u.id === user.id) return false;
        if (user.urlToken && u.urlToken && String(u.urlToken).toLowerCase() === String(user.urlToken).toLowerCase()) return false;
        if (!user.urlToken && !user.id && user.name && u.name === user.name) return false;
        return true;
      });
    });
  }

  /* =====================================================================
   * 15. 应用 / 初始化
   * ===================================================================== */
  function applyAll() {
    updateCSS();
    applyTheme();
    applyPageClass();
    document.documentElement.classList.toggle('zh-beautify', !!cfg.beautifyFeed);
    document.documentElement.classList.toggle('zh-hover', !!cfg.hoverHighlight);
    document.documentElement.classList.toggle('zh-ios-actions', !!cfg.iosActions);
    document.documentElement.classList.toggle('zh-more-actions', !!cfg.hideExtraActions);
    document.documentElement.classList.toggle('zh-flat-actions', !!cfg.flatActions);
    document.documentElement.classList.toggle('zh-hide-msg', !!(cfg.hideMsgIcon || cfg.hideChatIcon));
    var html = document.documentElement;
    var ah = cfg.actionHide || {};
    html.classList.toggle('zh-hide-reply', !!cfg.hideReplyBox);
    html.classList.toggle('zh-hide-comment-frame', !!cfg.hideCommentFrame);
    html.classList.toggle('zh-merge-comments', !!cfg.mergeComments);
    var ahDefs = [
      ['vote', 'up'], ['downvote', 'down'], ['comment', 'comment'], ['collect', 'collect'],
      ['like', 'like'], ['thank', 'thank'], ['share', 'share'], ['more', 'more'],
      ['collapse', 'collapse'], ['other', 'other']
    ];
    ahDefs.forEach(function (d) { html.classList.toggle('zh-act-hide-' + d[1], !!ah[d[0]]); });
    html.classList.toggle('zh-act-hide-more-menu', !!ah.moreMenu);
    if (!cfg.clickBlankCollapse) {
      $$('.zh-collapsed').forEach(function (el) { el.classList.remove('zh-collapsed'); });
    }
    if (!cfg.inlineComments && docked) { closeDockedWithModal(); }
    if (docked) { markReplyBoxes(docked.wrapper); updateDockLayout(); }
    if (!document.body) return;
    processAll();
  }

  function registerMenu() {
    try {
      GM_registerMenuCommand('⚙ 知乎清爽阅读 · 设置', function () { openPanel(); });
    } catch (e) { }
  }

  function boot() {
    injectUIStyle();
    ensureStyleEl();
    ensureStyleEl().textContent = buildCSS();
    applyTheme();
    applyPageClass();
    document.documentElement.classList.add('zh-typo', 'zh-media');
  }

  // 尽早注入样式，避免闪白/闪侧栏
  boot();

  function init() {
    ensureGear();
    bindGlobalEvents();
    startObserver();
    registerMenu();
    lastHref = location.href;
    applyAll();
    // 页面异步渲染兜底：再补几轮
    [300, 900, 2000, 3500].forEach(function (ms) { setTimeout(function () { if (document.body) processAll(); }, ms); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // 调试 / 自动化入口（控制台可用）
  window.__zhReader = {
    get config() { return cfg; },
    apply: applyAll,
    openPanel: openPanel,
    process: processAll,
    bg: { sample: sampleImagePalette, handleFile: handleBgFile, clear: clearBgImage, resample: resampleBgImage, get data() { return bgImgData; } },
    version: '2.3.0'
  };
})();
