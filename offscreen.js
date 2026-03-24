const JPEG_BACKGROUND = "#ffffff";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.target !== "offscreen" || message?.type !== "convert-image") {
    return;
  }

  convertImage(message)
    .then((dataUrl) => {
      sendResponse({ ok: true, dataUrl });
    })
    .catch((error) => {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : String(error)
      });
    });

  return true;
});

async function convertImage({ sourceUrl, mimeType, quality }) {
  const sourceBlob = await fetchSourceBlob(sourceUrl);
  const image = await loadImage(sourceBlob);
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth || image.width;
  canvas.height = image.naturalHeight || image.height;

  if (!canvas.width || !canvas.height) {
    throw new Error("The selected image could not be rendered.");
  }

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas rendering is not available.");
  }

  if (mimeType === "image/jpeg") {
    context.fillStyle = JPEG_BACKGROUND;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  context.drawImage(image, 0, 0);

  const convertedBlob = await canvasToBlob(canvas, mimeType, quality);
  return blobToDataUrl(convertedBlob);
}

async function fetchSourceBlob(sourceUrl) {
  let response;

  try {
    response = await fetch(sourceUrl, {
      credentials: "include"
    });
  } catch {
    throw new Error("The image could not be fetched. The site may block extension access.");
  }

  if (!response.ok) {
    throw new Error(`The image request failed with status ${response.status}.`);
  }

  const blob = await response.blob();

  if (!blob.type.startsWith("image/")) {
    throw new Error("The selected resource is not a supported raster image.");
  }

  return blob;
}

function loadImage(blob) {
  return new Promise((resolve, reject) => {
    const imageUrl = URL.createObjectURL(blob);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(imageUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error("The selected image format could not be decoded."));
    };

    image.src = imageUrl;
  });
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    const callback = (blob) => {
      if (!blob) {
        reject(new Error(`The browser could not convert this image to ${mimeType}.`));
        return;
      }

      resolve(blob);
    };

    if (typeof quality === "number") {
      canvas.toBlob(callback, mimeType, quality);
      return;
    }

    canvas.toBlob(callback, mimeType);
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("The converted image could not be prepared for download."));
    reader.readAsDataURL(blob);
  });
}
