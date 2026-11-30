# Stage 1: build
FROM golang:1.23-bookworm AS builder

WORKDIR /app

ENV GOPROXY=https://proxy.golang.org,direct

COPY go.mod ./
RUN go get github.com/lib/pq@latest && go mod tidy

COPY . .
RUN CGO_ENABLED=0 go build -o /job-crawler-api
