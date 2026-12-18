/**
 * Client-side image optimization & file validation utilities.
 * Ensures photos are lightweight before uploading to Supabase Storage
 * and validates file MIME types & sizes for security.
 */

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/ogg', 'audio/webm'];

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB raw before optimization
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB

export function validateMediaFile(file, kind = 'image') {
  if (!file) throw new Error('No file selected.');

  if (kind === 'image') {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error('Unsupported photo format. Please use JPG, PNG, WebP, or GIF.');
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error('Photo exceeds 15 MB limit.');
    }
    return;
  }

  if (kind === 'video') {
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      throw new Error('Unsupported video format. Please use MP4, WebM, or MOV.');
    }
    if (file.size > MAX_VIDEO_BYTES) {
      throw new Error('Video exceeds 50 MB limit.');
    }
    return;
  }

  if (kind === 'audio') {
    if (!ALLOWED_AUDIO_TYPES.includes(file.type)) {
      throw new Error('Unsupported audio format. Please use MP3, M4A, WAV, OGG, or WebM.');
    }
    if (file.size > MAX_AUDIO_BYTES) {
      throw new Error('Audio file exceeds 25 MB limit.');
    }
  }
}

export async function optimizeImageFile(file, maxDimension = 1600, quality = 0.84) {
  if (!file || file.type === 'image/gif') return file;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width <= maxDimension && height <= maxDimension && file.size <= 900 * 1024) {
        resolve(file);
        return;
      }

      if (width > height && width > maxDimension) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else if (height > maxDimension) {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const ext = outputType === 'image/png' ? 'png' : 'jpg';
          const baseName = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}.${ext}`, { type: outputType }));
        },
        outputType,
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };

    img.src = url;
  });
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}
