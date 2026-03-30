# Day Tracker - Railway Deployment Script
# Just run: .\deploy.ps1

Write-Host "=== Day Tracker Deployment ===" -ForegroundColor Cyan

# Step 1: Login
Write-Host "`n[1/4] Logging into Railway..." -ForegroundColor Yellow
railway login --browserless

# Step 2: Initialize project
Write-Host "`n[2/4] Creating Railway project..." -ForegroundColor Yellow
railway init --name day-tracker

# Step 3: Add volume for SQLite persistence
Write-Host "`n[3/4] Adding persistent storage..." -ForegroundColor Yellow
railway volume add --mount-path /data
railway variables set RAILWAY_VOLUME_MOUNT_PATH=/data

# Step 4: Deploy
Write-Host "`n[4/4] Deploying..." -ForegroundColor Yellow
railway up --detach

Write-Host "`n=== Getting your URL ===" -ForegroundColor Cyan
railway domain

Write-Host "`nDone! Your app is live at the URL above." -ForegroundColor Green
