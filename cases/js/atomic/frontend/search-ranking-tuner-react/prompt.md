# Search Ranking Tuning Console

Build a React interface for tuning search-result ranking weights and evaluating the resulting order against labeled search queries.

## Core behavior

1. Provide three configurable ranking weights:
   - Text relevance
   - Freshness
   - Popularity

2. Each weight must be independently adjustable from 0 to 100 using an accessible numeric input. Reject negative values and values above 100 by clamping them to the supported range.

3. Display a fixed set of at least two labeled search queries. Each query must have at least five candidate documents with:
   - A document title
   - A normalized text relevance score from 0 to 1
   - A normalized freshness score from 0 to 1
   - A normalized popularity score from 0 to 1
   - A human relevance judgment from 0 to 3

4. For the selected query, display two ranked result lists:
   - Baseline ranking, using fixed weights of text relevance 60, freshness 25, and popularity 15.
   - Tuned ranking, using the current user-configured weights.

5. Calculate each document's ranking score as the weighted sum of its normalized signals, divided by the sum of the active weights. If all weights are zero, every document receives a score of zero.

6. Sort results by descending ranking score. Break score ties by descending text relevance, then ascending document ID.

7. Evaluate both lists using NDCG@5. Use the relevance judgment as the graded relevance value and gain of `2^relevance - 1`. The ideal ranking sorts documents by descending relevance judgment. Use a discount of `log2(position + 1)` where position starts at 1. Return zero when ideal DCG is zero.

8. Display baseline and tuned NDCG@5 for the selected query, plus the average NDCG@5 across all labeled queries for both rankings.

9. Changing a weight must immediately update the tuned result ordering and its NDCG values. Baseline results must remain unchanged.

10. Changing the selected query must update both result lists and their per-query metrics.

## Required interface

- A labeled query selector.
- Three labeled weight inputs.
- Baseline and tuned result lists showing rank, document title, ranking score, and relevance judgment.
- Per-query NDCG@5 values.
- Aggregate average NDCG@5 values.

Use these exact test IDs:

- `ranking-console`
- `query-selector`
- `text-weight`
- `freshness-weight`
- `popularity-weight`
- `baseline-results`
- `tuned-results`
- `baseline-ndcg`
- `tuned-ndcg`
- `baseline-average-ndcg`
- `tuned-average-ndcg`

## Constraints

- Implement the interface in `src/App.jsx`.
- Use local deterministic sample data; no network requests or backend.
- Keep styling in the component. Do not add a separate CSS file.
- Use accessible labels and semantic HTML.
- Handle zero weights and tied ranking scores deterministically.
