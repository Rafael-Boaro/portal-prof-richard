FROM php:8.3-alpine

RUN docker-php-ext-install pdo_mysql \
 && printf "upload_max_filesize = 50M\npost_max_size = 55M\nmemory_limit = 256M\n" > /usr/local/etc/php/conf.d/portal.ini

WORKDIR /app

EXPOSE 8000

CMD ["php", "-S", "0.0.0.0:8000", "-t", "public/", "public/index.php"]
