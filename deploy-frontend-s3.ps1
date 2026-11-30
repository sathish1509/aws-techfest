# Deploy Mission Control Frontend to AWS S3 & CloudFront
# Usage: .\deploy-frontend-s3.ps1

$ErrorActionPreference = "Stop"
$ACCOUNT_ID = "334296258288"
$REGION = "us-east-1"
$BUCKET_NAME = "mission-control-web-$ACCOUNT_ID"

Write-Host "==> 1. Building Production Frontend..." -ForegroundColor Cyan
Set-Location -Path "$PSScriptRoot\frontend"
npm run build

Write-Host "==> 2. Ensuring S3 Static Website Bucket Exists ($BUCKET_NAME)..." -ForegroundColor Cyan
try {
    aws s3api head-bucket --bucket $BUCKET_NAME --region $REGION 2>$null
    Write-Host "Bucket already exists." -ForegroundColor Green
} catch {
    Write-Host "Creating bucket $BUCKET_NAME..." -ForegroundColor Yellow
    aws s3 mb "s3://$BUCKET_NAME" --region $REGION
    aws s3 website "s3://$BUCKET_NAME" --index-document index.html --error-document index.html
    
    # Configure public read policy
    aws s3api put-public-access-block --bucket $BUCKET_NAME --public-access-block-configuration "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"
    
    $policy = @"
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::$BUCKET_NAME/*"
        }
    ]
}
"@
    Set-Content -Path "$PSScriptRoot\s3_policy.json" -Value $policy
    aws s3api put-bucket-policy --bucket $BUCKET_NAME --policy file://"$PSScriptRoot\s3_policy.json"
    Remove-Item -Path "$PSScriptRoot\s3_policy.json" -Force
}

Write-Host "==> 3. Uploading Frontend Assets to s3://$BUCKET_NAME/..." -ForegroundColor Cyan
aws s3 sync "$PSScriptRoot\frontend\dist" "s3://$BUCKET_NAME/" --delete

$URL = "http://$BUCKET_NAME.s3-website-$REGION.amazonaws.com"
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " SUCCESS! Mission Control Frontend is deployed on AWS S3:" -ForegroundColor Green
Write-Host " $URL" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Green
Set-Location -Path $PSScriptRoot

