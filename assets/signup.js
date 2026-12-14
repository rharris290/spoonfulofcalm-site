// SpoonfulOfCalmStudio Kit signup: posts to the Kit form with fetch (Kit allows CORS) and shows the message on the page.
document.addEventListener('submit', function (ev) {
  var f = ev.target;
  if (!f.matches || !f.matches('form[data-kit]')) return;
  ev.preventDefault();
  var b = f.querySelector('button');
  b.disabled = true; f.classList.remove('err');
  fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } })
    .then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok && (!j.status || j.status === 'success')) {
          f.classList.add('done');
          if (typeof window.gtag === 'function' && navigator.webdriver !== true) {
            window.gtag('event', 'sign_up', { method: 'kit_form', form_id: f.getAttribute('data-sv-form') || '', page_path: location.pathname });
          }
        } else { throw 0; }
      });
    })
    .catch(function () { f.classList.add('err'); b.disabled = false; });
}, true);
