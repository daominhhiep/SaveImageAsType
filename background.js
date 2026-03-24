const MENU_ROOT_ID = "save-image-as-type";
const OFFSCREEN_DOCUMENT_PATH = "offscreen.html";
const NOTIFICATION_ICON = "icons/icon128.png";

const FORMATS = {
  png: {
    extension: "png",
    mimeType: "image/png",
    menuTitle: "Save image as PNG"
  },
  jpeg: {
    extension: "jpg",
    mimeType: "image/jpeg",
    menuTitle: "Save image as JPEG"
  },
  webp: {
    extension: "webp",
    mimeType: "image/webp",
    menuTitle: "Save image as WebP"
  }
};

let creatingOffscreenDocument;

chrome.runtime.onInstalled.addListener(async () => {
  await createContextMenus();
});

chrome.runtime.onStartup.addListener(async () => {
  await createContextMenus();
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (!info.menuItemId.startsWith(`${MENU_ROOT_ID}:`)) {
    return;
  }

  const formatKey = info.menuItemId.split(":")[1];
  const format = FORMATS[formatKey];

  if (!format) {
    return;
  }

  if (!info.srcUrl) {
    await showError("No image URL was found for this menu action.");
    return;
  }

  try {
    await ensureOffscreenDocument();

    const response = await chrome.runtime.sendMessage({
      target: "offscreen",
      type: "convert-image",
      sourceUrl: info.srcUrl,
      format: formatKey,
      mimeType: format.mimeType,
      quality: formatKey === "png" ? undefined : 0.92
    });

    if (!response?.ok) {
      throw new Error(response?.error || "Image conversion failed.");
    }

    const suggestedFilename = buildFilename(info.srcUrl, format.extension);

    await chrome.downloads.download({
      url: response.dataUrl,
      filename: suggestedFilename,
      saveAs: true
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await showError(message);
  }
});

async function createContextMenus() {
  await chrome.contextMenus.removeAll();

  chrome.contextMenus.create({
    id: MENU_ROOT_ID,
    title: "Save image as type",
    contexts: ["image"]
  });

  for (const [formatKey, format] of Object.entries(FORMATS)) {
    chrome.contextMenus.create({
      id: `${MENU_ROOT_ID}:${formatKey}`,
      parentId: MENU_ROOT_ID,
      title: format.menuTitle,
      contexts: ["image"]
    });
  }
}

async function ensureOffscreenDocument() {
  const alreadyOpen = await hasOffscreenDocument();
  if (alreadyOpen) {
    return;
  }

  if (creatingOffscreenDocument) {
    await creatingOffscreenDocument;
    return;
  }

  creatingOffscreenDocument = chrome.offscreen.createDocument({
    url: OFFSCREEN_DOCUMENT_PATH,
    reasons: ["BLOBS"],
    justification: "Convert remote image blobs to downloadable file types."
  });

  try {
    await creatingOffscreenDocument;
  } finally {
    creatingOffscreenDocument = null;
  }
}

async function hasOffscreenDocument() {
  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH);

  if ("getContexts" in chrome.runtime) {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
      documentUrls: [offscreenUrl]
    });

    return contexts.length > 0;
  }

  const matchedClients = await clients.matchAll();
  return matchedClients.some((client) => client.url === offscreenUrl);
}

function buildFilename(sourceUrl, extension) {
  const fallbackBaseName = "image";

  try {
    const url = new URL(sourceUrl);
    const pathname = decodeURIComponent(url.pathname);
    const lastSegment = pathname.split("/").filter(Boolean).pop() || fallbackBaseName;
    const withoutExtension = lastSegment.replace(/\.[a-zA-Z0-9]{1,5}$/u, "");
    const sanitizedBaseName = sanitizeFilename(withoutExtension || fallbackBaseName);
    return `${sanitizedBaseName}.${extension}`;
  } catch {
    return `${fallbackBaseName}.${extension}`;
  }
}

function sanitizeFilename(value) {
  return value
    .replace(/[<>:"/\\|?*\u0000-\u001F]/gu, "-")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, 180) || "image";
}

async function showError(message) {
  const notificationId = `save-image-error-${Date.now()}`;

  await chrome.notifications.create(notificationId, {
    type: "basic",
    iconUrl: NOTIFICATION_ICON,
    title: "Save Image As Type",
    message
  });
}
