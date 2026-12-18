# TWISTORY storefront

Static site for GitHub Pages.

## Edit products
Open `data/products.json` on GitHub, click the pencil icon, change a product, and commit.
- `price`: number, e.g. 12.00
- `in_stock`: 0 shows "Sold out"
- `featured` / `bestseller`: true shows it on the home page
- `image`: a file in `images/` (add your photos there; a placeholder shows if missing)
- `stripe_link`: a Stripe Payment Link for that product (checkout stays off until it is set)

## Checkout
Create one Stripe Payment Link per product in the Stripe dashboard (test mode first), then paste it into `stripe_link`. Multi-item checkout needs a server (Stripe Checkout), which this static site does not have.

## Not included yet
- Admin dashboard (needs a backend such as Supabase)
- Newsletter sign-up (needs an email service)
