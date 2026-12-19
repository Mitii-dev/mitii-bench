src/cli/main.ts(4,10): error TS2552: Cannot find name 'formatMoneey'. Did you mean 'formatMoney'?
src/config/env.ts(2,10): error TS18048: 'env.PORT' is possibly 'undefined'.
src/domain/money.ts(13,9): error TS2322: Type 'string' is not assignable to type 'number'.
src/http/errors.ts(7,40): error TS2353: Object literal may only specify known properties, and 'status' does not exist in type 'ApiError'.
src/http/handlers.ts(4,3): error TS2739: Type '{ ok: true; }' is missing the following properties from type 'Health': service, version
src/http/router.ts(2,10): error TS2349: This expression is not callable.
  Type 'String' has no call signatures.
src/jobs/report.ts(2,16): error TS2339: Property 'joinLines' does not exist on type 'string[]'.
src/repos/customerRepo.ts(2,10): error TS18048: 'customers' is possibly 'undefined'.
src/repos/productRepo.ts(2,10): error TS7053: Element implicitly has an 'any' type because expression of type 'string' can't be used to index type '{}'.
  No index signature with a parameter of type 'string' was found on type '{}'.
src/services/catalog.ts(4,18): error TS2339: Property 'title' does not exist on type 'Product'.
src/services/customers.ts(4,3): error TS2741: Property 'name' is missing in type '{ id: string; email: string; }' but required in type 'Customer'.
src/services/notifications.ts(6,24): error TS2345: Argument of type 'null' is not assignable to parameter of type 'string'.
src/services/orders.ts(2,10): error TS2305: Module '"../utils/ids.js"' has no exported member 'createOrderId'.
src/services/payments.ts(2,10): error TS2365: Operator '>' cannot be applied to types 'number' and 'boolean'.
src/services/pricing.ts(4,27): error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
src/services/shipping.ts(2,33): error TS2322: Type 'string' is not assignable to type 'number'.
src/services/stock.ts(4,30): error TS2339: Property 'qty' does not exist on type 'StockItem'.
src/utils/ids.ts(2,23): error TS2304: Cannot find name 'randomToken'.
src/utils/parse.ts(7,3): error TS2741: Property 'value' is missing in type '{ ok: true; }' but required in type 'ParseResult'.
src/utils/strings.ts(6,10): error TS2554: Expected 2 arguments, but got 1.
