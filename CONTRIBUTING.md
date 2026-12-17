# Contributing to `gift-waymark`

Thank you for helping make `gift-waymark` a calmer, sharper, person-first gifting workbench.

## Ground Rules for Every Contribution

1. **Zero affiliate links, SKUs, or synthetic pricing**: `assert_no_fabricated_commerce` strictly rejects retail URLs, ASINs, and hardcoded SKUs in catalog items or plan outputs. Keep suggestions focused on *what* fits and *how to verify*, never merchant links.
2. **Zero demographic or zodiac stereotyping**: Do not submit gift rules inferred from gender buckets ("For Him / For Her"), horoscopes/zodiac signs, job titles, or price-equals-thoughtfulness assumptions.
3. **Zero Python runtime dependencies & zero CDN**: `src/gift_waymark/` must stay 100% Python `>=3.12` stdlib (`dependencies = []` in `pyproject.toml`), and `docs/index.html` must remain completely self-contained with zero external `<script>` or `<link>` URLs.
4. **Keep Python & TypeScript aligned**: When adding or editing items in `src/gift_waymark/catalog.py`, rebuild `docs/demo_bundle.json` and `docs/index.html` with `npm run build:demo`.

## Adding a Gift Idea to the 4×3 (12-Cell) MECE Universe

Every entry in `GIFT_IDEA_CATALOG` belongs to **one** row and **one** MECE column:

- **Consumables, Scent & Personal Care (`consumables_care`)**: `food_tea_drink` · `flowers_scent` · `beauty_wellness`
- **Durable Objects, Wear & Gear (`durable_gear`)**: `home_kitchen` · `wear_jewelry` · `tech_hobby_special`
- **Custom Keepsakes & Co-Creation (`custom_keepsake`)**: `handwritten_dates` · `photo_place_object` · `cocreate_ritual`
- **Experiences, Services & Vouchers (`experience_voucher`)**: `shows_culture` · `wellness_workshops` · `dining_service_cards`

And must define all 4 hard decision metrics + practical scripts in both Chinese and English:
- Budget range (`budget_rmb`, `budget_usd`, `min_rmb`, `max_rmb`, `budget_tier`)
- Latest lead time (`lead_days`, `lead_tier`: `same_day | 2_days | 5_days | 2_weeks_plus`)
- Personal effort (`effort_tier`: `low | medium | high`)
- Blind-buy risk (`risk_tier`: `safe_blind | ask_first | never_guess`)
- Natural confirmation script (`ask_script_zh`, `ask_script_en`), missing info (`missing_info_zh`, `missing_info_en`), and automatic Plan B pivot (`pivot_zh`, `pivot_en`).

## Local Verification Before Opening a Pull Request

```bash
# 1. Run all Python unit & integration tests
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 2. Verify domain invariants & CLI smoke checks
PYTHONPATH=src python3 -m gift_waymark verify

# 3. Strict TypeScript typecheck & rebuild standalone workbench
npm ci
npm run typecheck
npm run build:demo

# 4. Run browser smoke tests & regenerate screenshots if UI changed
python3 scripts/capture_screenshots.py
```
