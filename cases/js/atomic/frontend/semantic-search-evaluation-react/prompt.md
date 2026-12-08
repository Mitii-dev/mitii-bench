# Semantic Search Evaluation Workbench

Build a React workbench that evaluates and compares retrieval systems using fixed search queries, ranked document lists, and graded relevance judgments.

## Evaluation data

Provide at least three labeled queries. Each query must contain:

- A query ID and readable query text.
- At least six judged documents.
- Each judgment must have a unique document ID, title, and integer relevance grade from 0 to 3.
- At least two retrieval systems, each with an ordered list of document IDs.
- Retrieval lists may contain documents absent from the relevance judgments. Treat these unjudged documents as non-relevant.
- Retrieval lists must not contain duplicate document IDs in the evaluation input.

Use deterministic local sample data. No backend or network requests.

## User controls

1. A query selector to choose the query being evaluated.
2. A cutoff selector supporting integer values from 1 through 10.
3. Both controls must update the comparison and per-query metrics immediately.

## Metric definitions

Binary relevance is grade >= 2. Grades 0 and 1 are non-relevant.

For each query and retrieval system, calculate:

- Precision@k: relevant retrieved documents in the first k positions divided by k. The denominator remains k even when fewer than k results are available.
- Recall@k: relevant retrieved documents in the first k positions divided by the total number of relevant judged documents for the query. Return zero if there are no relevant judged documents.
- F1@k: harmonic mean of Precision@k and Recall@k. Return zero when both are zero.
- MRR@k: reciprocal rank of the first relevant retrieved document within the first k positions. Return zero when none is found.
- MAP@k: sum of precision at each relevant retrieved position within the first k positions, divided by the total number of relevant judged documents for that query. Return zero when there are no relevant judged documents.
- NDCG@k: use graded gain `2^grade - 1` and discount `log2(position + 1)`, where position starts at 1. The ideal ranking sorts all judged documents by descending grade. Return zero if ideal DCG is zero.

Treat unjudged retrieved documents as grade 0 and binary non-relevant. Ignore duplicate document IDs after their first occurrence if encountered.

## Aggregation

- Calculate each metric independently for every query and retrieval system.
- Calculate macro averages by averaging the per-query metric values across all provided queries, including queries with no relevant documents.
- Recompute metrics and averages when the cutoff changes.
- Changing the selected query must update the per-query comparison without changing aggregate averages.

## Required interface

- Query selector with `data-testid="query-selector"`.
- Cutoff selector with `data-testid="cutoff-selector"`.
- One comparison panel for each retrieval system.
- Each panel must display Precision@k, Recall@k, F1@k, MRR@k, MAP@k, and NDCG@k.
- Show the ordered retrieved documents, their rank, title, and relevance grade.
- Show a per-query comparison table.
- Show aggregate macro averages for each system and metric.

Use these exact test IDs:

- `semantic-search-workbench`
- `query-selector`
- `cutoff-selector`
- `system-a-results`
- `system-b-results`
- `system-a-precision`
- `system-a-recall`
- `system-a-f1`
- `system-a-mrr`
- `system-a-map`
- `system-a-ndcg`
- `system-b-precision`
- `system-b-recall`
- `system-b-f1`
- `system-b-mrr`
- `system-b-map`
- `system-b-ndcg`
- `aggregate-metrics`
- `per-query-comparison`

## Constraints

- Implement in `src/App.jsx`.
- Export reusable pure functions for retrieval evaluation and metric aggregation.
- Keep styling in the component; do not add a separate CSS file.
- Use accessible labels and semantic HTML.
- Keep evaluation deterministic and handle zero-relevance, short result lists, cutoff boundaries, and unjudged documents.
