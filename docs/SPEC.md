# PatoApp — Specification

A self-help habit app for one couple, with a shared yellow duckling to take care of.
Style: BetterUs-like layout (white rounded cards, chips, progress bars) + Duolingo-like mascot.
UI language: **English**. Timezone: **Europe/Lisbon**, day resets at midnight.

## Stack
- PWA (installed via Safari → "Add to Home Screen"), React + TypeScript + Vite + Tailwind.
- Supabase: auth (email + password), Postgres, realtime. Business rules live in SQL functions (`supabase/schema.sql`).
- Hosting: Vercel (free). Weather: Open-Meteo (Lisbon, no key).
- Font: Nunito. Palette: Sunset Coral `#EC8366`, Ivory Mist `#F8EBE2`, Soft Peach `#F3C4BE`, Fiery Rose `#F26A6C`, Apricot Whisper `#FEC6A3`, Duck yellow `#FFD93B`.

## Accounts & pairing
- Sign up / sign in with email + password.
- One person creates the couple (names the duck) and gets a 6-char invite code; the other joins with it.
- Both can rename the duck later.

## Habits
- Individual (owner = one person) or joint (both).
- Name, icon (emoji), description, optional goal, optional time (**informative only**, no reminder).
- Kind: **check** (done / not done) or **count** (e.g. 0/8 glasses, done when target reached).
- Frequency: daily · specific weekdays · X times per week.
- Mark done, edit, delete (archive). Can mark **today and yesterday** only.
- Joint habits: each person marks their own part; the habit is complete only when both did it.
- The couple sees everything of each other.

## Coins (individual wallets)
- The **partner** decides how many coins each of your habits is worth for you.
  - Until set, the habit shows "⏳ waiting for value" but can be done; coins are credited retroactively once the value is set.
  - Joint habits: each partner sets the value the *other* receives.
  - Value can be changed later only by the partner, applies to future completions only.
- Individual habit: coins on completion. Joint habit: each gets their coins when **both** completed that day.
- Goal completed: +100 bonus to the goal's owner(s).
- Un-checking a habit removes the coins it gave.

## Goals
- Individual or joint, name, icon, description, optional target date.
- Contain habits; habits can also exist without a goal.
- Progress bar from associated habits (completion rate since creation); completed **manually** ("I did it!") → bonus + celebration.

## Shop
- **Duck items** (clothes, accessories, room furniture): anyone can buy with their own coins, no approval. Items belong to the duck (shared). Fixed positions in the room.
- **Rewards** (real life: sushi, cinema, dinner out…): created by the couple; the **partner** sets the price.
  - Buy → partner approves → voucher → mark as "used" when it happens.
  - Joint rewards: each pays half; partner approves.

## Couple
- See partner's habits/goals and what they completed today.
- Support messages tied to a habit: presets are free, **custom messages cost 5 coins**.
- Quick emoji reactions when partner completes a habit.
- In-app realtime notifications (toast + badge). Phase 2: iOS web push.

## Progress
- Today's habits; calendar with completion history; weekly & monthly %; individual & joint streaks; progress per goal.

## Duck
- SVG duck based on the reference image, layered expressions + outfits, CSS animations.
- Moods: happy, proud, encouraging, talking, sleepy, **sad** (very sad and cute, with tears, when habits were missed — no punishment).
- Room with a window showing real Lisbon sky: dawn, morning, afternoon, sunset, night (stars/moon); weather: clear, clouds, rain, storm, snow, fog; cold (<8°C) tints blue, hot (>28°C) tints warm.

## Later phases
1. Duck grows (egg → duckling → young → adult) with shared XP.
3. "Quack" nudge to remind partner.
4. Daily mood check-in.
7. Achievements / badges unlocking exclusive items.
- Also: streak freeze, gratitude jar, weekly recap, special dates, memories album, sounds, weekly duck challenge, web push.
