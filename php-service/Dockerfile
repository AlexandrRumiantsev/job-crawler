FROM php:8.4-apache

RUN apt-get update && apt-get install -y libpq-dev && \
    docker-php-ext-install pdo_pgsql && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html

COPY public/ /var/www/html/public/

EXPOSE 80

CMD ["apache2-foreground"]
