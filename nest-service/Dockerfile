FROM node:24-alpine as builder
WORKDIR /app
COPY package*.json .
RUN npm install -g npm@12.2.3 && npm cache clean --force && npm install
COPY tsconfig.json ./
COPY nest-cli.json ./
COPY src ./src
RUN npm run build

FROM node:24-alpine
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package*.json .
EXPOSE 8081
CMD ["node", "dist/main.js"]