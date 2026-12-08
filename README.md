
# 🤖 Bill Bot

**Bill Bot** is a smart, mobile-friendly restaurant bill splitter designed specifically for British Columbia, Canada. It handles GST (5%) for food and GST+PST (12%) for takeout items, allows for complex itemized splits, and resolves group debts efficiently.

## 🌐 Live App

Use it at **https://windyzn.github.io/billi-bot/**. No account or install needed.

## 🛠 Features
- **Per-item tax**: GST, GST+PST, HST, a custom %, or tax-included, set item by item.
- **Multiple places**: Add dinner and dessert at different spots to one split, each with its own tip and discount.
- **Tip calculator**: Tip by percentage, flat amount, or by entering the final receipt total.
- **Couple linking**: Link two people to settle up as a single unit.
- **Debt resolution**: Simplified (fewest transfers) or direct settlements.
- **Shareable reports**: Share or copy a text summary of who owes what.

## 💻 Local Development
1. Install dependencies: `npm install`
2. Run locally: `npm run dev`
3. Build for production: `npm run build`

Pushing to `main` deploys to GitHub Pages via [.github/workflows/deploy.yml](.github/workflows/deploy.yml).

## ⚖️ License
MIT
