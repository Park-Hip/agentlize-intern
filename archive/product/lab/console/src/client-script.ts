export const CONSOLE_CLIENT_JS = `(function () {
  var root = document.documentElement;
  var storedTheme = null;
  try { storedTheme = localStorage.getItem('lab-console-theme'); } catch (e) {}
  if (storedTheme === 'dark' || storedTheme === 'light') {
    root.setAttribute('data-theme', storedTheme);
  }

  function currentTheme() {
    var attr = root.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function syncThemeButton(btn) {
    if (!btn) return;
    var dark = currentTheme() === 'dark';
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    btn.textContent = dark ? 'Chế độ Sáng' : 'Chế độ Tối';
  }

  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    syncThemeButton(themeBtn);
    themeBtn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('lab-console-theme', next); } catch (e) {}
      syncThemeButton(themeBtn);
    });
  }

  document.querySelectorAll('[data-tool-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-tool-filter');
      document.querySelectorAll('[data-tool-filter]').forEach(function (other) {
        var active = other === btn;
        other.classList.toggle('active', active);
        other.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      document.querySelectorAll('[data-tool-card]').forEach(function (card) {
        var cardKind = card.getAttribute('data-tool-card');
        card.style.display = kind === 'all' || cardKind === kind ? '' : 'none';
      });
    });
  });

  document.querySelectorAll('[data-source-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tab = btn.getAttribute('data-source-tab');
      document.querySelectorAll('[data-source-tab]').forEach(function (other) {
        var active = other === btn;
        other.classList.toggle('active', active);
        other.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      document.querySelectorAll('[data-source-panel]').forEach(function (panel) {
        var name = panel.getAttribute('data-source-panel');
        panel.style.display = tab === 'all' || name === tab ? '' : 'none';
      });
    });
  });

  document.querySelectorAll('[data-scen-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tab = btn.getAttribute('data-scen-tab');
      document.querySelectorAll('[data-scen-tab]').forEach(function (other) {
        var active = other === btn;
        other.classList.toggle('active', active);
        other.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      document.querySelectorAll('[data-scen-pane]').forEach(function (pane) {
        pane.style.display = pane.getAttribute('data-scen-pane') === tab ? '' : 'none';
      });
    });
  });

  document.querySelectorAll('[data-trace-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.getAttribute('data-trace-mode');
      document.querySelectorAll('[data-trace-mode]').forEach(function (other) {
        var active = other === btn;
        other.classList.toggle('active', active);
        other.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      var box = document.getElementById('trace-groups');
      if (box) box.setAttribute('data-view-mode', mode);
    });
  });

  var traceBox = document.getElementById('trace-groups');
  var traceStamp = document.getElementById('trace-updated');
  var traceRefreshBtn = document.getElementById('trace-refresh-btn');
  if (traceBox && traceRefreshBtn && window.fetch) {
    traceRefreshBtn.addEventListener('click', function () {
      traceRefreshBtn.disabled = true;
      fetch(location.pathname.replace(/\\/$/, '') + '/rows' + location.search)
        .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
        .then(function (html) {
          traceBox.innerHTML = html;
          if (traceStamp) traceStamp.textContent = 'Cập nhật lúc ' + new Date().toLocaleTimeString('vi-VN');
        })
        .catch(function () {})
        .finally(function () { traceRefreshBtn.disabled = false; });
    });
  }
})();
`;
