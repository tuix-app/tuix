// The head supplies trusted options and the document nonce. Body swaps only change identity.
(() => {
  const root = document.documentElement;
  if (root.hasAttribute('data-tuix-onrush-bound')) return;
  root.setAttribute('data-tuix-onrush-bound', '');
  const script = document.currentScript;
  const options = JSON.parse(script.dataset.tuixOptions);
  if (script.nonce) options.nonce = script.nonce;
  let runtime, current, generation = 0, suspended = false;

  async function load() {
    const response = await fetch(options.api + '/widget/channels/stable.json', {
      mode: 'cors', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw Error('Tuix manifest unavailable');
    const { protocol, loader, version, directory } = await response.json();
    const path = /^\/widget\/(\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?)\/[a-f0-9]{64}\/tuix\.js$/;
    const match = typeof loader?.url === 'string' && loader.url.match(path);
    if (protocol !== 1 || !match || version !== match[1] ||
        (directory !== undefined && directory !== loader.url.slice(8, -8)) ||
        typeof loader.integrity !== 'string' || !/^sha384-[A-Za-z0-9+/]{64}$/.test(loader.integrity)) {
      throw Error('Invalid Tuix manifest');
    }
    await new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = options.api + loader.url;
      tag.integrity = loader.integrity;
      tag.crossOrigin = 'anonymous';
      if (options.nonce) tag.nonce = options.nonce;
      const timer = setTimeout(() => finish(false), 15000);
      function finish(ok) {
        clearTimeout(timer);
        tag.onload = tag.onerror = null;
        if (ok && typeof window.tuix === 'function') resolve();
        else { tag.remove(); reject(Error('Tuix loader unavailable')); }
      }
      tag.onload = () => finish(true);
      tag.onerror = () => finish(false);
      document.head.append(tag);
    });
  }

  function clear() {
    generation++;
    if (current && typeof window.tuix === 'function') window.tuix('destroy');
    current = undefined;
  }

  async function sync() {
    if (suspended) return;
    const marker = document.getElementById('tuix-onrush');
    const encoded = marker?.getAttribute('data-tuix-user');
    // A replacement body can remove the launcher even when it has the same reviewer.
    if (!current && !encoded) return;
    if (marker === current?.marker && encoded === current?.encoded) return;
    clear();
    if (!encoded) return;
    current = { marker, encoded };
    const token = generation;
    try {
      const user = JSON.parse(encoded);
      if (!user?.id || !user.name || !/^[a-f0-9]{64}$/.test(user.hash)) return;
      runtime ??= load().catch(error => { runtime = undefined; throw error; });
      await runtime;
      if (token !== generation || !marker.isConnected || marker.dataset.tuixUser !== encoded) return;
      window.tuix('init', options);
      window.tuix('identify', user);
    } catch {
      // Keep the host usable. A fresh marker retries a failed load.
    }
  }

  new MutationObserver(sync).observe(root, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['data-tuix-user']
  });
  window.addEventListener('pagehide', () => {
    suspended = true;
    clear();
    // A cached page must not restore a signed identity after logout.
    document.getElementById('tuix-onrush')?.remove();
  });
  window.addEventListener('pageshow', () => { suspended = false; sync(); });
  sync();
})();
