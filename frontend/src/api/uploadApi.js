import api from './axios';

export const uploadApi = {
  /** Uploads and immediately sets the current user's avatar. Returns { avatar: { url, publicId } }. */
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return api.post('/uploads/avatar', formData);
  },

  /**
   * Generic image upload — returns { url, publicId } only. Caller attaches
   * the result to a resource via that resource's own create/update call
   * (e.g. course thumbnail via POST/PATCH /courses).
   */
  uploadImage: (file, folder) => {
    const formData = new FormData();
    formData.append('image', file);
    if (folder) formData.append('folder', folder);
    return api.post('/uploads/image', formData);
  },
};
