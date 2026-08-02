const cloudinary = require('cloudinary').v2;
const { env } = require('./env');

let configured = false;

function getCloudinary() {
  if (!configured) {
    if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
      throw new Error('Cloudinary credentials not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in .env');
    }
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
    });
    configured = true;
  }
  return cloudinary;
}

/**
 * Uploads a file buffer to Cloudinary and returns { url, publicId }.
 * folder: logical Cloudinary folder (e.g. 'skillsphere/avatars')
 * resourceType: 'image' | 'video' | 'raw'
 */
async function uploadToCloudinary(buffer, folder, resourceType = 'image') {
  const cl = getCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cl.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

async function deleteFromCloudinary(publicId, resourceType = 'image') {
  const cl = getCloudinary();
  return cl.uploader.destroy(publicId, { resource_type: resourceType });
}

module.exports = { getCloudinary, uploadToCloudinary, deleteFromCloudinary };
