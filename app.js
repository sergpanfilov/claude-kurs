/* Claude: курсы — тема, кнопки «Скопировать», отметки «пройден» (только в этом браузере). */
(function () {
  var KEY = 'ck-done';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }

  var tb = document.getElementById('themeBtn');
  if (tb) tb.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    if (!cur) cur = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('ck-theme', next); } catch (e) {}
  });

  // кнопки «Скопировать»
  Array.prototype.forEach.call(document.querySelectorAll('pre.copy'), function (pre) {
    var text = pre.textContent;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'cbtn'; b.textContent = 'Скопировать';
    b.addEventListener('click', function () {
      function ok() { b.textContent = '✓ Скопировано'; b.classList.add('ok'); setTimeout(function () { b.textContent = 'Скопировать'; b.classList.remove('ok'); }, 1800); }
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(ok, fallback); } else { fallback(); }
      function fallback() {
        var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); ok(); } catch (e) {} document.body.removeChild(ta);
      }
    });
    pre.insertBefore(b, pre.firstChild);
  });

  var done = load();
  // отметка действует, только если поставлена после последней значимой правки урока (rev в course.json)
  function isDone(id, rev) { return !!done[id] && (!rev || done[id] >= Date.parse(rev)); }
  function staled(id, rev) { return !!done[id] && !!rev && done[id] < Date.parse(rev); }

  // урок
  var lesson = document.querySelector('main.lesson[data-id]');
  if (lesson) {
    var id = lesson.getAttribute('data-id'), btn = document.getElementById('doneBtn'), note = document.getElementById('doneNote');
    var paint = function () {
      var list = (window.CK_COURSES || {})[lesson.getAttribute('data-course')] || [];
      var rev = lesson.getAttribute('data-rev');
      var n = list.filter(function (l) { return isDone(l.id, l.rev); }).length;
      if (isDone(id, rev)) { btn.textContent = '✓ Пройден (нажмите, чтобы снять)'; btn.classList.add('is-done'); }
      else { btn.textContent = 'Отметить урок пройденным'; btn.classList.remove('is-done'); }
      note.textContent = (staled(id, rev) ? 'Урок заметно изменён после вашей отметки — пройдите его ещё раз. ' : '') +
        (list.length ? 'Пройдено ' + n + ' из ' + list.length : '');
    };
    btn.addEventListener('click', function () { if (isDone(id, lesson.getAttribute('data-rev'))) delete done[id]; else done[id] = Date.now(); save(done); paint(); });
    try { localStorage.setItem('ck-last', id); } catch (e) {}
    paint();
  }

  // главная
  if (document.body.getAttribute('data-page') === 'index') {
    Array.prototype.forEach.call(document.querySelectorAll('ol.lessons li'), function (li) {
      var lid = li.getAttribute('data-id'), lrev = li.getAttribute('data-rev');
      if (isDone(lid, lrev)) li.classList.add('done');
      else if (staled(lid, lrev)) li.classList.add('stale');
    });
    Array.prototype.forEach.call(document.querySelectorAll('section.course'), function (sec) {
      var el = sec.querySelector('.cdone');
      var n = sec.querySelectorAll('li.done').length;
      el.textContent = 'пройдено ' + n + ' из ' + el.getAttribute('data-total');
    });
    var r = document.getElementById('resume'), last = null;
    try { last = localStorage.getItem('ck-last'); } catch (e) {}
    if (r && last) {
      var all = [], C = window.CK_COURSES || {};
      Object.keys(C).forEach(function (k) { all = all.concat(C[k]); });
      var cur = all.filter(function (l) { return l.id === last; })[0];
      if (cur) {
        var a = document.createElement('a'); a.href = cur.id + '.html'; a.textContent = cur.title;
        r.appendChild(document.createTextNode('Вы остановились на уроке: ')); r.appendChild(a);
      }
    }
  }
})();
