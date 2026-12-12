#!/usr/bin/env python3
"""Create and verify a private PostgreSQL custom archive in Cloudflare R2."""
import hashlib
import os
import subprocess
import tempfile
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

import boto3
from botocore.config import Config


def required(name):
    value = os.environ.get(name, '').strip()
    if not value:
        raise ValueError(f'Missing required environment variable: {name}')
    return value


def pg_environment(url):
    parsed = urlsplit(url)
    if parsed.scheme not in ('postgres', 'postgresql') or not parsed.hostname or not parsed.path.lstrip('/'):
        raise ValueError('DATABASE_URL must be a PostgreSQL connection URL')
    env = dict(os.environ)
    env.update(PGHOST=parsed.hostname, PGPORT=str(parsed.port or 5432),
               PGDATABASE=unquote(parsed.path.lstrip('/')), PGCONNECT_TIMEOUT='15')
    if parsed.username is not None:
        env['PGUSER'] = unquote(parsed.username)
    if parsed.password is not None:
        env['PGPASSWORD'] = unquote(parsed.password)
    options = parse_qs(parsed.query)
    if options.get('sslmode'):
        env['PGSSLMODE'] = options['sslmode'][-1]
    return env


def main():
    database_url = required('DATABASE_URL')
    account_id = required('R2_ACCOUNT_ID')
    bucket = required('R2_BACKUP_BUCKET')
    access_key = required('R2_ACCESS_KEY_ID')
    secret_key = required('R2_SECRET_ACCESS_KEY')
    s3 = boto3.client('s3', endpoint_url=f'https://{account_id}.r2.cloudflarestorage.com',
                      region_name='auto', aws_access_key_id=access_key,
                      aws_secret_access_key=secret_key,
                      config=Config(signature_version='s3v4', retries={'max_attempts': 5}))
    timestamp = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H-%M-%SZ')
    key = f'postgres/{timestamp}-{uuid.uuid4().hex}.dump'

    with tempfile.TemporaryDirectory(prefix='wishwind-backup-') as directory:
        archive = Path(directory) / 'database.dump'
        env = pg_environment(database_url)
        subprocess.run(['pg_dump', '--format=custom', '--no-owner', '--no-acl',
                        '--file', str(archive)], env=env, check=True)
        subprocess.run(['pg_restore', '--list', str(archive)], stdout=subprocess.DEVNULL, check=True)
        size = archive.stat().st_size
        if size == 0:
            raise RuntimeError('PostgreSQL archive is empty')
        with archive.open('rb') as source:
            digest = hashlib.file_digest(source, 'sha256').hexdigest()
        s3.upload_file(str(archive), bucket, key,
                       ExtraArgs={'ContentType': 'application/octet-stream', 'Metadata': {'sha256': digest}})
        uploaded = s3.head_object(Bucket=bucket, Key=key)
        if uploaded['ContentLength'] != size or uploaded.get('Metadata', {}).get('sha256') != digest:
            raise RuntimeError('Uploaded backup metadata or size does not match')
        body = s3.get_object(Bucket=bucket, Key=key)['Body']
        remote_hash = hashlib.sha256()
        try:
            for chunk in body.iter_chunks(chunk_size=1024 * 1024):
                remote_hash.update(chunk)
        finally:
            body.close()
        if remote_hash.hexdigest() != digest:
            raise RuntimeError('Downloaded backup checksum does not match')
        print(f'Backup uploaded and checked: {key}; bytes={size}; sha256={digest}', flush=True)


if __name__ == '__main__':
    main()
