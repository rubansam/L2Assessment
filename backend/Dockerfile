# Backend Dockerfile
FROM node:18-alpine

# Install OpenSSL and other required dependencies for Prisma
RUN apk add --no-cache openssl openssl-dev

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including dev dependencies for development)
RUN npm ci --include=dev

# Copy source code
COPY . .

# Generate Prisma client with correct binary targets
RUN npx prisma generate


# Expose port
EXPOSE 5000

# Start the application with database setup and seeding
CMD ["npm", "run", "start"] 