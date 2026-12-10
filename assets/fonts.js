/* 字体加载：优先用镜像，只有镜像打不开或字体文件出错时，自动换成 Google Fonts */
(function () {
  var QUERY = '/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300' +
              '&family=Noto+Serif+SC:wght@200;300;400;600&display=swap';
  var MIRROR = 'https://fonts.googleapis.cn';
  var ORIGIN = 'https://fonts.googleapis.com';
  var fellBack = false;

  function add(host, onerror) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = host + QUERY;
    link.onerror = onerror || null;
    document.head.appendChild(link);
  }

  function fallback() {
    if (fellBack) return;
    fellBack = true;
    add(ORIGIN);
  }

  add(MIRROR, fallback);
  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener('loadingerror', fallback);
  }
})();
