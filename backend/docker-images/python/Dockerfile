FROM python:3.13-slim

WORKDIR /app

# skrypt uruchamiajacy (kompilacja + wykonanie w jednym procesie)
COPY run.py /opt/run.py
RUN chmod 644 /opt/run.py

RUN useradd -m runner
USER runner