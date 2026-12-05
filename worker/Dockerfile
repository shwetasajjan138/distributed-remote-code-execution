FROM python:3.11-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends build-essential curl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY api/requirements.txt /tmp/api-requirements.txt
RUN pip install --no-cache-dir -r /tmp/api-requirements.txt
COPY worker/ /app/
COPY api/ /api/
CMD ["celery", "-A", "tasks.app", "worker", "--loglevel=info", "-Q", "submissions", "-c", "2"]
