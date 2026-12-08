# Alokasi jahitan dan kesiapan pesanan

Deployment applies the additive migration before publishing the new browser
assets. Compilation and fixtures: run `fulfillment-fixture.sql`, then
`20261208075910_sewing_fulfillment_allocations.sql`, then
`fulfillment-allocations.sql` **only on a fresh disposable database**. The
fixture intentionally creates fake tables, users and orders; never point it at
the real project.

- One approved batch can be split between one exact order line and free stock
  per submission. Unallocated quantities can be assigned later. Partial
  approval uses the accepted quantity, not rejected/rework pieces.
- SKU/variant must match catalog identity and the existing order line. Enter
  the specific variant SKU on each sewing job. The feature does not import
  external Shopee shipping orders, replay old sewing results, or interpret
  accounting imports as shipped inventory.
- Storefront checkout rechecks the currently saleable stock. An ordinary
  unpaid checkout is not an automatic stock reservation. Warehouse allocation
  is explicit and subtracts stock once. Staff can still record preorders.
- Shipment status remains a staff action. Treat paid orders as ready only
  when all lines are allocated. An unshipped cancellation with no tracking
  number returns allocations to stock once. Goods already shipped or carrying
  tracking are not auto-restocked; reconcile them after physical return.
- If the UI must be reverted after handling live orders, retain the ledger and
  cancellation trigger. Do not delete allocations or reset quantities to
  roll back an interface release; reconcile stock in a separate change.
