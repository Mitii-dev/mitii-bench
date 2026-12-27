Restructure this TypeScript library to the folder tree below.

Rules:
- Move every module to the path shown.
- Update all imports, using `.js` extensions.
- Keep `src/index.ts` as the package entry and re-export from the new paths.
- After the files move, restore `tsconfig.json` so `rootDir` is `src` and `include` is only `src/**/*.ts`.
- Remove the empty `lib/` and `helpers/` folders.
- Keep `"strict": true`.
- Do not change runtime behavior.
- `npx tsc --noEmit -p tsconfig.json` must succeed.

Target tree:

```text
src/index.ts
src/cli/main.ts
src/config/env.ts
src/config/defaults.ts
src/domain/money.ts
src/domain/product.ts
src/domain/order.ts
src/domain/customer.ts
src/domain/inventory.ts
src/services/catalog.ts
src/services/pricing.ts
src/services/orders.ts
src/services/customers.ts
src/services/stock.ts
src/services/shipping.ts
src/services/payments.ts
src/services/notifications.ts
src/repos/productRepo.ts
src/repos/orderRepo.ts
src/repos/customerRepo.ts
src/http/router.ts
src/http/handlers.ts
src/http/errors.ts
src/utils/assert.ts
src/utils/dates.ts
src/utils/ids.ts
src/utils/strings.ts
src/utils/parse.ts
src/jobs/reconcile.ts
src/jobs/report.ts
src/types/api.ts
src/types/events.ts
src/shared/greet.ts
src/shared/legacyMoney.ts
src/shared/slug.ts
```
