FROM eclipse-temurin:21-jdk
RUN userdel -r ubuntu || true
RUN useradd -m -u 1000 judgeuser
WORKDIR /sandbox
RUN chown -R judgeuser:judgeuser /sandbox
USER judgeuser
CMD ["java", "-cp", "/tmp", "Solution"]