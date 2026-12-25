"""Cloudflare R2 Storage Provider implementation using S3-compatible boto3."""

from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Callable, Optional

from app.config import settings
from app.logger import logger
from app.storage.base import StorageProvider

try:
    import boto3
    from botocore.client import Config
    from botocore.exceptions import ClientError
    from boto3.s3.transfer import TransferConfig
    BOTO3_AVAILABLE = True
except ImportError:
    BOTO3_AVAILABLE = False
    ClientError = Exception


class R2StorageProvider(StorageProvider):
    """
    Cloudflare R2 storage provider.
    R2 is S3-compatible, offers zero egress fees, and is ideal for intermediate
    storage of large files before passing them to Telegram.
    """

    def __init__(
        self,
        endpoint: Optional[str] = None,
        access_key: Optional[str] = None,
        secret_key: Optional[str] = None,
        bucket: Optional[str] = None,
        public_base_url: Optional[str] = None,
    ):
        self.endpoint = endpoint or settings.r2_endpoint
        self.access_key = access_key or settings.r2_access_key
        self.secret_key = secret_key or settings.r2_secret_key
        self.bucket = bucket or settings.r2_bucket
        self.public_base_url = (public_base_url or settings.r2_public_base_url).rstrip("/")
        self._client = None

    def _get_client(self):
        """Lazy-initializes S3 client for Cloudflare R2."""
        if not BOTO3_AVAILABLE:
            raise RuntimeError(
                "boto3 library is not installed. Please install requirements: pip install boto3"
            )

        if not self.endpoint or not self.access_key or not self.secret_key or not self.bucket:
            raise ValueError(
                "Cloudflare R2 configuration is incomplete. Please check R2_ENDPOINT, "
                "R2_ACCESS_KEY, R2_SECRET_KEY, and R2_BUCKET in your environment."
            )

        if self._client is None:
            self._client = boto3.client(
                "s3",
                endpoint_url=self.endpoint,
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                config=Config(
                    signature_version="s3v4",
                    retries={"max_attempts": 5, "mode": "standard"},
                ),
            )
        return self._client

    def upload_file(
        self,
        local_path: Path,
        object_key: str,
        content_type: Optional[str] = None,
        progress_callback: Optional[Callable[[int], None]] = None,
    ) -> str:
        """
        Uploads local file in chunks without reading 1GB into memory.
        Reports progress via progress_callback(bytes_amount).
        """
        client = self._get_client()

        # Keep memory usage minimal: 8MB chunk size, max 4 threads
        transfer_config = TransferConfig(
            multipart_threshold=8 * 1024 * 1024,
            max_concurrency=4,
            multipart_chunksize=8 * 1024 * 1024,
            use_threads=True,
        )

        extra_args = {}
        if content_type:
            extra_args["ContentType"] = content_type

        logger.info(f"Starting chunked R2 upload: {local_path.name} -> {self.bucket}/{object_key}")

        client.upload_file(
            Filename=str(local_path),
            Bucket=self.bucket,
            Key=object_key,
            Callback=progress_callback,
            Config=transfer_config,
            ExtraArgs=extra_args if extra_args else None,
        )

        logger.info(f"Successfully uploaded to R2: {object_key}")
        return self.get_file_url(object_key)

    def get_file_url(self, object_key: str, expires_in: int = 3600) -> str:
        """
        Returns a public URL if R2_PUBLIC_BASE_URL is configured,
        or generates a pre-signed download URL valid for `expires_in` seconds.
        """
        if self.public_base_url:
            return f"{self.public_base_url}/{object_key}"

        client = self._get_client()
        url = client.generate_presigned_url(
            ClientMethod="get_object",
            Params={"Bucket": self.bucket, "Key": object_key},
            ExpiresIn=expires_in,
        )
        return url

    def delete_file(self, object_key: str) -> bool:
        """Deletes an object from R2."""
        try:
            client = self._get_client()
            client.delete_object(Bucket=self.bucket, Key=object_key)
            logger.info(f"Deleted R2 object: {self.bucket}/{object_key}")
            return True
        except Exception as e:
            logger.warning(f"Failed to delete R2 object {object_key}: {e}")
            return False

    def file_exists(self, object_key: str) -> bool:
        """Checks if an object exists in R2."""
        try:
            client = self._get_client()
            client.head_object(Bucket=self.bucket, Key=object_key)
            return True
        except ClientError as e:
            if e.response.get("Error", {}).get("Code") == "404":
                return False
            logger.error(f"Error checking R2 object existence: {e}")
            return False
        except Exception:
            return False

    def cleanup_old_files(self, max_age_hours: int) -> int:
        """
        Scans R2 bucket for abandoned or failed files older than max_age_hours and deletes them.
        """
        deleted_count = 0
        try:
            client = self._get_client()
            paginator = client.get_paginator("list_objects_v2")
            cutoff_time = datetime.now(timezone.utc) - timedelta(hours=max_age_hours)

            for page in paginator.paginate(Bucket=self.bucket):
                objects = page.get("Contents", [])
                expired_keys = []
                for obj in objects:
                    last_modified = obj.get("LastModified")
                    if last_modified and last_modified < cutoff_time:
                        key = obj.get("Key")
                        if key:
                            expired_keys.append({"Key": key})

                for i in range(0, len(expired_keys), 1000):
                    batch = expired_keys[i : i + 1000]
                    response = client.delete_objects(
                        Bucket=self.bucket,
                        Delete={"Objects": batch, "Quiet": True},
                    )
                    errors = response.get("Errors", [])
                    batch_deleted = len(batch) - len(errors)
                    deleted_count += batch_deleted
                    logger.info(f"TTL Cleanup: Deleted {batch_deleted} expired R2 object(s)")
                    for err in errors:
                        logger.warning(f"TTL Cleanup: Failed to delete {err.get('Key')}: {err.get('Message')}")

            return deleted_count
        except Exception as e:
            logger.error(f"Failed R2 TTL cleanup: {e}")
            return deleted_count
