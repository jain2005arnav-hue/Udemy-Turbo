export interface BannersProps {
  statusMsg: string;
  errorMsg: string;
}

export function Banners({ statusMsg, errorMsg }: BannersProps) {
  const hasStatus = statusMsg.length > 0;
  const hasError = errorMsg.length > 0;
  const hasVisible = hasStatus || hasError;

  return (
    <footer className={hasVisible ? 'banners has-visible' : 'banners'}>
      <div
        className="banner banner-status"
        id="statusMsg"
        role="status"
        aria-live="polite"
        hidden={!hasStatus}
      >
        {statusMsg}
      </div>
      <div
        className="banner banner-error"
        id="errorMsg"
        role="alert"
        hidden={!hasError}
      >
        {errorMsg}
      </div>
    </footer>
  );
}
