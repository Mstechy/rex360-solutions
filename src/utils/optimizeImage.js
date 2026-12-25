const MAX_IMAGE_EDGE = 1800;

export const optimizeImageUpload = (file) => {
  if (!file?.type?.startsWith('image/')) return Promise.resolve(file);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The image could not be read.'));
    reader.onload = (event) => {
      const image = new Image();
      image.onerror = () => reject(new Error('The selected image is invalid.'));
      image.onload = () => {
        const scale = Math.min(1, MAX_IMAGE_EDGE / image.width, MAX_IMAGE_EDGE / image.height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error('The image could not be optimized.'));
          resolve(new File([blob], `${file.name.replace(/\.[^/.]+$/, '')}.webp`, { type: 'image/webp' }));
        }, 'image/webp', 0.82);
      };
      image.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
};
