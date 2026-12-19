# OpenLearn graph discovery fixture (#135)

Discovery only. The Open University lists its [OpenLearn named metadata
graph](https://data.open.ac.uk/datasets#openlearn2) under [CC BY 3.0
Unported](https://creativecommons.org/licenses/by/3.0/). This license is
specific to the graph metadata and does not authorize learning content,
media, provider course-page prose, or logos. The fixture selects only first-party
graph identifiers, types, titles and link fields; landing links were checked
separately. No proof of availability, free certification, syllabus, durations
or enrollment terms is exported. Discovery does not authorize a live connector
or publication.

Evidence captured 2026-12-19 using a bounded HTTPS SPARQL SELECT at
`https://data.open.ac.uk/query` with `Accept: application/sparql-results+json`.
The explicit named graph excludes the endpoint's default union. The query:

```sparql
SELECT DISTINCT ?s ?type ?title ?url ?id
FROM <http://data.open.ac.uk/context/openlearn2>
WHERE {
  ?s a ?type ;
     <http://purl.org/dc/terms/title> ?title ;
     <http://dbpedia.org/property/url> ?url ;
     <http://data.open.ac.uk/openlearn/ontology/internalID> ?id .
  FILTER(STR(?id) IN ("30117","326785","354151","319345","323376"))
}
ORDER BY ?id ?s ?type
LIMIT 20
```

The raw graph paths are old section URLs, not current learner pages. Match by
exact identity and separately cross-check the title and learner page. The
three matched rows are discovery-ready only. ID 319345 is held because the
prior review flagged a provider warning; this fixture does not establish a
current outage. ID 323376 has two separate graph subjects with
different titles and is held for ambiguous identity. Never infer withdrawal
from a missing or ambiguous row. The total graph population is not current
available coverage.

Run the standalone, offline read-only probe:
`node scripts/check-openlearn-discovery-fixture.mjs`.
No scripts are registered in CI, no source/user settings are changed, no
network access is needed for the probe, and no catalog or sitemap writes
are possible from it. Before any release, independently confirm eligibility,
attribution in the product, learner accessibility, and exact evidence.
