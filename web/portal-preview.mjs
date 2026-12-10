/* Executed before Toolkit starts, inside the browser's opaque sandbox. */
{
  document.documentElement.dataset.toolkitWebsitePreview = '';
  const memoryStorage = () => {
    const values = new Map();
    return {
      get length() { return values.size; },
      key: index => [...values.keys()][index] ?? null,
      getItem: key => values.get(String(key)) ?? null,
      setItem: (key, value) => values.set(String(key), String(value)),
      removeItem: key => values.delete(String(key)),
      clear: () => values.clear(),
    };
  };
  Object.defineProperties(window, {
    localStorage: { value: memoryStorage() },
    sessionStorage: { value: memoryStorage() },
    showOpenFilePicker: { value: undefined },
    showSaveFilePicker: { value: undefined },
    showDirectoryPicker: { value: undefined },
    BroadcastChannel: { value: undefined },
  });
  localStorage.setItem('kulinna-toolkit-preferences-v1', JSON.stringify({ theme: 'system', motion: 'system', uiZoom: '90' }));
  localStorage.setItem('kulinna.toolkit.app-bar', JSON.stringify({
    layout: ['writer', 'slides', 'data', 'design', 'motion', 'pdf', 'text', 'references', 'invoice'],
  }));
  sessionStorage.setItem('kulinna.account.signed-out', '1');
  Object.defineProperties(navigator, { locks: { value: undefined }, onLine: { value: false } });
  // Toolkit's local app actions use Blob and data URLs. The sandbox never contacts account or update services.
  const fetchLocal = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    return /^(blob:|data:)$/.test(url.protocol) ? fetchLocal(input, init) : Promise.reject(new TypeError('Network disabled in preview'));
  };
}
