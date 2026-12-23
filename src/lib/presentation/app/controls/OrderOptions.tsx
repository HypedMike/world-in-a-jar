import { UPDATE_ORDERS, UPDATE_ORDER_LABELS } from "../../../ecosystem";

/** The <option>s for an update-order <select>. */
export function OrderOptions() {
  return UPDATE_ORDERS.map((o) => (
    <option key={o} value={o}>
      {UPDATE_ORDER_LABELS[o]}
    </option>
  ));
}
