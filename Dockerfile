FROM node:22-bookworm-slim AS runtime-base
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pil gosu ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
FROM runtime-base AS build
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY public ./public
COPY src ./src
COPY scripts ./scripts
COPY tests/*.test.cjs tests/browser-direction.cjs tests/audit.cjs ./tests/
COPY tsconfig.json server.cjs export.cjs admin.cjs optimize.py entrypoint.sh ./
RUN python3 scripts/demo-images.py
RUN npm run build && npm run test:unit
RUN apt-get update && apt-get install -y --no-install-recommends chromium && rm -rf /var/lib/apt/lists/*
RUN npm run test:browser && npm run test:audit && rm -rf node_modules
FROM runtime-base
COPY --from=build /app /app
RUN mkdir -p /data && chown -R node:node /app /data && chmod +x /app/entrypoint.sh
ENV HOST=0.0.0.0 PORT=3000 DATA_DIR=/data NODE_ENV=production SECURE_COOKIE=1
EXPOSE 3000
ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["node","server.cjs"]
