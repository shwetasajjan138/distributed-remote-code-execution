# Base execution sandbox image for Python 3.11 submissions
FROM python:3.11-slim

# Create unprivileged runner user
RUN useradd -m -u 1000 judgeuser

WORKDIR /sandbox
RUN chown -R judgeuser:judgeuser /sandbox

USER judgeuser

CMD ["python3", "/tmp/solution.py"]
