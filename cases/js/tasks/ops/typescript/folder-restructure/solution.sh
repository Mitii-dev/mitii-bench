node --input-type=module <<'EOF'
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";

const moves = [
  ["src/greet.ts", "src/shared/greet.ts"],
  ["lib/legacyMoney.ts", "src/shared/legacyMoney.ts"],
  ["helpers/slug.ts", "src/shared/slug.ts"],
  ["src/money.ts", "src/domain/money.ts"],
  ["src/product.ts", "src/domain/product.ts"],
  ["src/order.ts", "src/domain/order.ts"],
  ["src/customer.ts", "src/domain/customer.ts"],
  ["src/inventory.ts", "src/domain/inventory.ts"],
  ["src/catalog.ts", "src/services/catalog.ts"],
  ["src/pricing.ts", "src/services/pricing.ts"],
  ["src/orders.ts", "src/services/orders.ts"],
  ["src/customers.ts", "src/services/customers.ts"],
  ["src/stock.ts", "src/services/stock.ts"],
  ["src/shipping.ts", "src/services/shipping.ts"],
  ["src/payments.ts", "src/services/payments.ts"],
  ["src/notifications.ts", "src/services/notifications.ts"],
  ["src/productRepo.ts", "src/repos/productRepo.ts"],
  ["src/orderRepo.ts", "src/repos/orderRepo.ts"],
  ["src/customerRepo.ts", "src/repos/customerRepo.ts"],
  ["src/router.ts", "src/http/router.ts"],
  ["src/handlers.ts", "src/http/handlers.ts"],
  ["src/errors.ts", "src/http/errors.ts"],
  ["src/env.ts", "src/config/env.ts"],
  ["src/defaults.ts", "src/config/defaults.ts"],
  ["src/assert.ts", "src/utils/assert.ts"],
  ["src/dates.ts", "src/utils/dates.ts"],
  ["src/ids.ts", "src/utils/ids.ts"],
  ["src/strings.ts", "src/utils/strings.ts"],
  ["src/parse.ts", "src/utils/parse.ts"],
  ["src/reconcile.ts", "src/jobs/reconcile.ts"],
  ["src/report.ts", "src/jobs/report.ts"],
  ["src/api.ts", "src/types/api.ts"],
  ["src/events.ts", "src/types/events.ts"],
  ["src/main.ts", "src/cli/main.ts"],
];

for (const [, dest] of moves) {
  mkdirSync(dirname(dest), { recursive: true });
}
for (const [from, dest] of moves) {
  renameSync(from, dest);
}

const rewrites = {
  "src/index.ts": {
    "./greet.js": "./shared/greet.js",
    "./defaults.js": "./config/defaults.js",
    "./money.js": "./domain/money.js",
    "./main.js": "./cli/main.js",
  },
  "src/domain/money.ts": {
    "../lib/legacyMoney.js": "../shared/legacyMoney.js",
  },
  "src/services/catalog.ts": {
    "./product.js": "../domain/product.js",
  },
  "src/services/pricing.ts": {
    "./money.js": "../domain/money.js",
  },
  "src/services/orders.ts": {
    "./order.js": "../domain/order.js",
    "./ids.js": "../utils/ids.js",
  },
  "src/services/customers.ts": {
    "./customer.js": "../domain/customer.js",
  },
  "src/services/stock.ts": {
    "./inventory.js": "../domain/inventory.js",
  },
  "src/repos/productRepo.ts": {
    "./product.js": "../domain/product.js",
  },
  "src/repos/orderRepo.ts": {
    "./order.js": "../domain/order.js",
  },
  "src/repos/customerRepo.ts": {
    "./customer.js": "../domain/customer.js",
  },
  "src/http/handlers.ts": {
    "./api.js": "../types/api.js",
    "./defaults.js": "../config/defaults.js",
  },
  "src/utils/strings.ts": {
    "../helpers/slug.js": "../shared/slug.js",
  },
  "src/jobs/reconcile.ts": {
    "./inventory.js": "../domain/inventory.js",
  },
  "src/cli/main.ts": {
    "./money.js": "../domain/money.js",
  },
};

for (const [file, map] of Object.entries(rewrites)) {
  let src = readFileSync(file, "utf8");
  for (const [from, to] of Object.entries(map)) {
    src = src.split(from).join(to);
  }
  writeFileSync(file, src);
}

writeFileSync(
  "tsconfig.json",
  `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noEmit": true,
    "rootDir": "src",
    "skipLibCheck": true
  },
  "include": ["src/**/*.ts"]
}
`,
);

if (existsSync("lib")) rmSync("lib", { recursive: true, force: true });
if (existsSync("helpers")) rmSync("helpers", { recursive: true, force: true });
EOF
