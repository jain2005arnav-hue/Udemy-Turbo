# Security Policy

## Security Posture

**Udemy Turbo Speed** is designed to run with minimal privilege and zero external network access:

- **No network requests:** Contains no `fetch`, `XMLHttpRequest`, WebSocket, analytics, telemetry, or third-party scripts.
- **No secrets or credentials:** Does not use API keys, tokens, cookies, or authentication.
- **Strict host scope:** Only runs on `*://*.udemy.com/*` (`http:` / `https:`) with exact hostname validation.
- **Safe DOM & CSP practices:** Zero inline scripts, zero inline event handlers, zero `eval` / `new Function`, and zero `innerHTML` usage. All CSS values injected from storage are clamped and allowlist-validated.
- **Minimal permissions:** `storage`, `activeTab`, and `scripting` only.

## Reporting a Vulnerability

If you discover a security or privacy issue in this extension, please open a private security advisory on GitHub (via the repository's **Security → Advisories** tab) or contact the repository owner directly rather than posting exploit details publicly.

Include the extension version, browser name/version (Chrome, Edge, Brave, Opera, Opera GX, Vivaldi, Arc, Firefox, or Firefox forks), and clear steps to reproduce.
