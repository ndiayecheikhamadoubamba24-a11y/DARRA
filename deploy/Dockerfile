# Site (React) et API (Laravel) dans une seule image, servis sur le port 8080.
FROM node:22-alpine AS site
WORKDIR /site
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
ARG SITE_URL
ENV VITE_SITE_URL=$SITE_URL
RUN npm run build

FROM dunglas/frankenphp:1-php8.3 AS app
RUN install-php-extensions pdo_pgsql gd zip intl opcache pcntl @composer
WORKDIR /app
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --prefer-dist
COPY backend/ ./
COPY deploy/php.ini /usr/local/etc/php/conf.d/zz-daara.ini
COPY deploy/Caddyfile.app /etc/caddy/Caddyfile
COPY deploy/demarrer.sh /usr/local/bin/demarrer
COPY --from=site /site/dist /srv/site
RUN mkdir -p storage/app/public storage/app/private storage/framework/cache/data storage/framework/sessions \
      storage/framework/views storage/logs bootstrap/cache /config/caddy /data/caddy \
 && composer dump-autoload --optimize --no-dev --no-interaction \
 && chmod +x /usr/local/bin/demarrer \
 && chown -R www-data:www-data storage bootstrap/cache /config /data
USER www-data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD curl -fsS http://127.0.0.1:8080/up || exit 1
ENTRYPOINT ["demarrer"]
CMD ["frankenphp", "run", "--config", "/etc/caddy/Caddyfile"]
