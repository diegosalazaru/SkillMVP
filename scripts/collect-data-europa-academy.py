#!/usr/bin/env python3
"""Read only the approved academy export and four known public catalog entries."""
import csv
import hashlib
import io
import json
import re
import sys
import urllib.request
import zipfile
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urlsplit

ORIGIN = "https://data.europa.eu"
EXPORT = ORIGIN + "/sites/default/files/csv-export/zip/academy-courses.zip"
RIGHTS = ORIGIN + "/en/copyright-notice"
FREE = "https://dataeuropa.gitlab.io/data-provider-manual/academy/"
MEMBER = "Courses and related lessons.csv"
COLUMNS = ["ID", "Course title", "Lesson IDs", "Lesson titles", "Number of lessons"]
TARGETS = {
    "10702": "improving-open-data-and-metadata-quality",
    "10705": "including-data-your-communication",
    "10706": "introducing-data-visualisation",
    "10707": "inspiring-through-data-visualisation",
}
LEVELS = {"10702": "advanced", "10705": "beginner", "10706": "beginner", "10707": "beginner"}
ZIP_LIMIT = 128 * 1024
CSV_LIMIT = 32 * 1024
PAGE_LIMIT = 1024 * 1024


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def read_public(url, limit, content_types):
    with urllib.request.build_opener(NoRedirect()).open(
        urllib.request.Request(url, headers={"Accept-Encoding": "identity"}), timeout=12
    ) as response:
        if (response.status != 200 or response.geturl() != url
                or response.headers.get_content_type() not in content_types
                or response.headers.get("Content-Encoding", "identity") != "identity"):
            raise ValueError("Unexpected status, URL or media type")
        raw = response.read(limit + 1)
    if not raw or len(raw) > limit:
        raise ValueError("Official source exceeded size boundary")
    return raw


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def read_export(raw):
    if not raw or len(raw) > ZIP_LIMIT:
        raise ValueError("Archive exceeds compressed limit")
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        members = archive.infolist()
        matches = [item for item in members if item.filename == MEMBER]
        if len(members) > 32 or len(matches) != 1 or matches[0].file_size > CSV_LIMIT:
            raise ValueError("Expected one bounded root CSV member")
        if matches[0].flag_bits & 1 or matches[0].compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED):
            raise ValueError("Unsupported root CSV compression or encryption")
        with archive.open(matches[0]) as extracted:
            table = extracted.read(CSV_LIMIT + 1)
        if len(table) > CSV_LIMIT:
            raise ValueError("Root CSV exceeds decoded limit")
    reader = csv.DictReader(io.StringIO(table.decode("utf-8-sig"), newline=""), strict=True)
    if reader.fieldnames != COLUMNS:
        raise ValueError("Unexpected Academy CSV columns")
    parents = {}
    for row in reader:
        key = row["ID"] or ""
        if None in row or not re.fullmatch(r"[1-9][0-9]{0,8}", key) or key in parents or len(parents) >= 32:
            raise ValueError("Duplicate, malformed or excessive Academy identities")
        title = row["Course title"] or ""
        children = (row["Lesson IDs"] or "").split(", ")
        count = row["Number of lessons"] or ""
        if (not title or len(title) > 160 or not re.fullmatch(r"[1-9][0-9]?", count)
                or len(children) != int(count) or len(set(children)) != len(children)
                or not all(re.fullmatch(r"[1-9][0-9]{0,8}", child) for child in children)):
            raise ValueError("Malformed course facts")
        parents[key] = (title, children)
    if not set(TARGETS).issubset(parents):
        raise ValueError("Expected course ID absent from official export")
    return parents, digest(table)


