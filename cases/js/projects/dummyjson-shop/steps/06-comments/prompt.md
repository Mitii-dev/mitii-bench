# Step 6: comments

Add comments to the product detail page, using the axios client.

- Below `product-detail`, list the product's `reviews` as `comment` items, each with `comment-author` (`reviewerName`), `comment-rating` and `comment-body`.
- Logged-in users get a form with `comment-input` and `comment-submit`. Submitting sends `POST /comments/add` with `{ body, postId: <productId>, userId }`. DummyJSON comments belong to posts, so the product id is used as the post id.
- Never send an empty or whitespace-only comment. Disable `comment-submit` while posting.
- On success, append the returned comment (author `user.fullName`) after the reviews and clear the input. Also add it to `localStorage["shop:comments:<productId>"]` (an array of the returned comments) so it's still shown after a reload, only on that product.
- On failure, show the API message in `comment-error` and keep the draft text.
- Logged-out users see a `comment-login` link to `#/login` instead of the form.
