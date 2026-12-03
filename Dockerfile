FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pil gosu && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY public ./public
COPY src ./src
COPY scripts ./scripts
COPY tests/logo.test.cjs ./tests/logo.test.cjs
COPY tsconfig.json server.cjs admin.cjs optimize.py entrypoint.sh ./
RUN npm run build && npm run test:logo && rm -rf node_modules
RUN mkdir -p /data && chown -R node:node /app /data && chmod +x /app/entrypoint.sh
ENV HOST=0.0.0.0 PORT=3000 DATA_DIR=/data NODE_ENV=production SECURE_COOKIE=1
EXPOSE 3000
ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["node","server.cjs"]
