// SpoonfulOfCalmStudio Kit signup: posts to the Kit form with fetch (Kit allows CORS) and shows the message on the page.
// If Kit asks for its security check ("quarantined"), Kit's own check page is shown inline in the form.
(function () {
  function done(f) {
    f.classList.remove('guard', 'err'); f.classList.add('done');
    var g = f.querySelector('.su-guard'); if (g) g.remove();
    if (typeof window.gtag === 'function' && navigator.webdriver !== true) {
      window.gtag('event', 'sign_up', { method: 'kit_form', form_id: f.getAttribute('data-sv-form') || '', page_path: location.pathname });
    }
  }
  var pending = null;
  window.addEventListener('message', function (e) {
    if (e.origin !== 'https://app.kit.com' || !pending || !e.data) return;
    var fr = pending.querySelector('.su-guard iframe');
    if (e.data.name === 'ckjs:guard:size' && fr && e.data.height) fr.style.height = Math.min(e.data.height, 620) + 'px';
    if (e.data.name === 'ckjs:guard:confirmed') { var f = pending; pending = null; done(f); }
  });
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f.matches || !f.matches('form[data-kit]')) return;
    ev.preventDefault();
    var b = f.querySelector('button');
    b.disabled = true; f.classList.remove('err');
    fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok && j.status === 'quarantined' && /^https:\/\/app\.kit\.com\//.test(j.url || '')) {
            var g = document.createElement('div'); g.className = 'su-guard';
            g.innerHTML = '<p>One more step: please complete the quick security check below.</p>';
            var fr = document.createElement('iframe'); fr.src = j.url; fr.title = 'Security check'; fr.loading = 'eager';
            g.appendChild(fr); f.appendChild(g); f.classList.add('guard'); pending = f;
          } else if (r.ok && (!j.status || j.status === 'success')) {
            done(f);
          } else { throw 0; }
        });
      })
      .catch(function () { f.classList.add('err'); b.disabled = false; });
  }, true);
})();
