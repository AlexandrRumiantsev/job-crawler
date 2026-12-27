#!/bin/sh
set -e
if [ -z "$(ls -A /var/www/html)" ]; then
  cp -r /app/. /var/www/html/
  chown -R www-data:www-data /var/www/html
fi
exec "$@"