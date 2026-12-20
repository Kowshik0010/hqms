# Docker Hub Push Guide

Follow these steps to build, tag, and push your images to Docker Hub so they are visible on your profile and accessible from anywhere.

## 1. Login to Docker Hub
Open your terminal and run:
```bash
docker login
```
Enter your Docker Hub username and password when prompted.

## 2. Build and Tag the Backend Image
Navigate to the root project directory and run:
```bash
# Replace <your-username> with your actual Docker Hub username
docker build -t <your-username>/hqms-backend:v1 ./backend
```

## 3. Build and Tag the Frontend Image
```bash
# Replace <your-username> with your actual Docker Hub username
docker build -t <your-username>/hqms-frontend:v1 ./frontend
```

## 4. Push to Docker Hub
```bash
# Push Backend
docker push <your-username>/hqms-backend:v1

# Push Frontend
docker push <your-username>/hqms-frontend:v1
```

## 5. View in Docker Hub
1. Navigate to [hub.docker.com](https://hub.docker.com).
2. Log in.
3. You will see `hqms-backend` and `hqms-frontend` under your **Repositories**.

## 6. How to Run Anywhere
Once pushed, you can run the whole stack on another machine just by having the `docker-compose.yml` file and running:
```bash
docker-compose up -d
```
*(Note: You will need to update the `image:` property in `docker-compose.yml` to use `<your-username>/hqms-...` instead of `build:` if you want to pull directly without source code)*.
