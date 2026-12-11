import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import api, { getApiErrorMessage } from '../api/axios';
import SkillsEditor from '../components/SkillsEditor';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../hooks/useAuth';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [skillsOffered, setSkillsOffered] = useState(user?.skillsOffered || []);
  const [skillsWanted, setSkillsWanted] = useState(user?.skillsWanted || []);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    api
      .get('/api/users/me', { signal: controller.signal })
      .then((res) => {
        const fetched = res.data.user;
        setName(fetched.name || '');
        setBio(fetched.bio || '');
        setAvatarUrl(fetched.avatarUrl || '');
        setSkillsOffered(fetched.skillsOffered || []);
        setSkillsWanted(fetched.skillsWanted || []);
        updateUser(fetched);
      })
      .catch((err) => {
        if (axios.isCancel(err)) return;
        setLoadError(getApiErrorMessage(err, 'Could not load your profile.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingProfile(false);
        }
      });

    return () => controller.abort();
  }, [updateUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess('');
    setSaving(true);

    try {
      const res = await api.put('/api/users/me', {
        name: name.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
        skillsOffered,
        skillsWanted,
      });

      const updated = res.data.user;
      updateUser(updated);
      setName(updated.name || '');
      setBio(updated.bio || '');
      setAvatarUrl(updated.avatarUrl || '');
      setSkillsOffered(updated.skillsOffered || []);
      setSkillsWanted(updated.skillsWanted || []);
      setSaveSuccess('Profile updated successfully.');
    } catch (err) {
      setSaveError(getApiErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="mx-auto mt-8 max-w-2xl rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-gray-500">Loading profile...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto mt-8 max-w-2xl rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {loadError}
      </div>
    );
  }

  return (
    <div className="mx-auto mt-8 max-w-2xl rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div className="flex items-center gap-4">
          <UserAvatar name={name || user?.name} avatarUrl={avatarUrl.trim()} size="lg" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit Profile</h1>
            <p className="text-sm text-gray-600">{user?.email}</p>
          </div>
        </div>

        {user?._id && (
          <Link
            to={`/users/${user._id}`}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            View Public Profile
          </Link>
        )}
      </div>

      {saveError && (
        <div
          role="alert"
          className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {saveError}
        </div>
      )}

      {saveSuccess && (
        <div
          role="status"
          className="mt-4 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
        >
          {saveSuccess}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <div>
          <label htmlFor="profile-name" className="block text-sm font-medium text-gray-700">
            Name
          </label>
          <input
            id="profile-name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="profile-bio" className="block text-sm font-medium text-gray-700">
              Bio
            </label>
            <span className="text-xs text-gray-500">{bio.length}/500</span>
          </div>
          <textarea
            id="profile-bio"
            rows={3}
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell others about your background and what you enjoy teaching or learning..."
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label htmlFor="profile-avatar" className="block text-sm font-medium text-gray-700">
            Avatar URL
          </label>
          <input
            id="profile-avatar"
            type="url"
            maxLength={500}
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://example.com/avatar.png"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <p className="mt-1 text-xs text-gray-500">
            Optional http(s) image URL. Leave blank to show your initials.
          </p>
        </div>

        <div className="border-t border-gray-200 pt-5">
          <SkillsEditor
            skillsOffered={skillsOffered}
            skillsWanted={skillsWanted}
            onChangeOffered={setSkillsOffered}
            onChangeWanted={setSkillsWanted}
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-gray-200 pt-5">
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
