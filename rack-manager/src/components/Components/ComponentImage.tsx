import { useCachedImage } from '../../lib/useCachedImage';

interface Props {
  imageUrl: string | null;
  size: number;
  className?: string;
}

export function ComponentImage({ imageUrl, size, className = '' }: Props) {
  const { src } = useCachedImage(imageUrl);

  return (
    <div
      className={`shrink-0 rounded border border-border-secondary overflow-hidden flex items-center justify-center ${src ? 'bg-white' : 'bg-bg-secondary'} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src ? (
        <img src={src} alt="" className="w-full h-full object-contain" />
      ) : (
        <svg
          width={Math.round(size * 0.5)}
          height={Math.round(size * 0.5)}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-text-faint opacity-60"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="1.5" />
          <path d="m21 15-4.5-4.5L6 21" />
        </svg>
      )}
    </div>
  );
}
