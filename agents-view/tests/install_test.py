import os
from pathlib import Path
import subprocess
import tempfile
import unittest

SOURCE = Path(__file__).resolve().parent.parent


class InstallerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="Herdr install test ")
        self.root = Path(self.temp.name)
        self.app = self.root / "app"
        bin_dir = self.root / "bin"
        bin_dir.mkdir()
        checker = bin_dir / "herdr-app"
        checker.write_text("#!/bin/sh\nexit 0\n")
        checker.chmod(0o755)
        self.env = {**os.environ, "HERDR_APP_HOME": str(self.app), "PATH": str(bin_dir) + os.pathsep + os.environ["PATH"]}

    def tearDown(self):
        self.temp.cleanup()

    def install(self):
        return subprocess.run(["sh", str(SOURCE / "install.sh")], env=self.env, text=True, capture_output=True)

    def test_fresh_install_and_owned_update(self):
        self.assertEqual(self.install().returncode, 0)
        main = self.app / "mods/agent-tree/main.js"
        main.write_text("old installed version")
        self.assertEqual(self.install().returncode, 0)
        self.assertEqual(main.read_bytes(), (SOURCE / "mods/agent-tree/main.js").read_bytes())
        self.assertEqual((self.app / "mods/agent-tree-toast/content.js").read_bytes(), (SOURCE / "mods/agent-tree-toast/content.js").read_bytes())

    def test_unrecognized_toast_collision_leaves_both_destinations_untouched(self):
        toast = self.app / "mods/agent-tree-toast"
        toast.mkdir(parents=True)
        (toast / "main.js").write_text("someone else's mod")
        result = self.install()
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse((self.app / "mods/agent-tree").exists())
        self.assertEqual((toast / "main.js").read_text(), "someone else's mod")

    def test_symlink_destination_is_never_followed(self):
        outside = self.root / "other-mod"
        outside.mkdir()
        (outside / "main.js").write_text("untouched")
        destination = self.app / "mods/agent-tree"
        destination.parent.mkdir(parents=True)
        destination.symlink_to(outside, target_is_directory=True)
        self.assertNotEqual(self.install().returncode, 0)
        self.assertEqual((outside / "main.js").read_text(), "untouched")


if __name__ == "__main__":
    unittest.main()
