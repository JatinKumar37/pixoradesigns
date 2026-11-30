# Pixora Designs

Website for **Pixora**, a design studio for local businesses in India: websites, logos, banners, branding, social media and apps.

**Main offer:** Your Website in just 1 Day, starting from ₹2,999\* (T&C apply). Add more only when you need it.

## What's in this repository
| File / folder | What it is |
|---|---|
| `index.html` | The complete website (one page, no build step) |
| `images/` | Photos used in the 12 sample designs (Unsplash licence, free for commercial use) |
| `.htaccess` | Security settings for Hostinger / Apache: forces HTTPS, adds security headers, hides folder listings |

## Hosting on Hostinger
1. In hPanel, turn on **SSL** for the domain first (the `.htaccess` file forces HTTPS).
2. Upload `index.html`, `.htaccess` and the `images/` folder into `public_html`.
3. Open https://pixora.in to check.

## Settings to fill in
Open `index.html` and search for `PAYMENT SETTINGS`:
- `UPI_ID`: UPI ID for payments (currently a personal Google Pay ID; swap in a business UPI ID later)
- `UPI_QR_IMG`: QR image for that UPI ID (`images/upi-qr.png`)
- `PAYEE_NAME`: the name a customer's UPI app shows when they pay
- `RAZORPAY_PAGE`: your Razorpay Payment Page link (turns on card / net banking payments)
- `OFFICIAL.accounts`: your bank account number, for the "Verify before you pay" checker

Still placeholders on the page: email address (hello@pixora.in) and bank transfer details.
