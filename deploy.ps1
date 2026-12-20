# Ganga Hospital HQMS - Docker Deployment Script
# This script builds and pushes your project to Docker Hub from Windows.

$username = Read-Host -Prompt 'Enter your Docker Hub Username'
$tag = Read-Host -Prompt 'Enter version tag (default: latest)'
if ([string]::IsNullOrWhiteSpace($tag)) { $tag = "latest" }

Write-Host "`n--- Logging in to Docker Hub ---" -ForegroundColor Cyan
docker login

Write-Host "`n--- Building Backend Image: $username/hqms-backend:$tag ---" -ForegroundColor Cyan
docker build -t "$username/hqms-backend:$tag" ./backend

Write-Host "`n--- Building Frontend Image: $username/hqms-frontend:$tag ---" -ForegroundColor Cyan
docker build -t "$username/hqms-frontend:$tag" ./frontend

Write-Host "`n--- Pushing Backend Image ---" -ForegroundColor Cyan
docker push "$username/hqms-backend:$tag"

Write-Host "`n--- Pushing Frontend Image ---" -ForegroundColor Cyan
docker push "$username/hqms-frontend:$tag"

Write-Host "`nSuccessfully pushed images to Docker Hub!" -ForegroundColor Green
Write-Host "You can now view them at: https://hub.docker.com/u/$username" -ForegroundColor Gray
Pause
