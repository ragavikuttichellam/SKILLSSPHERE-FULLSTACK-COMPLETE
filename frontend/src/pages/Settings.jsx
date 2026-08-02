import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import { uploadApi } from '../api/uploadApi';
import { selectCurrentUser, updateUserAvatar, deleteAccountUser } from '../store/slices/authSlice';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export default function Settings() {
  const user = useSelector(selectCurrentUser);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleAvatarSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Please choose a JPEG, PNG, or WEBP image.'); return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error('Image is too large. Maximum size is 5MB.'); return;
    }
    setUploading(true);
    try {
      const { data } = await uploadApi.uploadAvatar(file);
      dispatch(updateUserAvatar(data.data.avatar));
      toast.success('Avatar updated!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to upload avatar.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText !== 'DELETE') {
      toast.error('Type DELETE to confirm.'); return;
    }
    if (user.authProvider === 'local' && !deletePassword) {
      toast.error('Enter your password to confirm.'); return;
    }
    setDeleting(true);
    try {
      await dispatch(deleteAccountUser({ password: deletePassword, confirm: confirmText })).unwrap();
      toast.success('Your account has been deleted.');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err || 'Failed to delete account.');
    } finally {
      setDeleting(false);
    }
  };

  if (!user) return null;

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-2xl">
        <h1 className="text-xl font-bold mb-1">Settings ⚙️</h1>
        <p className="text-gray-400 text-sm mb-6">Manage your profile</p>

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-6">
          <h2 className="font-semibold mb-4">Profile Photo</h2>
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-2xl font-bold overflow-hidden shrink-0">
              {user.avatar?.url ? (
                <img src={user.avatar.url} alt={`${user.firstName} ${user.lastName}`} className="w-full h-full object-cover" />
              ) : (
                <span>{user.firstName?.[0]}{user.lastName?.[0]}</span>
              )}
            </div>
            <div>
              <label className="cursor-pointer inline-block bg-[#2E2E44] hover:bg-[#3A3A54] text-white text-sm px-5 py-2.5 rounded-xl transition">
                {uploading ? 'Uploading…' : 'Change photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleAvatarSelect}
                />
              </label>
              <p className="text-xs text-gray-500 mt-2">JPEG, PNG or WEBP · up to 5MB</p>
            </div>
          </div>
        </div>

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-6 mt-5">
          <h2 className="font-semibold mb-3">Account</h2>
          <div className="text-sm text-gray-300 space-y-1.5">
            <p><span className="text-gray-500">Name:</span> {user.firstName} {user.lastName}</p>
            <p><span className="text-gray-500">Email:</span> {user.email}</p>
            <p><span className="text-gray-500">Role:</span> {user.role}</p>
          </div>
        </div>

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-6 mt-5">
          <h2 className="font-semibold mb-3">Legal</h2>
          <div className="flex gap-4 text-sm">
            <a href="/terms" className="text-primary hover:underline">Terms of Service</a>
            <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>
          </div>
        </div>

        <div className="bg-[#1E1E2E] border border-red-900/50 rounded-2xl p-6 mt-5">
          <h2 className="font-semibold mb-1 text-red-400">Danger Zone</h2>
          <p className="text-xs text-gray-500 mb-4">
            Deleting your account removes your profile, avatar, resume, and notifications.
            Your enrollments, certificates, and payment history are kept for records but are
            no longer tied to a visible identity. This can&apos;t be undone.
          </p>

          <div className="space-y-3 max-w-sm">
            {user.authProvider === 'local' && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Enter your password</label>
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  className="w-full bg-[#0A0A0F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                  placeholder="Current password"
                  disabled={deleting}
                />
              </div>
            )}
            <div>
              <label className="block text-xs text-gray-500 mb-1">Type DELETE to confirm</label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                className="w-full bg-[#0A0A0F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                placeholder="DELETE"
                disabled={deleting}
              />
            </div>
            <button
              onClick={handleDeleteAccount}
              disabled={deleting || confirmText !== 'DELETE'}
              className="bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm px-5 py-2.5 rounded-xl transition"
            >
              {deleting ? 'Deleting…' : 'Delete my account'}
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
