/* 书页间 —— 无需构建的读书摘抄站 */
(function () {
  var SITE = window.SITE || {};

  /* ---------- 工具 ---------- */
  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // 行内格式：**加粗**、*强调*
  function inline(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');
  }

  function fetchText(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.text();
    });
  }

  /* ---------- Markdown 解析 ----------
   * ---
   * title: 书名
   * author: 作者
   * desc: 一句话
   * date: 2026.11
   * ---
   * （这里写的是总体印象，可选）
   * ## 2026-11-03          ← 一条记录的日期
   * > 摘抄的句子            ← 引用 = 摘抄
   * > —— 第 23 页           ← 以 —— 开头的引用行 = 出处
   * 普通段落 = 感想
   */
  function parse(text) {
    text = text.replace(/\r\n?/g, '\n');
    var meta = {};
    var m = text.match(/^---\n([\s\S]*?)\n---\n?/);
    if (m) {
      m[1].split('\n').forEach(function (line) {
        var i = line.indexOf(':');
        if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
      });
      text = text.slice(m[0].length);
    }

    var intro = [];
    var entries = [];
    var cur = intro;           // 当前写入的块列表
    var block = null;          // 正在累积的块

    function flush() { if (block) { cur.push(block); block = null; } }

    text.split('\n').forEach(function (raw) {
      var line = raw.trim();
      var h = line.match(/^#{2,3}\s+(.*)$/);
      if (h) {
        flush();
        var e = { date: h[1], blocks: [] };
        entries.push(e);
        cur = e.blocks;
        return;
      }
      if (line.charAt(0) === '>') {
        var q = line.replace(/^>\s?/, '');
        if (!block || block.type !== 'excerpt') {
          flush();
          block = { type: 'excerpt', paras: [''], src: '' };
        }
        if (/^(——|--)/.test(q)) block.src = q.replace(/^(——|--)\s*/, '');
        else if (q === '') block.paras.push('');
        else block.paras[block.paras.length - 1] += q;
        return;
      }
      if (line === '') {
        if (block && block.type === 'thought') block.paras.push('');
        else flush();
        return;
      }
      if (!block || block.type !== 'thought') {
        flush();
        block = { type: 'thought', paras: [''] };
      }
      block.paras[block.paras.length - 1] += line;
    });
    flush();

    return { meta: meta, intro: intro, entries: entries };
  }

  function renderBlocks(blocks) {
    // 相邻的感想合并成一个框
    var merged = [];
    blocks.forEach(function (b) {
      var last = merged[merged.length - 1];
      if (last && last.type === 'thought' && b.type === 'thought') {
        last.paras = last.paras.concat(b.paras);
      } else merged.push({ type: b.type, paras: b.paras.slice(), src: b.src });
    });
    return merged.map(function (b) {
      var ps = b.paras.filter(Boolean).map(function (p) {
        return '<p>' + inline(p) + '</p>';
      }).join('');
      if (!ps && !b.src) return '';
      var src = b.src ? '<span class="src">—— ' + inline(b.src) + '</span>' : '';
      return '<div class="' + b.type + '">' + ps + src + '</div>';
    }).join('');
  }

  /* ---------- 主题 ---------- */
  function initTheme() {
    var btn = $('themeToggle');
    var root = document.documentElement;
    function label() {
      var dark = root.getAttribute('data-theme') === 'dark';
      $('themeLabel').textContent = dark ? 'Light' : 'Dark';
      btn.title = dark ? '切换到浅色' : '切换到深色';
    }
    label();
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      label();
    });
  }

  function common() {
    initTheme();
    if ($('brand')) $('brand').textContent = SITE.title || '书页间';
    if ($('footer')) $('footer').textContent = SITE.footer || '';
  }

  function loadError(el) {
    var local = location.protocol === 'file:';
    el.innerHTML = '<p class="hint">' + (local
      ? '直接双击打开读不到书页，请用本地服务器预览（见 README）。'
      : '这本书好像不见了。') + '</p>';
  }

  /* ---------- 首页 ---------- */
  function home() {
    common();
    document.title = SITE.title || '书页间';

    // 名言
    var quotes = SITE.quotes || [];
    var box = $('quote');
    var idx = Math.floor(Math.random() * quotes.length);
    var timer;
    function show(i) {
      var q = quotes[i];
      $('quoteText').textContent = q.text;
      $('quoteFrom').textContent = q.from || '';
      $('quoteFrom').style.display = q.from ? '' : 'none';
    }
    function next() {
      if (quotes.length < 2) return;
      box.classList.add('fading');
      setTimeout(function () {
        idx = (idx + 1) % quotes.length;
        show(idx);
        box.classList.remove('fading');
      }, 900);
    }
    function schedule() { clearInterval(timer); timer = setInterval(next, 12000); }
    if (quotes.length) {
      show(idx);
      schedule();
      $('quoteNext').addEventListener('click', function () { next(); schedule(); });
      if (quotes.length < 2) $('quoteNext').style.display = 'none';
    } else {
      $('quote').parentNode.style.display = 'none';
    }

    // 书目
    var list = $('bookList');
    var slugs = SITE.books || [];
    if (!slugs.length) { list.innerHTML = '<p class="hint">书架还空着。</p>'; return; }
    Promise.all(slugs.map(function (s) {
      return fetchText('books/' + s + '.md').then(function (t) {
        return { slug: s, meta: parse(t).meta };
      }, function () { return null; });
    })).then(function (books) {
      books = books.filter(Boolean);
      if (!books.length) return loadError(list);
      $('bookCount').textContent = books.length + (books.length > 1 ? ' books' : ' book');
      list.innerHTML = books.map(function (b, i) {
        var m = b.meta;
        return '<a class="book" href="book.html?b=' + encodeURIComponent(b.slug) + '">' +
          '<span class="no">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<div><h3>' + esc(m.title || b.slug) +
            (m.author ? '<small>' + esc(m.author) + '</small>' : '') + '</h3>' +
            (m.desc ? '<p>' + inline(m.desc) + '</p>' : '') + '</div>' +
          '<span class="side"><time>' + esc(m.date || '') + '</time><span class="arrow">→</span></span>' +
        '</a>';
      }).join('');
    });
  }

  /* ---------- 读书页 ---------- */
  function book() {
    common();
    var el = $('reading');
    var slug = new URLSearchParams(location.search).get('b');
    if (!slug) { location.href = './'; return; }

    fetchText('books/' + slug + '.md').then(function (t) {
      var d = parse(t);
      var m = d.meta;
      document.title = (m.title || slug) + ' · ' + (SITE.title || '书页间');

      var all = d.intro.concat.apply(d.intro, d.entries.map(function (e) { return e.blocks; }));
      var nEx = all.filter(function (b) { return b.type === 'excerpt'; }).length;
      var nTh = all.filter(function (b) { return b.type === 'thought'; }).length;

      var html = '<header class="book-head">' +
        '<p class="eyebrow">READING NOTES' + (m.date ? ' · ' + esc(m.date) : '') + '</p>' +
        '<h1>' + esc(m.title || slug) + '</h1>' +
        (m.author ? '<p class="author">' + esc(m.author) + '</p>' : '') +
        (m.desc ? '<p class="desc">' + inline(m.desc) + '</p>' : '') +
        '<div class="meta-row">' +
          '<span class="m-excerpt">摘录 ' + nEx + '</span>' +
          '<span class="m-thought">想法 ' + nTh + '</span>' +
          '<span class="m-days">记录 ' + d.entries.length + ' 次</span>' +
        '</div>' +
        '</header>';

      if (d.intro.length) html += '<div class="intro">' + renderBlocks(d.intro) + '</div>';

      html += '<div class="timeline">' + d.entries.map(function (e) {
        return '<section class="entry">' +
          '<h2 class="entry-date">' + esc(e.date) + '</h2>' +
          renderBlocks(e.blocks) +
        '</section>';
      }).join('') + '</div>';

      el.innerHTML = html;
    }).catch(function () { loadError(el); });
  }

  window.BookNote = { home: home, book: book, parse: parse };
})();
