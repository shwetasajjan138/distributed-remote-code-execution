<#
.SYNOPSIS
    Automated Windows PowerShell runner for Distributed Remote Code Execution & Evaluation System.

.DESCRIPTION
    Supports running both:
    1. Full distributed Docker stack (FastAPI + PostgreSQL + RabbitMQ + Celery Workers + Redis + Prometheus + Grafana)
    2. Local Full-Stack development mode (Node.js/Express + React/Vite + Subprocess Sandbox)
#>

[CmdletBinding()]
param(
    [ValidateSet("docker", "local", "test", "build")]
    [string]$Mode = "local"
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host "`n[STEP] $Message" -ForegroundColor Cyan
}

function Write-Success {
    param([string]$Message)
    Write-Host "[SUCCESS] $Message" -ForegroundColor Green
}

function Write-Warn {
    param([string]$Message)
    Write-Host "[WARN] $Message" -ForegroundColor Yellow
}

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host "   DISTRIBUTED REMOTE CODE EXECUTION & EVALUATION SYSTEM        " -ForegroundColor Green
Write-Host "   Windows PowerShell Setup & Execution Engine                   " -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

# Ensure .env exists
if (-not (Test-Path ".env")) {
    if (Test-Path ".env.example") {
        Write-Step "Creating .env configuration from .env.example..."
        Copy-Item ".env.example" ".env"
        Write-Success ".env initialized successfully."
    }
}

switch ($Mode) {
    "local" {
        Write-Step "Checking Node.js prerequisites..."
        if (-not (Get-Command "node" -ErrorAction SilentlyContinue)) {
            Write-Error "Node.js is not installed or not in PATH. Please install Node.js v18+ from https://nodejs.org."
        }
        $nodeVersion = node --version
        Write-Success "Found Node.js version $nodeVersion"

        Write-Step "Checking Python prerequisites..."
        if (Get-Command "python" -ErrorAction SilentlyContinue) {
            $pyVersion = python --version
            Write-Success "Found Python: $pyVersion"
        } elseif (Get-Command "py" -ErrorAction SilentlyContinue) {
            $pyVersion = py --version
            Write-Success "Found Python Launcher: $pyVersion"
        } else {
            Write-Warn "Python not found in PATH. Python evaluations will run via fallback interpreters."
        }

        Write-Step "Checking C++ and Java compilers..."
        if (Get-Command "g++" -ErrorAction SilentlyContinue) {
            Write-Success "g++ compiler detected: $((g++ --version)[0])"
        } else {
            Write-Warn "g++ not found in PATH. C++ submissions will require Docker or MinGW/MSYS2."
        }
        if (Get-Command "javac" -ErrorAction SilentlyContinue) {
            Write-Success "Java compiler detected: $((javac --version)[0])"
        } else {
            Write-Warn "javac not found in PATH. Java submissions will require Docker or JDK."
        }

        Write-Step "Installing npm dependencies..."
        npm install

        Write-Step "Starting Full-Stack Hybrid Dev Server on http://localhost:3000..."
        Write-Host "Features available:" -ForegroundColor White
        Write-Host "  - React + TypeScript + Monaco Code Editor UI" -ForegroundColor Gray
        Write-Host "  - True Subprocess Sandbox (AC, WA, TLE, RE, CE distinctions)" -ForegroundColor Gray
        Write-Host "  - Automatic fallback or live forward to FastAPI when running" -ForegroundColor Gray
        Write-Host "  - ZIP Export and System Telemetry APIs" -ForegroundColor Gray
        Write-Host "`nPress Ctrl+C to stop the server at any time.`n" -ForegroundColor Yellow

        npm run dev
    }

    "docker" {
        Write-Step "Checking Docker Engine status..."
        if (-not (Get-Command "docker" -ErrorAction SilentlyContinue)) {
            Write-Error "Docker Desktop is not installed or not in PATH. Please install Docker Desktop for Windows."
        }
        docker info | Out-Null
        Write-Success "Docker engine is running."

        Write-Step "Building and launching distributed multi-container cluster..."
        Write-Host "Services starting:" -ForegroundColor White
        Write-Host "  - PostgreSQL: port 5432" -ForegroundColor Gray
        Write-Host "  - RabbitMQ: port 5672 (Management on 15672)" -ForegroundColor Gray
        Write-Host "  - Redis: port 6379" -ForegroundColor Gray
        Write-Host "  - FastAPI REST API: http://localhost:8000" -ForegroundColor Gray
        Write-Host "  - Celery Worker Cluster (pre-warmed sandboxes)" -ForegroundColor Gray
        Write-Host "  - Dynamic Autoscaler Daemon" -ForegroundColor Gray
        Write-Host "  - Prometheus (9090) & Grafana (3001)" -ForegroundColor Gray

        docker compose up --build
    }

    "test" {
        Write-Step "Executing Evaluation Engine regression test suite..."
        if (Get-Command "python" -ErrorAction SilentlyContinue) {
            python -m unittest tests/test_evaluation_engine.py
        } elseif (Get-Command "py" -ErrorAction SilentlyContinue) {
            py -m unittest tests/test_evaluation_engine.py
        } else {
            Write-Error "Python is required to run the test suite."
        }
    }

    "build" {
        Write-Step "Validating TypeScript types and building frontend bundle..."
        npm run build
        Write-Success "Frontend production bundle built in ./dist"
    }
}