class CoursePage(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.canonicals = []
        self.course_articles = []
        self.titles = []
        self.lessons = []
        self.details = []
        self.current = None
        self.detail_depth = 0
        self.chunks = []

    def handle_starttag(self, tag, raw):
        a = dict(raw)
        cls = set((a.get("class") or "").split())
        if tag == "div":
            if self.detail_depth:
                self.detail_depth += 1
            elif "course__description" in cls:
                self.detail_depth = 1
        if tag == "link" and a.get("rel") == "canonical":
            self.canonicals.append(a.get("href"))
        if tag == "article" and "node--type-course" in cls and "node--view-mode-full" in cls:
            self.course_articles.append((a.get("data-history-node-id"), a.get("about")))
        if tag == "article" and "academy-lesson-teaser" in cls and "node--type-lesson" in cls:
            self.lessons.append(a.get("data-history-node-id"))
        if (tag == "h2" and "ecl-course-title" in cls) or (self.detail_depth and tag in ("dt", "dd") and "ecl-description-list__" + ("term" if tag == "dt" else "definition") in cls):
            if self.current is not None:
                raise ValueError("Ambiguous Academy facts markup")
            self.current = tag
            self.chunks = []

    def handle_data(self, data):
        if self.current is not None:
            self.chunks.append(data)

    def handle_endtag(self, tag):
        if tag == "div" and self.detail_depth:
            self.detail_depth -= 1
        if tag == self.current:
            value = " ".join(" ".join(self.chunks).split())
            (self.titles if tag == "h2" else self.details).append(value)
            self.current = None


def read_course(page, key, url, title, child_ids, *, require_reviewed_level=True):
    result = CoursePage()
    result.feed(page.decode("utf-8", errors="strict"))
    result.close()
    if (result.canonicals != [url] or result.course_articles != [(key, urlsplit(url).path)]
            or result.titles != [title] or result.current is not None
            or sorted(result.lessons) != sorted(child_ids)):
        raise ValueError("Official course page identity, title or lesson set disagrees with export")
    if result.details.count("Level:") != 1 or result.details.count("Content:") != 1:
        raise ValueError("Ambiguous course level or count")
    level = result.details[result.details.index("Level:") + 1].lower()
    if level not in ("beginner", "intermediate", "advanced") or (require_reviewed_level and level != LEVELS.get(key)):
        raise ValueError("First-party level differs from the reviewed scope")
    if result.details[result.details.index("Content:") + 1] != str(len(child_ids)) + " lessons":
        raise ValueError("Official lesson count disagrees with export")
    return {"id": key, "title": title, "url": url, "level": level,
            "lessonCount": len(child_ids), "pageSha256": digest(page)}


def collect(*, require_reviewed_level=True):
    start = datetime.now(timezone.utc)
    export = read_public(EXPORT, ZIP_LIMIT, ("application/zip", "application/octet-stream"))
    rows, csv_digest = read_export(export)
    rights = read_public(RIGHTS, PAGE_LIMIT, ("text/html",))
    handbook = read_public(FREE, PAGE_LIMIT, ("text/html",))
    # A missing statement is a review stop, not an implied license or offer.
    if b"creativecommons.org/licenses/by/4.0" not in rights or b"editorial content" not in rights:
        raise ValueError("Official first-party editorial rights statement needs review")
    if b"completely free knowledge hub on data" not in handbook:
        raise ValueError("Official free-access statement needs review")
    records = []
    for key, slug in TARGETS.items():
        url = ORIGIN + "/en/academy/" + slug
        records.append(read_course(
            read_public(url, PAGE_LIMIT, ("text/html",)), key, url, *rows[key],
            require_reviewed_level=require_reviewed_level
        ))
    finished = datetime.now(timezone.utc)
    if start.date() != finished.date() or finished < start:
        raise ValueError("Capture crossed UTC days or clock reversed")
    return {"version": "data-europa-academy/1", "observedOn": finished.date().isoformat(),
            "exportRows": len(rows), "exportSha256": digest(export), "csvSha256": csv_digest,
            "rightsSha256": digest(rights), "handbookSha256": digest(handbook), "records": records}


def collect_refresh_evidence(collect_snapshot=collect, clock=lambda: datetime.now(timezone.utc)):
    started = clock()
    snapshot = collect_snapshot(require_reviewed_level=False)
    finished = clock()
    elapsed = (finished - started).total_seconds()
    if not 0 <= elapsed <= 90 or started.date() != finished.date() or snapshot["observedOn"] != finished.date().isoformat():
        raise ValueError("Academy refresh timing is outside the UTC capture window")
    format_utc = lambda instant: instant.isoformat(timespec="milliseconds").replace("+00:00", "Z")
    return {"version": "data-europa-academy-refresh-evidence/1", "startedAt": format_utc(started),
            "completedAt": format_utc(finished), "snapshot": snapshot}


if __name__ == "__main__":
    args = sys.argv[1:]
    if args not in (["--live"], ["--live", "--refresh-evidence"]):
        print("Academy public capture requires explicit --live opt-in.", file=sys.stderr)
        sys.exit(2)
    try:
        # Machine handoff contains only factual fields; no raw page/ZIP/media is persisted.
        snapshot = collect_refresh_evidence() if args == ["--live", "--refresh-evidence"] else collect()
        print(json.dumps(snapshot, ensure_ascii=False))
    except (OSError, ValueError, UnicodeError, IndexError, TypeError, csv.Error, zipfile.BadZipFile) as error:
        print(f"Academy capture refused a partial snapshot: {error}", file=sys.stderr)
        sys.exit(1)
