// export const imageSrc = (imageUrl) => (imageUrl ? `/api/images/${imageUrl}.png` : "");
export const imageSrc = (imageUrl) => {
  if (!imageUrl) return "";

  // only allow alphanumerics, underscores, dashes
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(imageUrl)) {
    console.warn("Incorrect image url: ", imageUrl);
    return "";
  }

  return `/api/images/${encodeURIComponent(imageUrl)}.png`;
};