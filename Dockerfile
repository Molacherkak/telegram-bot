FROM python:3.10-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DEBIAN_FRONTEND=noninteractive

# Install system dependencies including FFmpeg and ca-certificates
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy project files
COPY app/ ./app/
COPY .env.example .

# Create directories for persistent data and temporary downloads
RUN mkdir -p /app/downloads /app/data

# Run unprivileged user for security
RUN useradd -m -u 1000 appuser && \
    chown -R appuser:appuser /app
USER appuser

# Healthcheck to ensure Python process is responsive
HEALTHCHECK --interval=60s --timeout=10s --retries=3 \
    CMD python3 -c "import app.config; print('OK')" || exit 1

# Start the bot
CMD ["python", "-m", "app.main"]
