// Render the existing brand asset in grayscale for PDFs without changing the asset.
let cachedLogo;
export const getMonochromeLogo = (source) => {
  if (!cachedLogo) {
    cachedLogo = new Promise((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = image.naturalWidth;
          canvas.height = image.naturalHeight;
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Could not prepare the company logo.");
          context.filter = "grayscale(1)";
          context.drawImage(image, 0, 0);
          resolve(canvas.toDataURL("image/png"));
        } catch (error) {
          reject(error);
        }
      };
      image.onerror = () =>
        reject(new Error("Could not load the company logo."));
      image.src = source;
    }).catch((error) => {
      cachedLogo = null;
      throw error;
    });
  }
  return cachedLogo;
};
