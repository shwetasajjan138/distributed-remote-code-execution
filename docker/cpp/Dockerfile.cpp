FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends g++ && rm -rf /var/lib/apt/lists/*
RUN useradd -m -u 1000 judgeuser
WORKDIR /sandbox
RUN chown -R judgeuser:judgeuser /sandbox
USER judgeuser
CMD ["/tmp/solution_binary"]
