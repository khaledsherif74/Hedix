import { Package } from 'lucide-react';

export default function ProductImage({ url, alt = '', className = '' }) {
  return (
    <div
      className={`flex aspect-square items-center justify-center overflow-hidden rounded-md bg-surface-2 text-subtle ${className}`}
    >
      {url ? (
        <img src={url} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <Package size={32} aria-hidden="true" />
      )}
    </div>
  );
}
