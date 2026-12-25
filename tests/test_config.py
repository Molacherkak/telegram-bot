"""Unit tests for configuration loading and validation."""

import unittest
from app.config import Settings


class TestConfig(unittest.TestCase):
    def test_default_upload_limit(self):
        cfg = Settings(telegram_upload_limit_mb=50)
        self.assertEqual(cfg.telegram_upload_limit_mb, 50)
        self.assertEqual(cfg.telegram_upload_limit_bytes, 50 * 1024 * 1024)

    def test_custom_upload_limit(self):
        cfg = Settings(telegram_upload_limit_mb=100)
        self.assertEqual(cfg.telegram_upload_limit_bytes, 100 * 1024 * 1024)

    def test_secret_masking(self):
        cfg = Settings(
            bot_token="123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ",
            r2_access_key="my_super_secret_access_key",
        )
        repr_str = repr(cfg)
        self.assertNotIn("ABCdefGhIJKlmNoPQRsTUVwxyZ", repr_str)
        self.assertNotIn("my_super_secret_access_key", repr_str)
        self.assertIn("1234...wxyZ", repr_str)

    def test_r2_configured_check(self):
        unconfigured = Settings()
        self.assertFalse(unconfigured.is_r2_configured)

        configured = Settings(
            r2_endpoint="https://acc.r2.cloudflarestorage.com",
            r2_access_key="key",
            r2_secret_key="secret",
            r2_bucket="mybucket",
        )
        self.assertTrue(configured.is_r2_configured)


if __name__ == "__main__":
    unittest.main()
