# Deploy Mission Control Backend to AWS App Runner
# AWS App Runner builds and deploys containerized FastAPI apps automatically with a public HTTPS URL.
# Usage: .\deploy-backend-apprunner.ps1

$ErrorActionPreference = "Stop"
$ACCOUNT_ID = "334296258288"
$REGION = "us-east-1"
$REPO_NAME = "mission-control-backend"
$SERVICE_NAME = "mission-control-api"

Write-Host "==> 1. Ensuring AWS ECR Repository exists ($REPO_NAME)..." -ForegroundColor Cyan
aws ecr describe-repositories --repository-names $REPO_NAME --region $REGION 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Creating ECR repository..." -ForegroundColor Yellow
    aws ecr create-repository --repository-name $REPO_NAME --region $REGION
}

$ECR_URI = "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$REPO_NAME"

Write-Host "==> 2. Logging into AWS ECR..." -ForegroundColor Cyan
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com"

Write-Host "==> 3. Building and Pushing Docker Image..." -ForegroundColor Cyan
docker build -t "$REPO_NAME:latest" "$PSScriptRoot\backend"
docker tag "$REPO_NAME:latest" "$ECR_URI:latest"
docker push "$ECR_URI:latest"

Write-Host "==========================================================" -ForegroundColor Green
Write-Host " Backend Docker Image Pushed to ECR:" -ForegroundColor Green
Write-Host " $ECR_URI:latest" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "You can now connect this image to AWS App Runner or AWS ECS Fargate for 1-click serverless deployment." -ForegroundColor Cyan

