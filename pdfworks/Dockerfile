FROM node:20-alpine

WORKDIR /app

# Install dependencies first (layer-cached until package.json changes)
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

RUN npm run build

ENV PORT=10000
EXPOSE 10000
CMD ["npm", "start"]
