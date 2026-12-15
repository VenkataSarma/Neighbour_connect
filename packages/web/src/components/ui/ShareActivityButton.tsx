import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';

interface ShareActivityButtonProps {
  activityId: string;
  title: string;
  /** Compact icon-only button for cards. */
  compact?: boolean;
  className?: string;
}

const buildShareUrl = (activityId: string): string =>
  `${window.location.origin}/activities/${activityId}`;

const buildShareText = (title: string): string =>
  `Check out this activity on Sahavaas: ${title}`;

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
    <path d="M20.52 3.48A11.94 11.94 0 0 0 12.02 0C5.4 0 .02 5.37.02 12c0 2.12.55 4.18 1.6 6L0 24l6.16-1.6A11.95 11.95 0 0 0 12.02 24h.01C18.64 24 24 18.63 24 12c0-3.2-1.24-6.21-3.48-8.52ZM12.03 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.66.95.98-3.57-.24-.37A9.86 9.86 0 0 1 2.2 12c0-5.43 4.42-9.85 9.84-9.85 2.63 0 5.1 1.03 6.96 2.9A9.78 9.78 0 0 1 21.82 12c0 5.43-4.4 9.8-9.79 9.8Zm5.39-7.35c-.29-.15-1.73-.86-2-.96-.27-.1-.47-.15-.66.15-.2.3-.76.96-.93 1.15-.17.2-.34.22-.64.08-.29-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.03-.17-.3-.02-.46.13-.61.13-.13.3-.34.44-.52.15-.17.2-.3.3-.49.1-.2.05-.37-.03-.52-.07-.15-.66-1.59-.9-2.18-.24-.58-.48-.5-.66-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.73-.71 1.98-1.39.24-.69.24-1.28.17-1.4-.08-.12-.27-.2-.57-.35Z" />
  </svg>
);

const XIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
    <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
  </svg>
);

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
    <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5a4.25 4.25 0 0 0 4.25-4.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5Zm4.25 4a5.25 5.25 0 1 1 0 10.5 5.25 5.25 0 0 1 0-10.5Zm0 1.5a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5Zm5.2-3.55a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z" />
  </svg>
);

export const ShareActivityButton = ({
  activityId,
  title,
  compact = false,
  className = '',
}: ShareActivityButtonProps) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(''), 2500);
    return () => window.clearTimeout(timer);
  }, [note]);

  const url = buildShareUrl(activityId);
  const text = buildShareText(title);
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);
  const encodedWhatsApp = encodeURIComponent(`${text}\n${url}`);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setNote('');
      return true;
    } catch {
      // Fallback for older browsers / non-secure contexts.
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      return true;
    }
  };

  const openWindow = (shareUrl: string) => {
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
    setOpen(false);
  };

  const handleWhatsApp = () => openWindow(`https://wa.me/?text=${encodedWhatsApp}`);
  const handleX = () =>
    openWindow(`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`);
  const handleFacebook = () =>
    openWindow(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`);

  const handleInstagram = () => {
    // Instagram has no web endpoint for sharing an arbitrary link. Copy the
    // link and open Instagram so the user can paste it in a DM/story caption.
    // Open the window synchronously so popup blockers keep the user gesture.
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    void copyLink().then(() => setNote('Link copied. Paste it on Instagram.'));
  };

  const options = [
    {
      key: 'copy',
      label: copied ? 'Link copied!' : 'Copy link',
      icon: copied ? <Check size={20} /> : <Copy size={20} />,
      onClick: () => void copyLink(),
      className: 'text-[var(--text)] bg-[var(--bg)] hover:bg-[var(--accent-light)]',
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      icon: <WhatsAppIcon />,
      onClick: handleWhatsApp,
      className: 'text-[#25D366] bg-[#25D366]/10 hover:bg-[#25D366]/20',
    },
    {
      key: 'x',
      label: 'X',
      icon: <XIcon />,
      onClick: handleX,
      className: 'text-[var(--text)] bg-[var(--bg)] hover:bg-[var(--accent-light)]',
    },
    {
      key: 'facebook',
      label: 'Facebook',
      icon: <FacebookIcon />,
      onClick: handleFacebook,
      className: 'text-[#1877F2] bg-[#1877F2]/10 hover:bg-[#1877F2]/20',
    },
    {
      key: 'instagram',
      label: 'Instagram',
      icon: <InstagramIcon />,
      onClick: handleInstagram,
      className: 'text-[#E4405F] bg-[#E4405F]/10 hover:bg-[#E4405F]/20',
    },
  ];

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={`Share ${title}`}
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className={
          compact
            ? 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--accent-light)] hover:text-[var(--accent)]'
            : 'inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--accent-light)]'
        }
      >
        <Share2 size={compact ? 18 : 16} />
        {!compact && <span>Share</span>}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full z-30 mt-2 w-72 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 shadow-lg"
          onClick={(event) => event.stopPropagation()}
        >
          <p className="mb-3 text-sm font-medium text-[var(--text)]">Share this activity</p>
          <div className="grid grid-cols-5 gap-2">
            {options.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={option.onClick}
                className="flex flex-col items-center gap-1.5 rounded-lg p-1 text-center"
                title={option.label}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${option.className}`}
                >
                  {option.icon}
                </span>
                <span className="text-[10px] leading-tight text-[var(--text-secondary)]">
                  {option.label === 'Link copied!' ? 'Copied!' : option.label}
                </span>
              </button>
            ))}
          </div>
          {note && <p className="mt-3 text-xs text-[var(--text-secondary)]">{note}</p>}
        </div>
      )}
    </div>
  );
};
