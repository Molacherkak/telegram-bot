"""Unit tests for URL validation, SSRF prevention, and filename sanitization."""

import unittest
from app.downloader.manager import is_safe_url, sanitize_filename
from app.services.progress import format_bytes, format_speed, format_eta, generate_progress_bar


class TestDownloaderUtilities(unittest.TestCase):
    def test_safe_urls(self):
        self.assertTrue(is_safe_url("https://www.youtube.com/watch?v=dQw4w9WgXcQ"))
        self.assertTrue(is_safe_url("https://soundcloud.com/artist/track"))
        self.assertTrue(is_safe_url("http://vimeo.com/123456"))

    def test_blocked_unsafe_urls(self):
        # Localhost and loopback
        self.assertFalse(is_safe_url("http://localhost/secret"))
        self.assertFalse(is_safe_url("http://127.0.0.1:8080/admin"))
        self.assertFalse(is_safe_url("http://0.0.0.0/"))
        # Dangerous schemes
        self.assertFalse(is_safe_url("file:///etc/passwd"))
        self.assertFalse(is_safe_url("ftp://server/file"))
        self.assertFalse(is_safe_url("javascript:alert(1)"))
        # Non-URL strings
        self.assertFalse(is_safe_url("not a url at all"))

    def test_sanitize_filename(self):
        raw = "My Video / Title: Best * 2024? <Cool> | #1"
        clean = sanitize_filename(raw)
        self.assertNotIn("/", clean)
        self.assertNotIn(":", clean)
        self.assertNotIn("*", clean)
        self.assertNotIn("?", clean)
        self.assertNotIn("<", clean)
        self.assertNotIn(">", clean)
        self.assertNotIn("|", clean)

    def test_progress_bar_generation(self):
        bar_50 = generate_progress_bar(50.0, length=10)
        self.assertIn("50%", bar_50)
        self.assertEqual(bar_50.count("█"), 5)
        self.assertEqual(bar_50.count("░"), 5)

        bar_100 = generate_progress_bar(100.0, length=10)
        self.assertIn("100%", bar_100)
        self.assertEqual(bar_100.count("█"), 10)

    def test_format_helpers(self):
        self.assertEqual(format_bytes(1024 * 1024 * 50), "50.0 MB")
        self.assertEqual(format_bytes(1024 * 1024 * 1024 * 1.5), "1.50 GB")
        self.assertEqual(format_speed(4.2 * 1024 * 1024), "4.2 MB/s")
        self.assertEqual(format_eta(75), "01:15")


if __name__ == "__main__":
    unittest.main()
