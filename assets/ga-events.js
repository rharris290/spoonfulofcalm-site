/* SpoonfulOfCalmStudio GA4 events for spoonfulofcalm.com */
(() => {
  const SHOP = 'SpoonfulOfCalmStudio';

  function hostOf(url) { return url.hostname.replace(/^www\./i, '').toLowerCase(); }
  function isEtsy(url) {
    const h = hostOf(url);
    return h === 'etsy.com' || h.endsWith('.etsy.com') || h === 'etsy.me' || h.endsWith('.etsy.me');
  }
  function isStripe(url) { return hostOf(url) === 'buy.stripe.com'; }

  function send(name, params) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', name, params);
  }

  function slugFrom(el) {
    const marked = el.closest('[data-product-slug]');
    if (marked) return marked.getAttribute('data-product-slug') || '';
    const sources = [location.pathname];
    const card = el.closest('a[href*="/products/"]');
    if (card) sources.unshift(card.getAttribute('href') || '');
    for (const s of sources) {
      const m = String(s).match(/\/products\/([^/?#]+)\/?/);
      if (m) return decodeURIComponent(m[1]);
    }
    return '';
  }

  // Only values that are on the page are used; nothing is invented.
  function pageProduct() {
    for (const node of document.querySelectorAll('script[type="application/ld+json"]')) {
      let data;
      try { data = JSON.parse(node.textContent); } catch (e) { continue; }
      const list = Array.isArray(data) ? data : (data && data['@graph']) || [data];
      for (const item of list) if (item && item['@type'] === 'Product') return item;
    }
    return null;
  }

  function productPrice(prod) {
    if (!prod || !prod.offers) return null;
    const offer = Array.isArray(prod.offers) ? prod.offers[0] : prod.offers;
    const v = Number(offer && (offer.price != null ? offer.price : offer.lowPrice));
    return Number.isFinite(v) ? v : null;
  }

  function item(slug, prod, value) {
    const it = { item_id: String(slug || ''), item_brand: SHOP, quantity: 1 };
    if (prod && prod.name) it.item_name = String(prod.name);
    if (prod && prod.category) it.item_category = String(prod.category);
    if (value != null) it.price = value;
    return it;
  }

  const human = () => navigator.webdriver !== true;

  function cookie(name) {
    const m = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }

  // GA browser id for the server-side purchase event: "ga-<rand>-<ts>[-s<sessionId>]" (Stripe allows letters,
  // digits, dashes and underscores). The order system turns it back into the GA client_id after payment, so the
  // sale is credited to the same visitor and traffic source in this site's own property.
  function gaRef() {
    const m = cookie('_ga').match(/^GA\d\.\d+\.(\d+)\.(\d+)$/);
    if (!m) return '';
    let ref = 'ga-' + m[1] + '-' + m[2];
    const g = cookie('_ga_MXYP3K1NYR');
    const sm = g.match(/^GS1\.\d+\.(\d+)\./) || g.match(/^GS2\.\d+\.s(\d+)/);
    if (sm) ref += '-s' + sm[1];
    return ref;
  }

  function tagStripeLink(link, url) {
    try {
      if (url.searchParams.has('client_reference_id')) return;
      const ref = gaRef();
      if (!ref) return;
      url.searchParams.set('client_reference_id', ref);
      link.href = url.href;
    } catch (e) {}
  }

  // Product page view (GA4 ecommerce view_item)
  const prod = pageProduct();
  const pageSlug = slugFrom(document.body || document.documentElement);
  if (prod && pageSlug && human()) {
    const value = productPrice(prod);
    const p = { items: [item(pageSlug, prod, value)] };
    if (value != null) { p.value = value; p.currency = 'USD'; }
    send('view_item', p);
  }

  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (!t || !t.closest) return;

    const chip = t.closest('button.fchip[data-f]');
    if (chip) {
      send('filter_click', { filter: chip.getAttribute('data-f') || 'all', page_path: location.pathname });
      return;
    }

    const link = t.closest('a[href]');
    if (!link) return;
    let url;
    try { url = new URL(link.href, location.href); } catch (e) { return; }
    const etsy = isEtsy(url);
    const stripe = isStripe(url);
    if (!etsy && !stripe) return;

    const slug = slugFrom(link);
    const value = productPrice(prod);
    const params = { product_slug: slug, shop: SHOP, page_path: location.pathname, link_url: url.href, transport_type: 'beacon' };
    if (value != null) { params.value = value; params.currency = 'USD'; }

    if (stripe) {
      send('buy_click', params);
      if (ev.isTrusted !== false && human() && slug) {
        const co = { items: [item(slug, prod, value)], transport_type: 'beacon' };
        if (value != null) { co.value = value; co.currency = 'USD'; }
        send('begin_checkout', co);
      }
      tagStripeLink(link, url);
    } else {
      send('etsy_click', params);
    }
  }, true);
})();
