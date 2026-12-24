const toggle = document.getElementById("toggle");
const tabCountEl = document.getElementById("tab-count");
const ramSavedEl = document.getElementById("ram-saved");

const HEAVY_HOSTS = [
  "google.com",
  "youtube.com",
  "google.com",
  "figma.com",
  "reddit.com",
  "twitter.com",
  "x.com",
  "twitch.tv",
  "discord.com",
  "github.com"
];

function estimateTabMB(url = "") {
  try {
    const host = new URL(url).hostname;
    if (HEAVY_HOSTS.some((h) => host === h || host.endsWith("." + h))) {
      return 280;
    }
  } catch {}
  return 140;
}

function formatMemory(totalMB) {
  if (totalMB >= 1024) {
    return (totalMB / 1024).toFixed(2) + " GB";
  }
  return totalMB + " MB";
}

async function refreshStats() {
  const discardedTabs = await chrome.tabs.query({ discarded: true });
  const totalMB = discardedTabs.reduce((sum, tab) => sum + estimateTabMB(tab.url), 0);

  tabCountEl.textContent = discardedTabs.length;
  ramSavedEl.textContent = formatMemory(totalMB);
}

chrome.storage.local.get({ enabled: true }, ({ enabled }) => {
  toggle.checked = enabled;
});

toggle.addEventListener("change", () => {
  chrome.storage.local.set({ enabled: toggle.checked });
});

refreshStats();

