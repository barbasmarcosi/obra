FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pil gosu && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY public ./public
COPY server.cjs admin.cjs optimize.py package.json entrypoint.sh ./
RUN mkdir -p /data && chown -R node:node /app /data && chmod +x /app/entrypoint.sh
ENV HOST=0.0.0.0 PORT=3000 DATA_DIR=/data NODE_ENV=production SECURE_COOKIE=1
EXPOSE 3000
ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["node","server.cjs"]
