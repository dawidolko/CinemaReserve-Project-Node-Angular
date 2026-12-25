#!/usr/bin/env bash
# init-env.sh: makes the settings of the container once, on the server, as root. It copies deploy/demo.env.example to
# DEMO_ENV (default /etc/demos/cinema.env) with a new JWT_SECRET and a new administrator password, readable by root
# only. It prints no value. An existing file is never replaced, so the script can run again.
# Usage: sudo deploy/init-env.sh
set -euo pipefail
umask 077

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
file="${DEMO_ENV:-/etc/demos/cinema.env}"

if [ -e "$file" ]; then
  echo "init-env.sh: $file is already there, nothing changed"
  exit 0
fi

mkdir -p "$(dirname "$file")"
secret="$(openssl rand -hex 32)"
password="$(openssl rand -hex 24)"
while IFS= read -r line || [ -n "$line" ]; do
  case "$line" in
    JWT_SECRET=) printf 'JWT_SECRET=%s\n' "$secret" ;;
    DEMO_ADMIN_PASSWORD=) printf 'DEMO_ADMIN_PASSWORD=%s\n' "$password" ;;
    *) printf '%s\n' "$line" ;;
  esac
done < "$here/demo.env.example" > "$file.new"

chmod 0600 "$file.new"
mv "$file.new" "$file"
echo "init-env.sh: wrote $file"
