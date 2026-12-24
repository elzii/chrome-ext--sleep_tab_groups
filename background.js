async function updateSleptBadge() {
  const { enabled = true } = await chrome.storage.local.get("enabled");
  await chrome.action.setIcon({ path: enabled ? "on.png" : "off.png" });

  if (!enabled) {
    await chrome.action.setBadgeText({ text: "" });
    return;
  }

  const discardedTabs = await chrome.tabs.query({ discarded: true });
  const count = discardedTabs.length;

  await chrome.action.setBadgeBackgroundColor({ color: "#2e7d32" });
  await chrome.action.setBadgeTextColor({ color: "#ffffff" });
  await chrome.action.setBadgeText({ text: count > 0 ? String(count) : "" });
}

chrome.runtime.onInstalled.addListener(async () => {
  const { enabled = true } = await chrome.storage.local.get("enabled");
  await chrome.storage.local.set({ enabled });
  await updateSleptBadge();
});

chrome.runtime.onStartup.addListener(updateSleptBadge);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.enabled) {
    updateSleptBadge();
  }
});

async function discardGroupTabs(groupId) {
  const { enabled = true } = await chrome.storage.local.get("enabled");
  if (!enabled) return;

  const group = await chrome.tabGroups.get(groupId).catch(() => null);
  if (!group || !group.collapsed) return;

  const tabs = await chrome.tabs.query({ groupId });
  for (const tab of tabs) {
    if (tab.active || tab.audible || tab.discarded) continue;
    try {
      await chrome.tabs.discard(tab.id);
    } catch (err) {
      console.warn("Failed to discard tab:", tab.id, tab.url, err);
    }
  }

  await updateSleptBadge();
}

chrome.tabGroups.onUpdated.addListener((group) => {
  if (group.collapsed) {
    discardGroupTabs(group.id);
  }
});

chrome.tabs.onActivated.addListener(async ({ previousTabId }) => {
  if (previousTabId) {
    const prevTab = await chrome.tabs.get(previousTabId).catch(() => null);
    if (prevTab && prevTab.groupId !== chrome.tabGroups.TAB_GROUP_ID_NONE) {
      await discardGroupTabs(prevTab.groupId);
      return;
    }
  }
  await updateSleptBadge();
});

chrome.tabs.onRemoved.addListener(updateSleptBadge);

