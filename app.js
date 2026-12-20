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

    // оценка и отзыв: уходят в службу пульта (только из домашней сети), там — в PULT-INBOX.md курса
    var fb = document.getElementById('fb');
    if (fb) {
      var rating = null, stars = fb.querySelectorAll('.fb-stars button'), fbNote = document.getElementById('fbNote');
      var mine = {}; try { mine = JSON.parse(localStorage.getItem('ck-fb') || '{}'); } catch (e) {}
      var pick = function (r) { rating = r; Array.prototype.forEach.call(stars, function (s) { s.classList.toggle('on', +s.getAttribute('data-r') === r); }); };
      Array.prototype.forEach.call(stars, function (s) { s.addEventListener('click', function () { var r = +s.getAttribute('data-r'); pick(rating === r ? null : r); }); });
      if (mine[id]) fbNote.textContent = 'Вы уже отправляли отзыв ' + mine[id].d + (mine[id].r ? ' (оценка ' + mine[id].r + ')' : '') + '. Можно отправить ещё.';
      document.getElementById('fbSend').addEventListener('click', function () {
        var text = document.getElementById('fbText').value.trim();
        if (!rating && !text) { fbNote.textContent = 'Поставьте оценку или напишите пару слов.'; return; }
        fbNote.textContent = 'Отправляю…';
        fetch('https://home.belhome.cc/api/feedback', {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Kurs': '1'},
          body: JSON.stringify({lesson: id, rating: rating, text: text})})
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (!j.ok) { fbNote.textContent = 'Не отправлено: ' + j.error; return; }
            var d = new Date(); mine[id] = {r: rating, d: ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2)};
            try { localStorage.setItem('ck-fb', JSON.stringify(mine)); } catch (e) {}
            document.getElementById('fbText').value = ''; pick(null);
            fbNote.textContent = '✓ Отправлено. Спасибо!';
          }, function () { fbNote.textContent = 'Не отправлено: отзывы принимаются только из домашней сети автора курса.'; });
      });
    }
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
