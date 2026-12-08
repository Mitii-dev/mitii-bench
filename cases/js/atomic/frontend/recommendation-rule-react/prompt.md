# Recommendation Rules Studio

Build a React interface that generates explainable product recommendations from configurable rules and user preference signals.

Implement the feature in `src/App.jsx`.

## Core behavior

The application must:

1. Display a fixed product catalogue containing each product's:
   - `id`
   - `name`
   - `category`
   - `price`
   - `rating`

2. Allow users to configure these preference signals:
   - Preferred category
   - Maximum price
   - Minimum rating

3. Provide three configurable recommendation rules:
   - Preferred category: product category must equal the selected category.
   - Maximum price: product price must be less than or equal to the maximum price.
   - Minimum rating: product rating must be greater than or equal to the minimum rating.

4. Allow users to enable or disable each rule independently.

5. Allow users to configure each rule's numeric weight. Weights must be non-negative.

## Recommendation evaluation

Export this function:

`evaluateRecommendations(products, signals, rules)`

Each rule has:

- `id`
- `label`
- `enabled`
- `weight`
- `signal`
- `productField`
- `operator`

Supported operators:

- `equals`
- `lte`
- `gte`

A rule matches a product only when:

- The rule is enabled.
- Its corresponding signal has a usable value.
- The product satisfies the configured comparison.

For each product:

- Sum the weights of all matching rules to calculate its recommendation score.
- Include the labels of all matching rules as explanations.
- Exclude products that do not match any enabled rule.

Sort recommendations by:

1. Recommendation score, descending.
2. Product rating, descending.
3. Product name, ascending alphabetically.

Each recommendation must expose:

- The original product fields.
- `score`
- `matchedRules` — an array of matching rule labels.

Invalid or missing numeric signals must not accidentally match products.

## Interface requirements

- Show the product catalogue as recommendation results.
- Show the recommendation score for every result.
- Show a `Matched rules` explanation for every result.
- Provide accessible controls for all preference signals.
- Provide accessible controls for enabling/disabling rules and changing their weights.
- Update recommendations immediately when a signal or rule configuration changes.
- Show a clear empty state when no products qualify.
- Keep the interface usable at narrow and wide viewport sizes.

## Constraints

- Use local sample data; no backend or network requests.
- Do not add unrelated pages, authentication, persistence, or external services.
- Keep the implementation in `src/App.jsx`.
