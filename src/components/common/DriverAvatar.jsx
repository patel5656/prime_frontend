import React, { useState } from 'react';

const AVATAR_TONES = [
  'bg-blue-100 text-[#075EE8] ring-blue-200',
  'bg-emerald-100 text-emerald-700 ring-emerald-200',
  'bg-indigo-100 text-indigo-700 ring-indigo-200',
  'bg-amber-100 text-amber-800 ring-amber-200',
  'bg-cyan-100 text-cyan-800 ring-cyan-200',
  'bg-purple-100 text-purple-700 ring-purple-200',
];

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneClass(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

/**
 * Renders the driver's real uploaded photo when present, or a clean initials badge otherwise.
 */
export default function DriverAvatar({
  src,
  name = '',
  sizeClass = 'w-10 h-10 text-xs',
  shapeClass = 'rounded-full',
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasPhoto = Boolean(src && String(src).trim() && !imgFailed);

  if (hasPhoto) {
    return (
      <img
        src={src}
        alt={name || 'Driver'}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} ${shapeClass} object-cover ring-2 ring-slate-100 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${shapeClass} ${getToneClass(name)} ring-2 font-extrabold flex items-center justify-center shrink-0 select-none ${className}`}
      title={name || 'Driver'}
    >
      {getInitials(name)}
    </div>
  );
}
