import React from 'react';
import { cn } from '../../utils/cn';
import { User } from 'lucide-react';

export interface AvatarProps {
  src?: string | null;
  alt?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: 'online' | 'busy' | 'offline';
  className?: string;
}

export function Avatar({
  src,
  alt = 'Avatar',
  name,
  size = 'md',
  status,
  className,
}: AvatarProps) {
  const sizes = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
  };

  const statusSizes = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
    xl: 'w-3.5 h-3.5',
  };

  const statusColors = {
    online: 'bg-emerald-500 ring-white dark:ring-slate-900',
    busy: 'bg-amber-500 ring-white dark:ring-slate-900',
    offline: 'bg-slate-400 ring-white dark:ring-slate-900',
  };

  const getInitials = (str?: string) => {
    if (!str) return '';
    const parts = str.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <div className="relative inline-block shrink-0">
      <div
        className={cn(
          'rounded-full overflow-hidden flex items-center justify-center font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 select-none',
          sizes[size],
          className
        )}
      >
        {src ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : name ? (
          <span>{getInitials(name)}</span>
        ) : (
          <User className="w-1/2 h-1/2 text-slate-400" />
        )}
      </div>

      {status && (
        <span
          className={cn(
            'absolute bottom-0 right-0 rounded-full ring-2',
            statusSizes[size],
            statusColors[status]
          )}
        />
      )}
    </div>
  );
}

export function AvatarGroup({
  children,
  limit = 4,
  className,
}: {
  children: React.ReactNode[];
  limit?: number;
  className?: string;
}) {
  const visible = children.slice(0, limit);
  const excess = children.length - limit;

  return (
    <div className={cn('flex items-center -space-x-2.5 overflow-hidden', className)}>
      {visible.map((child, idx) => (
        <div key={idx} className="ring-2 ring-white dark:ring-slate-900 rounded-full">
          {child}
        </div>
      ))}
      {excess > 0 && (
        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
          +{excess}
        </div>
      )}
    </div>
  );
}

export function UserAvatar({
  name,
  email,
  role,
  avatarUrl,
  status = 'online',
  size = 'md',
}: {
  name: string;
  email?: string;
  role?: string;
  avatarUrl?: string | null;
  status?: 'online' | 'busy' | 'offline';
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <div className="flex items-center gap-3">
      <Avatar src={avatarUrl} name={name} size={size} status={status} />
      <div className="min-w-0">
        <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
          {name}
        </div>
        {email && (
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{email}</div>
        )}
        {role && (
          <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-600 dark:text-indigo-400">
            {role}
          </span>
        )}
      </div>
    </div>
  );
}
