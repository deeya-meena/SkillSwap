import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/axios';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../hooks/useAuth';

export default function HomePage() {
  const { user, refreshUser } = useAuth();
  const [resendState, setResendState] = useState({ status: 'idle', message: '' });
  const [previewUrl, setPreviewUrl] = useState(
    () => sessionStorage.getItem('skillswap_verify_preview') || ''
  );

  const handleResend = async () => {
    setResendState({ status: 'loading', message: '' });
    try {
      const res = await api.post('/api/auth/resend-verification', { email: user.email });
      if (res.data.previewUrl) {
        sessionStorage.setItem('skillswap_verify_preview', res.data.previewUrl);
        setPreviewUrl(res.data.previewUrl);
      }
      setResendState({
        status: 'success',
        message: res.data.message || 'Verification email sent.',
      });
    } catch (err) {
      setResendState({
        status: 'error',
        message: getApiErrorMessage(err, 'Could not resend verification email.'),
      });
    }
  };

  return (
    <div className="mx-auto mt-8 max-w-2xl space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="md" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Welcome, {user.name}</h1>
              <p className="text-sm text-gray-600">{user.email}</p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              user.emailVerified
                ? 'bg-green-100 text-green-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {user.emailVerified ? 'Email Verified' : 'Email Unverified'}
          </span>
        </div>

        {!user.emailVerified && (
          <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p>
              Please verify your email address to unlock all SkillSwap features. Check your inbox
              for a verification link.
            </p>
            {previewUrl && (
              <p className="mt-2">
                Dev email preview:{' '}
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-indigo-700 underline"
                >
                  Open Ethereal Email
                </a>
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleResend}
                disabled={resendState.status === 'loading'}
                className="rounded-md bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 disabled:opacity-60"
              >
                {resendState.status === 'loading' ? 'Sending...' : 'Resend verification email'}
              </button>
              <button
                type="button"
                onClick={refreshUser}
                className="rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
              >
                Refresh status
              </button>
            </div>

            {resendState.status === 'success' && (
              <p className="mt-2 text-xs text-green-800">{resendState.message}</p>
            )}
            {resendState.status === 'error' && (
              <p className="mt-2 text-xs text-red-700">{resendState.message}</p>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3 border-t border-gray-200 pt-5">
          <Link
            to="/profile"
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Edit Profile &amp; Skills
          </Link>
          <Link
            to={`/users/${user._id}`}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Public Profile
          </Link>
          <Link
            to="/search"
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Search Users
          </Link>
        </div>
      </div>
    </div>
  );
}
