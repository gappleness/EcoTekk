# EcoTekk ♻️

EcoTekk helps users troubleshoot electronic devices, find repair services, and locate e-waste recycling facilities.

## Features
- Device troubleshooting
- Repair shop locator
- Drop-off finder (e-waste recycling locator)
- User accounts, with view-only guest mode and admin tools
- Ratings and optional comments for drop-offs and repair shops
- AI helper (Gemini via Firebase AI Logic)
- Community forum, review approvals ("n people approved this review"), badges, levels, staff-awarded certifications and public customizable member profiles
- Value Lab: simulate a phone's age and damage to estimate its second-hand value, and see whether repairing it first pays off
- Issue-specific troubleshooting guides (swollen battery, cracked screen, liquid damage, ghost touch and more) in the Device Explorer
- "Did this fix it?" results and admin statistics
- Preparation checklist
- Light and dark mode

## Technologies
- HTML, CSS, JavaScript
- Firebase
- Google Maps

## Website
https://gappleness.github.io/EcoTekk/

## Developers
EcoTekk Development Team

## Setup
See [SETUP.md](SETUP.md) for the Firebase steps (rules, first admin, AI helper).

## Profile cosmetics
Luxury banner artwork lives in `assets/profile-banners/`. Keep that folder when deploying the project. To change a banner image, replace its `.webp` file with another image using the same filename. Members can set their display-name colour with the interactive colour wheel in **My Space → Profile customization**; the selected colour is also used by their chosen name animation.
