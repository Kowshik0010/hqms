# Step 1: Build Stage
FROM node:20-slim AS build

# Set working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Pass environment variables for the build
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

# Copy source code and build the project
COPY . .
RUN npm run build

# Step 2: Production Stage
FROM nginx:stable-alpine

# Copy the built assets to Nginx html directory
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port (standard HTTP)
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
