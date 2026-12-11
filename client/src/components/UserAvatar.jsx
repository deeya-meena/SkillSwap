import { useState } from 'react';

const SIZE_CLASSES = {
  sm: 'h-10 w-10 text-sm',
  md: 'h-12 w-12 text-base',
  lg: 'h-20 w-20 text-2xl',
};

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function UserAvatar({ name, avatarUrl, size = 'md' }) {
  const [imgError, setImgError] = useState(false);
  const [lastUrl, setLastUrl] = useState(avatarUrl);

  // Reset image error state if avatarUrl prop changes
  if (avatarUrl !== lastUrl) {
    setLastUrl(avatarUrl);
    setImgError(false);
  }

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (avatarUrl && !imgError) {
    return (
      <img
        src={avatarUrl}
        alt={`${name || 'User'} avatar`}
        onError={() => setImgError(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-gray-200 object-cover`}
      />
    );
  }

  return (
    <div
      aria-label={`${name || 'User'} avatar`}
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700`}
    >
      {getInitials(name)}
    </div>
  );
}
