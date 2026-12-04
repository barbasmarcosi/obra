FROM node:22-bookworm-slim AS runtime-base
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pil gosu ca-certificates ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
FROM runtime-base AS build
RUN apt-get update && apt-get install -y --no-install-recommends chromium postgresql && rm -rf /var/lib/apt/lists/*
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY public ./public
COPY src ./src
COPY scripts ./scripts
COPY tests/*.test.cjs tests/browser-direction.cjs tests/audit.cjs tests/quality-browser.cjs tests/random-browser.cjs ./tests/
COPY tsconfig.json server.cjs storage.cjs video.cjs billing.cjs export.cjs admin.cjs optimize.py entrypoint.sh ./
RUN python3 scripts/demo-images.py && python3 scripts/random-images.py
RUN npm run build && npm run test:unit
RUN npm run test:browser && npm run test:quality && node tests/random-browser.cjs && npm run test:audit
RUN pg_ctlcluster 15 main start && runuser -u postgres -- psql -v ON_ERROR_STOP=1 -c "CREATE ROLE obra_test LOGIN PASSWORD 'local_test_only'" && runuser -u postgres -- createdb -O obra_test obra_test && TEST_POSTGRES_URL=postgresql://obra_test:local_test_only@127.0.0.1:5432/obra_test node --test tests/persistence.test.cjs tests/billing.test.cjs && pg_ctlcluster 15 main stop
RUN npm prune --omit=dev --no-audit --no-fund
FROM runtime-base
COPY --from=build /app /app
RUN mkdir -p /data && chown -R node:node /app /data && chmod +x /app/entrypoint.sh
ENV HOST=0.0.0.0 PORT=3000 DATA_DIR=/data NODE_ENV=production SECURE_COOKIE=1
EXPOSE 3000
ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["node","server.cjs"]
