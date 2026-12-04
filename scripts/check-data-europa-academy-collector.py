"""Offline regression for the official Academy export and page projection."""
import io
import runpy
import warnings
import subprocess
import sys
from datetime import datetime, timedelta, timezone
import zipfile

c = runpy.run_path("scripts/collect-data-europa-academy.py")
# Execute the actual CLI entry point without the flag. Any attempt to construct
# its network opener raises independently of connectivity.
command_probe = """
import runpy
import urllib.request
def no_network(*args, **kwargs):
    raise AssertionError('CLI attempted network before opt-in')
urllib.request.build_opener = no_network
runpy.run_path('scripts/collect-data-europa-academy.py', run_name='__main__')
"""
for args in ([], ["--help"], ["--refresh-evidence"], ["--live", "--typo"]):
    cli = subprocess.run([sys.executable, "-c", command_probe, *args], capture_output=True, text=True, timeout=3)
    assert cli.returncode == 2 and "--live opt-in" in cli.stderr and not cli.stdout
    assert "CLI attempted network" not in cli.stderr

def archive(rows, duplicate=False):
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w", compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr(c["MEMBER"], rows)
        z.writestr("../never-extracted.zip", b"do not read")
        if duplicate:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore", UserWarning)
                z.writestr(c["MEMBER"], rows)
    return data.getvalue()

def rejects(fn):
    try:
        fn()
    except ValueError:
        return
    raise AssertionError("Expected bounded projection to fail closed")

header = ",".join(c["COLUMNS"]) + "\n"
rows = "".join(f"{key},{slug},1,ignored,1\n" for key, slug in c["TARGETS"].items())
assert len(c["read_export"](archive(header + rows))[0]) == 4
rejects(lambda: c["read_export"](archive(header + rows, duplicate=True)))
rejects(lambda: c["read_export"](archive(header + rows + rows)))
rejects(lambda: c["read_export"](archive(header + ("A" * c["CSV_LIMIT"]))))
rejects(lambda: c["read_export"](archive(header + rows.split("\n", 1)[1])))

url = "https://data.europa.eu/en/academy/introducing-data-visualisation"
page = f"""
<link rel="canonical" href="{url}">
<article data-history-node-id="10706" about="/en/academy/introducing-data-visualisation" class="node--type-course node--view-mode-full">
<h2 class="ecl-course-title"><span>Test</span></h2>
<div class="course__description"><dl>
<dt class="ecl-description-list__term">Level:</dt><dd class="ecl-description-list__definition">Beginner</dd>
<dt class="ecl-description-list__term">Content:</dt><dd class="ecl-description-list__definition">2 lessons</dd>
</dl></div>
<article class="academy-lesson-teaser node--type-lesson" data-history-node-id="2"></article>
<article class="academy-lesson-teaser node--type-lesson" data-history-node-id="1"></article>
</article>
"""
parse = lambda value: c["read_course"](value.encode(), "10706", url, "Test", ["1","2"])
assert parse(page)["lessonCount"] == 2
for old, new in [(url, url + "/"), ("10706", "10705"), ("Test", "Changed"), ("Beginner", "Advanced"), ("2 lessons", "1 lesson"), ('node-id="2"', 'node-id="3"')]:
    rejects(lambda: parse(page.replace(old, new)))

later_level = page.replace("Beginner", "Advanced")
assert c["read_course"](later_level.encode(), "10706", url, "Test", ["1","2"], require_reviewed_level=False)["level"] == "advanced"
rejects(lambda: parse(later_level))

start = datetime(2026, 12, 4, 10, 0, tzinfo=timezone.utc)
def pretend_capture(*, require_reviewed_level):
    assert not require_reviewed_level
    return {"observedOn":"2026-12-04"}
def timed(started, finished):
    times = iter((started, finished))
    return c["collect_refresh_evidence"](pretend_capture, lambda: next(times))
assert timed(start, start + timedelta(seconds=40))["completedAt"] == "2026-12-04T10:00:40.000Z"
rejects(lambda: timed(start, start - timedelta(seconds=1)))
rejects(lambda: timed(start, start + timedelta(seconds=91)))
rejects(lambda: timed(start.replace(hour=23, minute=59, second=59), start + timedelta(hours=14)))
print("Academy collector offline checks passed: bounded root CSV and exact parent/canonical/lesson matches.")
