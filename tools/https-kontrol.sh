#!/usr/bin/env bash
# Run after changing GitHub Pages → Enforce HTTPS. Read-only.
set -euo pipefail
failed=0
for origin in http://geylanikaragenc.com http://www.geylanikaragenc.com https://www.geylanikaragenc.com https://geylanikaragenc.com; do
  for route in / /cv/; do
    url="$origin$route"
    expect="https://geylanikaragenc.com$route"
    first="$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' "$url")"
    final="$(curl -sS -L --max-redirs 4 --max-time 20 -o /dev/null -w '%{http_code} %{url_effective}' "$url")"
    if [[ "$final" != "200 $expect" ]] || { [[ "$url" != "$expect" ]] && [[ ! "$first" =~ ^30[1278]$ ]]; }; then
      printf 'HATA: %s (ilk durum %s, son %s)\n' "$url" "$first" "$final" >&2
      failed=1
    else
      printf 'OK: %s → %s\n' "$url" "$expect"
    fi
  done
done
exit "$failed"
