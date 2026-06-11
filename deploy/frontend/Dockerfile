FROM node:22-alpine AS builder

WORKDIR /build

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build -- --configuration production

FROM nginx:1.27-alpine AS runtime

RUN addgroup -S tsx && adduser -S tsx -G tsx

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=builder /build/dist /usr/share/nginx/html

RUN chown -R tsx:tsx /usr/share/nginx/html /var/cache/nginx /var/run && \
    chmod -R g+w /var/cache/nginx /var/run

USER tsx

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
    CMD wget -qO- http://localhost:80/ || exit 1

ENTRYPOINT ["nginx", "-g", "daemon off;"]
