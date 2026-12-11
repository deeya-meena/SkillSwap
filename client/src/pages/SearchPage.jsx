import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import api, { getApiErrorMessage } from '../api/axios';
import UserAvatar from '../components/UserAvatar';
import { SUGGESTED_SKILLS } from '../constants/skills';

const PAGE_LIMIT = 6;

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const skillQuery = searchParams.get('skill') || '';
  const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [inputSkill, setInputSkill] = useState(skillQuery);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const [result, setResult] = useState({
    status: 'loading',
    users: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 0 },
    error: '',
    queryKey: '',
  });

  // Keep text input synced if URL changes via navigation (e.g. clicking a skill tag)
  const [lastSyncedSkill, setLastSyncedSkill] = useState(skillQuery);
  if (skillQuery !== lastSyncedSkill) {
    setLastSyncedSkill(skillQuery);
    setInputSkill(skillQuery);
  }

  const currentQueryKey = `${skillQuery}|${pageParam}|${retryCount}`;

  useEffect(() => {
    const controller = new AbortController();

    const params = { page: pageParam, limit: PAGE_LIMIT };
    if (skillQuery.trim()) {
      params.skill = skillQuery.trim();
    }

    api
      .get('/api/users', { params, signal: controller.signal })
      .then((res) => {
        setResult({
          status: 'success',
          users: res.data.users || [],
          pagination: res.data.pagination || {
            page: pageParam,
            limit: PAGE_LIMIT,
            total: 0,
            totalPages: 0,
          },
          error: '',
          queryKey: currentQueryKey,
        });
      })
      .catch((err) => {
        if (axios.isCancel(err)) return;
        setResult({
          status: 'error',
          users: [],
          pagination: { page: pageParam, limit: PAGE_LIMIT, total: 0, totalPages: 0 },
          error: getApiErrorMessage(err, 'Failed to load users.'),
          queryKey: currentQueryKey,
        });
      });

    return () => controller.abort();
  }, [skillQuery, pageParam, retryCount, currentQueryKey]);

  const isLoading = result.queryKey !== currentQueryKey;

  const normalizedInput = inputSkill.trim().toLowerCase();
  const filteredSuggestions = SUGGESTED_SKILLS.filter(
    (s) => !normalizedInput || s.includes(normalizedInput)
  ).slice(0, 8);

  const applySearch = (nextSkill) => {
    const cleaned = nextSkill.trim().toLowerCase();
    const nextParams = {};
    if (cleaned) nextParams.skill = cleaned;
    setSearchParams(nextParams);
    setDropdownOpen(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    applySearch(inputSkill);
  };

  const handleClear = () => {
    setInputSkill('');
    setSearchParams({});
    setDropdownOpen(false);
  };

  const goToPage = (nextPage) => {
    const nextParams = {};
    if (skillQuery.trim()) nextParams.skill = skillQuery.trim();
    if (nextPage > 1) nextParams.page = String(nextPage);
    setSearchParams(nextParams);
  };

  const { users, pagination } = result;
  const totalPages = pagination.totalPages || 0;

  return (
    <div className="mx-auto mt-8 max-w-5xl space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">Find Skill Partners</h1>
        <p className="mt-1 text-sm text-gray-600">
          Browse verified members by the skills they offer.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap gap-2">
          <div className="relative min-w-[220px] flex-1">
            <input
              type="text"
              value={inputSkill}
              maxLength={50}
              autoComplete="off"
              placeholder="Search by skill offered (e.g. react, python, guitar)..."
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => setDropdownOpen(false)}
              onChange={(e) => {
                setInputSkill(e.target.value);
                setDropdownOpen(true);
              }}
              className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />

            {dropdownOpen && filteredSuggestions.length > 0 && (
              <ul
                role="listbox"
                className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg"
              >
                {filteredSuggestions.map((suggestion) => (
                  <li key={suggestion}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setInputSkill(suggestion);
                        applySearch(suggestion);
                      }}
                      className="block w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {suggestion}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="submit"
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Search
          </button>

          {(skillQuery || inputSkill) && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-gray-500">Searching verified users...</p>
        </div>
      )}

      {/* Error State */}
      {!isLoading && result.status === 'error' && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{result.error}</span>
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && result.status === 'success' && users.length === 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-gray-600">
            {skillQuery
              ? `No verified users found offering "${skillQuery}".`
              : 'No verified users found yet.'}
          </p>
          {skillQuery && (
            <button
              type="button"
              onClick={handleClear}
              className="mt-3 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Show all verified users
            </button>
          )}
        </div>
      )}

      {/* Results Grid & Pagination */}
      {!isLoading && result.status === 'success' && users.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
            <p>
              Showing <span className="font-medium text-gray-900">{users.length}</span> of{' '}
              <span className="font-medium text-gray-900">{pagination.total}</span> verified{' '}
              {pagination.total === 1 ? 'user' : 'users'}
              {skillQuery ? (
                <>
                  {' '}
                  offering <span className="font-medium text-indigo-700">&quot;{skillQuery}&quot;</span>
                </>
              ) : null}
            </p>
            {totalPages > 1 && (
              <p>
                Page {pagination.page} of {totalPages}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {users.map((u) => (
              <div
                key={u._id}
                className="flex flex-col justify-between rounded-lg border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <UserAvatar name={u.name} avatarUrl={u.avatarUrl} size="md" />
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-gray-900">{u.name}</h2>
                      <p className="text-xs text-gray-500">
                        {u.ratingCount > 0
                          ? `${u.ratingAvg.toFixed(1)} ★ (${u.ratingCount})`
                          : 'No reviews yet'}
                      </p>
                    </div>
                  </div>

                  {u.bio && (
                    <p className="mt-3 line-clamp-2 text-sm text-gray-600">{u.bio}</p>
                  )}

                  <div className="mt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Offers
                    </p>
                    {u.skillsOffered?.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {u.skillsOffered.slice(0, 4).map((item) => (
                          <span
                            key={item.skill}
                            className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                          >
                            {item.skill}
                            <span className="text-[10px] capitalize text-indigo-500">
                              ({item.level})
                            </span>
                          </span>
                        ))}
                        {u.skillsOffered.length > 4 && (
                          <span className="text-xs text-gray-500">
                            +{u.skillsOffered.length - 4} more
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-gray-400">None listed</p>
                    )}
                  </div>

                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Wants
                    </p>
                    {u.skillsWanted?.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {u.skillsWanted.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                          >
                            {skill}
                          </span>
                        ))}
                        {u.skillsWanted.length > 4 && (
                          <span className="text-xs text-gray-500">
                            +{u.skillsWanted.length - 4} more
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-gray-400">None listed</p>
                    )}
                  </div>
                </div>

                <div className="mt-5 border-t border-gray-100 pt-3">
                  <Link
                    to={`/users/${u._id}`}
                    className="block w-full rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-center text-sm font-medium text-indigo-700 hover:bg-indigo-100"
                  >
                    View Profile
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => goToPage(pagination.page - 1)}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>

              {totalPages <= 7 ? (
                Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => goToPage(pageNum)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                      pageNum === pagination.page
                        ? 'bg-indigo-600 text-white'
                        : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))
              ) : (
                <span className="px-2 text-sm text-gray-600">
                  Page {pagination.page} of {totalPages}
                </span>
              )}

              <button
                type="button"
                disabled={pagination.page >= totalPages}
                onClick={() => goToPage(pagination.page + 1)}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
