FROM node:24-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --no-audit --no-fund

COPY . .
ARG PUBLIC_ASR_API_URL=https://api-kothaboli.navojatralabs.com
ENV PUBLIC_ASR_API_URL=$PUBLIC_ASR_API_URL
RUN NODE_OPTIONS="--max-old-space-size=1536" npm run build

FROM nginx:1.27-alpine AS runtime
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
