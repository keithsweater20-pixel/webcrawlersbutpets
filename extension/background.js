const COLORS = ['#ffe34d', '#ff9ee5', '#7ee8ff', '#b4ff6b', '#ffb866', '#cdb2ff'];

async function toggle(tab) {
  const target = { tabId: tab.id };
  try {
    await chrome.scripting.insertCSS({
      target,
      css: COLORS.map((c, i) =>
        `::highlight(spidey-${i}){background-color:${c};color:#000}`).join('')
    });
    await chrome.scripting.executeScript({ target, files: ['crawler.js'] });
  } catch (error) {
    // Browser settings pages, the extension store and some viewers are off limits.
    chrome.action.setBadgeText({ tabId: tab.id, text: 'NO' });
    chrome.action.setTitle({ tabId: tab.id, title: 'The spider cannot read this page.' });
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'read', title: 'Read web page (start / stop)',
    contexts: ['page', 'selection', 'link', 'image']
  });
});
chrome.contextMenus.onClicked.addListener((info, tab) => tab && toggle(tab));
chrome.action.onClicked.addListener(toggle);

// Asks the desktop app for its spiders. The address is fixed, so a page cannot
// use this to reach anything else.
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'buddies') return false;
  fetch('http://127.0.0.1:47615/buddies?crawling=' + (message.crawling ? 1 : 0), {
    headers: { 'X-Spidey': '1' }, signal: AbortSignal.timeout(800)
  })
    .then(r => (r.ok ? r.json() : null))
    .then(reply, () => reply(null));
  return true; // the answer comes later
});

