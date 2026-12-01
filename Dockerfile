FROM node:22-alpine
WORKDIR /usr/src/app

# Спочатку лише package*.json: шар із залежностями кешується між збірками
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

USER node
EXPOSE 8080
CMD ["node", "src/server.js"]
