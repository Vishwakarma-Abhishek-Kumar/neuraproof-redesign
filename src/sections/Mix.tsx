import { Product } from "./Product";
import { Story } from "./Story";

/**
 * 02 · The Mix. One section, one label: the menu that answers back, over the
 * pour, then what it does for guests and for the bar.
 *
 * It lands edge to edge (no gap under the header), so its first screen is the
 * photo with the headline on it.
 */
export function Mix() {
  return (
    <section id="the-mix" aria-labelledby="the-mix-title" className="relative isolate -scroll-mt-22 text-bone">
      <Story />
      <Product />
    </section>
  );
}
