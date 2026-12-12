FROM postgres:18-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-boto3 \
    && rm -rf /var/lib/apt/lists/*

COPY backup.py /usr/local/bin/wishwind-db-backup
USER postgres
ENTRYPOINT ["python3", "/usr/local/bin/wishwind-db-backup"]
