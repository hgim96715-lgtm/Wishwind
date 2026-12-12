import importlib.util
import io
import os
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('backup', Path(__file__).with_name('backup.py'))
backup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(backup)


class Body:
    def __init__(self, data): self.data = data
    def iter_chunks(self, chunk_size): yield self.data
    def close(self): pass


class FakeS3:
    def upload_file(self, filename, bucket, key, ExtraArgs):
        self.data = Path(filename).read_bytes()
        self.metadata = ExtraArgs['Metadata']
    def head_object(self, Bucket, Key):
        return {'ContentLength': len(self.data), 'Metadata': self.metadata}
    def get_object(self, Bucket, Key): return {'Body': Body(self.data)}


class BackupTest(unittest.TestCase):
    def setUp(self):
        self.env = {'DATABASE_URL': 'postgresql://user:pass@db/test', 'R2_ACCOUNT_ID': 'account',
                    'R2_BACKUP_BUCKET': 'private-backup', 'R2_ACCESS_KEY_ID': 'key',
                    'R2_SECRET_ACCESS_KEY': 'secret'}

    def run_backup(self, s3):
        def run(command, **kwargs):
            if command[0] == 'pg_dump':
                Path(command[command.index('--file') + 1]).write_bytes(b'backup-content')
        with patch.dict(os.environ, self.env, clear=True), patch.object(backup.boto3, 'client', return_value=s3), \
             patch.object(backup.subprocess, 'run', side_effect=run), patch('sys.stdout', new_callable=io.StringIO):
            backup.main()

    def test_upload_is_read_back_and_verified(self):
        self.run_backup(FakeS3())

    def test_rejects_corrupt_download(self):
        class CorruptS3(FakeS3):
            def get_object(self, Bucket, Key): return {'Body': Body(b'corrupted')}
        with self.assertRaisesRegex(RuntimeError, 'checksum'):
            self.run_backup(CorruptS3())

    def test_missing_config_fails_before_upload(self):
        with patch.dict(os.environ, {}, clear=True), self.assertRaisesRegex(ValueError, 'DATABASE_URL'):
            backup.main()

    def test_connection_url_sets_postgres_host_and_credentials(self):
        env = backup.pg_environment('postgresql://user:p%40ss@postgres.railway.internal:5432/railway?sslmode=require')
        self.assertEqual(env['PGHOST'], 'postgres.railway.internal')
        self.assertEqual(env['PGDATABASE'], 'railway')
        self.assertEqual(env['PGPASSWORD'], 'p@ss')
        self.assertEqual(env['PGSSLMODE'], 'require')


if __name__ == '__main__': unittest.main()
