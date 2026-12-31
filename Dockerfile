FROM node:22-slim

WORKDIR /app

# Install dependencies first for better Docker layer caching
COPY package.json ./
RUN npm install

# Copy application source and build the production Vite bundle (dist/)
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV SEQUENT_OPEN_TESTING=true

EXPOSE 8080

CMD ["npm", "start"]
