import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import api, { getApiErrorMessage } from '../api/axios';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../hooks/useAuth';

export default function PublicProfilePage() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();

  const [state, setState] = useState({ status: 'loading', profile: null, error: '', forId: '' });

  useEffect(() => {
    const controller = new AbortController();

    api
      .get(`/api/users/${id}`, { signal: controller.signal })
      .then((res) => {
        setState({ status: 'success', profile: res.data.user, error: '', forId: id });
      })
      .catch((err) => {
        if (axios.isCancel(err)) return;
        setState({
          status: 'error',
          profile: null,
          error: getApiErrorMessage(err, 'Could not load user profile.'),
          forId: id,
        });
      });

    return () => controller.abort();
  }, [id]);

  const isLoading = state.forId !== id || state.status === 'loading';

  if (isLoading) {
    return (
      <div className="mx-auto mt-8 max-w-2xl rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-gray-500">Loading profile...</p>
      </div>
    );
  }

  if (state.status === 'error' || !state.profile) {
    return (
      <div className="mx-auto mt-8 max-w-2xl space-y-4">
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          {state.error || 'User not found.'}
        </div>
        <Link to="/search" className="inline-block text-sm font-medium text-indigo-600 hover:underline">
          ← Back to Search
        </Link>
      </div>
    );
  }

  const { profile } = state;
  const isOwnProfile = currentUser?._id === profile._id;

  return (
    <div className="mx-auto mt-8 max-w-2xl space-y-4">
      <Link to="/search" className="inline-block text-sm font-medium text-indigo-600 hover:underline">
        ← Back to Search
      </Link>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-5">
          <div className="flex items-center gap-4">
            <UserAvatar name={profile.name} avatarUrl={profile.avatarUrl} size="lg" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{profile.name}</h1>
              <p className="mt-1 text-sm text-gray-600">
                {profile.ratingCount > 0
                  ? `${profile.ratingAvg.toFixed(1)} ★ (${profile.ratingCount} ${
                      profile.ratingCount === 1 ? 'review' : 'reviews'
                    })`
                  : 'No reviews yet'}
              </p>
            </div>
          </div>

          {isOwnProfile && (
            <Link
              to="/profile"
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Edit Profile
            </Link>
          )}
        </div>

        <div className="mt-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">About</h2>
          <p className="mt-2 whitespace-pre-line text-sm text-gray-800">
            {profile.bio ? profile.bio : <span className="text-gray-400">No bio added yet.</span>}
          </p>
        </div>

        <div className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Skills Offered
          </h2>
          {profile.skillsOffered?.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {profile.skillsOffered.map((item) => (
                <Link
                  key={item.skill}
                  to={`/search?skill=${encodeURIComponent(item.skill)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
                >
                  <span>{item.skill}</span>
                  <span className="rounded bg-white/80 px-1.5 py-0.5 text-[11px] capitalize text-indigo-700">
                    {item.level}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-gray-400">No skills offered yet.</p>
          )}
        </div>

        <div className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Skills Wanted
          </h2>
          {profile.skillsWanted?.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {profile.skillsWanted.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-gray-400">No skills wanted yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
