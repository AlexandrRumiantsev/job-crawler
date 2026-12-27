#!/bin/sh
set -e

# Порядок: инфраструктура первой (сеть создаётся здесь), потом приложения.
docker compose down
docker compose up -d postgres zookeeper kafka

# Дать DNS устаканиться и postgres пройти healthcheck
sleep 15

docker compose up -d nest-service laravel-fpm laravel-app frontend

echo "---"
echo "Checking postgres IP vs nest DNS resolution:"
PG_IP=$(docker compose exec postgres sh -c 'hostname -i')
NEST_PG=$(docker compose exec nest-service sh -c 'getent hosts postgres | awk "{print \$1}"')
echo "postgres IP: $PG_IP"
echo "nest sees postgres at: $NEST_PG"
if [ "$PG_IP" = "$NEST_PG" ]; then
    echo "OK: addresses match"
else
    echo "MISMATCH: still a network/DNS race"
fi
echo "---"
docker compose logs nest-service --tail 15