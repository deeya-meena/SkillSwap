import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import api, { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../hooks/useAuth';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { isAuthenticated, refreshUser } = useAuth();

  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!token) {
      return;
    }

    const controller = new AbortController();

    api
      .get('/api/auth/verify-email', {
        params: { token },
        signal: controller.signal,
      })
      .then(async (res) => {
        setResult({
          forToken: token,
          status: 'success',
          message: res.data?.message || 'Email verified successfully.',
        });
        sessionStorage.removeItem('skillswap_verify_preview');
        await refreshUser();
      })
      .catch((err) => {
        if (axios.isCancel(err)) return;
        setResult({
          forToken: token,
          status: 'error',
          message: getApiErrorMessage(err, 'Failed to verify email.'),
        });
      });

    return () => {
      controller.abort();
    };
  }, [token, refreshUser]);

  let status = 'verifying';
  let message = 'Verifying your email address...';

  if (!token) {
    status = 'error';
    message = 'Verification token is missing from the URL.';
  } else if (result?.forToken === token) {
    status = result.status;
    message = result.message;
  }

  return (
    <div className="mx-auto mt-12 max-w-md rounded-lg border border-gray-200 bg-white p-6 text-center shadow-sm">
      <h1 className="text-2xl font-bold text-gray-900">Email Verification</h1>

      {status === 'verifying' && (
        <div className="mt-6 rounded-md border border-indigo-200 bg-indigo-50 px-4 py-4 text-sm text-indigo-700">
          {message}
        </div>
      )}

      {status === 'success' && (
        <div
          role="status"
          className="mt-6 rounded-md border border-green-200 bg-green-50 px-4 py-4 text-sm text-green-800"
        >
          {message}
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700"
        >
          {message}
        </div>
      )}

      <div className="mt-6 flex justify-center gap-3">
        {isAuthenticated ? (
          <Link
            to="/"
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Go to Dashboard
          </Link>
        ) : (
          <>
            <Link
              to="/login"
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Go to Login
            </Link>
            <Link
              to="/register"
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Register
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
