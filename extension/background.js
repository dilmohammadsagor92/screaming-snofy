/* Screaming Snofy service worker — opens dashboard, stores last audit. MIT. */
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ snofyInstalledAt: Date.now() });
});
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'open-dashboard') {
    const url = chrome.runtime.getURL('dashboard.html') +
      (msg.startUrl ? '?start=' + encodeURIComponent(msg.startUrl) : '') +
      (msg.autocrawl ? (msg.startUrl ? '&' : '?') + 'autocrawl=1' : '');
    chrome.tabs.create({ url });
    sendResponse({ ok: true });
  }
  return true;
});
