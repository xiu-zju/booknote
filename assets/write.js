/* 随手记：在网页上写，直接保存进 GitHub 仓库 */
(function () {
  var REPO = 'xiu-zju/booknote';
  var BRANCH = 'main';
  var TOKEN_KEY = 'booknote-token';
  var DRAFT_KEY = 'booknote-draft';
  var BOOKS_KEY = 'booknote-books';
  var NEW = '+new';
  var DRAFT_FIELDS = ['book', 'excerpt', 'source', 'thought', 'newTitle', 'newAuthor', 'newDesc', 'newSlug'];

  function $(id) { return document.getElementById(id); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function fail(message, code) { var e = new Error(message); e.code = code; return e; }

  /* ---------- 文本处理 ---------- */

  // "2026-12-9" → "2026-12-09"，不是日期就返回空
  function normDate(s) {
    var m = String(s).match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    return m ? m[1] + '-' + pad(m[2]) + '-' + pad(m[3]) : '';
  }

  function linesOf(s) {
    return s.replace(/\r\n?/g, '\n').split('\n')
      .map(function (l) { return l.trim(); }).filter(Boolean);
  }

  // 把输入框的内容变成 md。空行会去掉，保证一次写的摘抄在同一个框里
  function makeBlock(excerpt, source, thought) {
    var ex = linesOf(excerpt);
    var src = source.trim().replace(/^[—-]+\s*/, '');
    if (!src && ex.length > 1 && /^(——|--)/.test(ex[ex.length - 1])) {
      src = ex.pop().replace(/^[—-]+\s*/, '');
    }
    // 摘抄里碰巧以特殊符号开头的行，前面加 \ ，不会被当成感想、日期或出处
    ex = ex.map(function (l) { return /^([>＞》\\]|#{2,3}\s|——|--)/.test(l) ? '\\' + l : l; });
    if (src && ex.length) ex.push('—— ' + src);
    var th = linesOf(thought).map(function (l) { return '> ' + l; });
    return [ex.join('\n'), th.join('\n')].filter(Boolean).join('\n\n');
  }

  // 把一段内容放进对应日期下面；日期不存在就按时间顺序新建
  function addEntry(md, date, block) {
    if (!block) return md;
    var lines = md.replace(/\r\n?/g, '\n').split('\n');
    var heads = [];
    lines.forEach(function (l, i) {
      var h = l.trim().match(/^#{2,3}\s+(.*)$/);
      if (h) heads.push({ line: i, date: normDate(h[1]) });
    });

    function insert(at, text) {
      var before = lines.slice(0, at).join('\n').trimEnd();
      var after = lines.slice(at).join('\n').trim();
      return before + '\n\n' + text + '\n' + (after ? '\n' + after + '\n' : '');
    }

    for (var i = heads.length - 1; i >= 0; i--) {
      if (heads[i].date !== date) continue;
      var end = i + 1 < heads.length ? heads[i + 1].line : lines.length;
      var body = '\n\n' + lines.slice(heads[i].line + 1, end).join('\n').trim() + '\n\n';
      // 上次其实已经存上、只是没收到回复时，重试不会重复记录
      if (body.indexOf('\n\n' + block + '\n\n') >= 0) return md;
      return insert(end, block);
    }

    var dated = heads.filter(function (h) { return h.date; });
    var newestFirst = dated.length > 1 && dated[0].date > dated[dated.length - 1].date;
    var next = dated.find(function (h) { return newestFirst ? h.date < date : h.date > date; });
    return insert(next ? next.line : lines.length, '## ' + date + '\n\n' + block);
  }

  function listSlugs(config) {
    var m = config.match(/\bbooks\s*:\s*\[([\s\S]*?)\]/);
    if (!m) throw fail('没能从 config.js 里读出书目');
    var body = m[1].replace(/\/\/.*$/gm, '');
    return (body.match(/(['"])(.+?)\1/g) || []).map(function (s) { return s.slice(1, -1); });
  }

  function addSlug(config, slug) {
    if (listSlugs(config).indexOf(slug) >= 0) return config;
    // 新书加在最后，首页上就排在最下面
    return config.replace(/(\bbooks\s*:\s*\[)([\s\S]*?)\]/, function (m, head, body) {
      body = body.trimEnd();
      if (/['"]$/.test(body)) body += ',';
      return head + body + "\n    '" + slug + "',\n  ]";
    });
  }

  function newBookText(b, date) {
    function one(s) { return s.replace(/\s+/g, ' ').trim(); }
    return '---\ntitle: ' + one(b.title) + '\nauthor: ' + one(b.author) +
      '\ndesc: ' + one(b.desc) + '\ndate: ' + date.slice(0, 7).replace('-', '.') + '\n---\n';
  }

  /* ---------- GitHub 接口 ---------- */
  function api(method, path, body, raw) {
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, 30000);
    return fetch('https://api.github.com/repos/' + REPO + path, {
      method: method,
      cache: 'no-store',
      signal: ctl.signal,
      headers: {
        Authorization: 'Bearer ' + localStorage.getItem(TOKEN_KEY),
        Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      if (r.ok) return raw ? r.text() : r.json();
      if (r.status === 401) throw fail('token 无效或已过期，请重新连接', 401);
      if (r.status === 403 || r.status === 429) {
        throw fail('GitHub 拒绝了请求：请检查 token 的 Contents 权限是不是 Read and write，或稍后再试', r.status);
      }
      if (r.status === 404) throw fail('找不到仓库或文件，请检查 token 是否勾选了 ' + REPO, 404);
      throw fail('GitHub 返回错误 ' + r.status, r.status);
    }, function () {
      throw fail('网络连不上', 'network');
    }).finally(function () { clearTimeout(timer); });
  }

  function readFile(path, ref) {
    return api('GET', '/contents/' + path.split('/').map(encodeURIComponent).join('/') +
      '?ref=' + encodeURIComponent(ref), null, true);
  }

  // 取最新版本 → 修改 → 一次提交。期间别的设备也存了东西，就重新取最新版本再来
  async function commit(message, build) {
    for (var attempt = 0; attempt < 5; attempt++) {
      var head = (await api('GET', '/git/ref/heads/' + BRANCH)).object.sha;
      var files = await build(function (path) { return readFile(path, head); });
      if (!files.length) return;
      var base = await api('GET', '/git/commits/' + head);
      var tree = await api('POST', '/git/trees', {
        base_tree: base.tree.sha,
        tree: files.map(function (f) {
          return { path: f.path, mode: '100644', type: 'blob', content: f.content };
        })
      });
      var made = await api('POST', '/git/commits', { message: message, tree: tree.sha, parents: [head] });
      try {
        await api('PATCH', '/git/refs/heads/' + BRANCH, { sha: made.sha, force: false });
        return;
      } catch (e) {
        if (e.code !== 409 && e.code !== 422) throw e;
        await new Promise(function (ok) { setTimeout(ok, 400 * (attempt + 1)); });
      }
    }
    throw fail('别的设备正在保存，请稍后再点一次保存');
  }

  function save(note) {
    var path = 'books/' + note.slug + '.md';
    return commit((note.isNew ? '新书：' : '摘抄：') + note.title, async function (read) {
      var files = [];
      var old;
      if (note.isNew) {
        old = await read(path).catch(function (e) { if (e.code === 404) return null; throw e; });
        if (old !== null && BookNote.parse(old).meta.title !== note.title) {
          throw fail('文件名 ' + note.slug + ' 已经被另一本书用了，请换一个');
        }
        var config = await read('config.js');
        var config2 = addSlug(config, note.slug);
        if (config2 !== config) files.push({ path: 'config.js', content: config2 });
      } else {
        old = await read(path);
      }
      var text = addEntry(old === null ? newBookText(note, note.date) : old, note.date, note.block);
      if (text !== old) files.push({ path: path, content: text });
      return files;
    });
  }

  /* ---------- 界面 ---------- */
  var books = [];

  function say(el, text, isError) {
    el.textContent = text;
    el.classList.toggle('error', !!isError);
  }

  function grow(t) {
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + 'px';
  }

  function saveDraft() {
    var d = {};
    DRAFT_FIELDS.forEach(function (k) { d[k] = $(k).value; });
    localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  }

  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }

  function renderBooks(selected) {
    var sel = $('book');
    sel.textContent = '';
    books.forEach(function (b) { sel.add(new Option(b.title, b.slug)); });
    sel.add(new Option('＋ 添加新书', NEW));
    var known = selected === NEW || books.some(function (b) { return b.slug === selected; });
    sel.value = known ? selected : (books.length ? books[books.length - 1].slug : NEW);
    $('newBook').hidden = sel.value !== NEW;
  }

  async function loadBooks() {
    var slugs = listSlugs(await readFile('config.js', BRANCH));
    var list = await Promise.all(slugs.map(function (s) {
      return readFile('books/' + s + '.md', BRANCH).then(function (t) {
        return { slug: s, title: BookNote.parse(t).meta.title || s };
      }, function (e) { if (e.code === 404) return null; throw e; });
    }));
    // 第一次打开时书目还是空的，下拉框停在「添加新书」，这时不沿用它
    var selected = books.length ? $('book').value : readJSON(DRAFT_KEY, {}).book;
    books = list.filter(Boolean);
    localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
    renderBooks(selected);
  }

  function showSetup(message) {
    $('loading').hidden = true;
    $('note').hidden = true;
    $('setup').hidden = false;
    say($('setupStatus'), message || '', !!message);
  }

  function showNote() {
    $('loading').hidden = true;
    $('setup').hidden = true;
    $('note').hidden = false;
    grow($('excerpt'));
    grow($('thought'));
  }

  function handleError(e, el) {
    if (e.code === 401) {
      localStorage.removeItem(TOKEN_KEY);
      showSetup(e.message + '。没保存的内容还在。');
    } else say(el, e.message + '。写的内容还在，可以再试一次。', true);
  }

  async function onSave(ev) {
    ev.preventDefault();
    if ($('fields').disabled) return;
    var status = $('status');
    var isNew = $('book').value === NEW;
    var note = {
      isNew: isNew,
      date: $('date').value,
      block: makeBlock($('excerpt').value, $('source').value, $('thought').value)
    };
    if (!note.date) return say(status, '请选日期', true);

    if (isNew) {
      note.title = $('newTitle').value.replace(/\s+/g, ' ').trim();
      note.author = $('newAuthor').value;
      note.desc = $('newDesc').value;
      if (!note.title) return say(status, '请填书名', true);
      // 没填文件名就自动起一个，并记进草稿，重试时不会变成两本书
      if (!$('newSlug').value.trim()) $('newSlug').value = 'book-' + Date.now().toString(36);
      note.slug = $('newSlug').value.trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]*$/.test(note.slug)) {
        return say(status, '文件名只能用英文字母、数字和短横线', true);
      }
      if (books.some(function (b) { return b.slug === note.slug && b.title !== note.title; })) {
        return say(status, '这个文件名已经被另一本书用了，请换一个', true);
      }
      saveDraft();
    } else {
      note.slug = $('book').value;
      note.title = $('book').selectedOptions[0].text;
      if (!note.block) return say(status, '还没有写内容', true);
    }

    $('fields').disabled = true;
    say(status, '正在保存…');
    try {
      await save(note);
      if (isNew && !books.some(function (b) { return b.slug === note.slug; })) {
        books.push({ slug: note.slug, title: note.title });
        localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
      }
      DRAFT_FIELDS.slice(1).forEach(function (k) { $(k).value = ''; });
      renderBooks(note.slug);
      saveDraft();
      grow($('excerpt'));
      grow($('thought'));
      say(status, '已保存，网站一两分钟后更新。');
      var a = document.createElement('a');
      a.href = 'book.html?b=' + encodeURIComponent(note.slug);
      a.textContent = '去看看';
      status.appendChild(a);
    } catch (e) {
      handleError(e, status);
    } finally {
      $('fields').disabled = false;
    }
  }

  async function onConnect(ev) {
    ev.preventDefault();
    var token = $('token').value.trim();
    if (!token) return say($('setupStatus'), '请粘贴 token', true);
    localStorage.setItem(TOKEN_KEY, token);
    say($('setupStatus'), '正在连接…');
    try {
      await loadBooks();
      $('token').value = '';
      showNote();
    } catch (e) {
      localStorage.removeItem(TOKEN_KEY);
      say($('setupStatus'), e.message, true);
    }
  }

  function start() {
    BookNote.common();
    $('repoName').textContent = REPO;
    $('date').value = today();

    var draft = readJSON(DRAFT_KEY, {});
    books = readJSON(BOOKS_KEY, []);
    DRAFT_FIELDS.slice(1).forEach(function (k) { $(k).value = draft[k] || ''; });
    renderBooks(draft.book);

    $('setup').addEventListener('submit', onConnect);
    $('note').addEventListener('submit', onSave);
    $('note').addEventListener('input', function (e) {
      if (e.target.tagName === 'TEXTAREA') grow(e.target);
      if (e.target.id === 'book') $('newBook').hidden = e.target.value !== NEW;
      saveDraft();
    });
    $('note').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('note').requestSubmit(); }
      // 单行输入框里按回车不直接保存，避免误触
      else if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault();
    });
    $('forget').addEventListener('click', function () {
      localStorage.removeItem(TOKEN_KEY);
      showSetup();
    });
    // 手机上隔夜再打开同一个页面时，把日期更新到今天
    var openedOn = today();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden || today() === openedOn) return;
      if ($('date').value === openedOn) $('date').value = today();
      openedOn = today();
    });

    if (!localStorage.getItem(TOKEN_KEY)) return showSetup();
    showNote();
    loadBooks().catch(function (e) { handleError(e, $('status')); });
  }

  window.BookWrite = { makeBlock: makeBlock, addEntry: addEntry, addSlug: addSlug, listSlugs: listSlugs };
  start();
})();
