FROM php:8.5-fpm-alpine AS builder

RUN apk add --no-cache unzip git nodejs npm
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /var/www/html
COPY composer.json composer.lock* ./
RUN composer install --no-dev --optimize-autoloader --no-scripts
COPY . .
RUN chown -R www-data:www-data storage bootstrap/cache \
    && chmod -R 775 storage bootstrap/cache

FROM php:8.5-fpm-alpine AS production

# Расширения собираются ЗДЕСЬ, один раз, вместе с runtime-библиотеками
RUN apk add --no-cache \
        libzip-dev libpq-dev libpng-dev libjpeg-turbo-dev freetype-dev zlib-dev \
        libzip libpq libpng libjpeg-turbo freetype zlib \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) pdo pdo_pgsql zip gd pcntl exif \
    && apk del --no-cache libzip-dev libpq-dev libpng-dev libjpeg-turbo-dev freetype-dev zlib-dev

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /var/www/html
COPY --from=builder --chown=www-data:www-data /var/www/html .

COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

USER www-data
EXPOSE 9000
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["php-fpm"]