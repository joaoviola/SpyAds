# O site inteiro, com o navegador que captura as páginas. Serve a Cloudflare e qualquer casa que aceite Docker.
FROM node:22-bookworm-slim AS obra
WORKDIR /site
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-liberation fonts-noto-color-emoji ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /site
ENV NODE_ENV=production CHROME=/usr/bin/chromium PORT=3000 HOSTNAME=0.0.0.0
COPY --from=obra --chown=node:node /site/node_modules ./node_modules
COPY --from=obra --chown=node:node /site/.next ./.next
COPY --from=obra --chown=node:node /site/public ./public
COPY --from=obra --chown=node:node /site/package.json /site/next.config.ts ./
USER node
EXPOSE 3000
CMD ["node_modules/.bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]
