import tempfile
import unittest
from pathlib import Path
from panda_voice_archive_v1 import VoiceArchive

class ArchiveTest(unittest.TestCase):
    def test_persistent_distinct_voices_no_overwrite_no_eviction(self):
        with tempfile.TemporaryDirectory() as root:
            path=Path(root)/"voices.sqlite"
            a=VoiceArchive(path,["你好！","学习"],max_bytes=8)
            one=a.key("edge","classic",("voice-a","-20%"),"你好！")
            two=a.key("edge","street",("voice-b","-15%"),"你好！")
            self.assertNotEqual(one,two)
            self.assertIsNone(a.key("edge","classic",("voice-a",),"我叫安东。"))
            self.assertEqual(a.save(None,b"private"),"skipped")
            self.assertEqual(a.save(one,b"abcd"),"saved")
            self.assertEqual(a.save(one,b"zzzz"),"exists")
            self.assertEqual(a.save(two,b"efgh"),"saved")
            third=a.key("edge","classic",("voice-a","-20%"),"学习")
            self.assertEqual(a.save(third,b"x"),"full")
            reopened=VoiceArchive(path,["你好！","学习"],max_bytes=8)
            self.assertEqual(reopened.get(one),b"abcd")
            self.assertEqual(reopened.get(two),b"efgh")
            self.assertIsNone(reopened.get(third))
if __name__=="__main__":
    unittest.main()
