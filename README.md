# SkillShow Fashion

Welcome to **SkillShow Fashion**, a modern fashion-tech platform that connects fashion lovers and independent tailors with cutting-edge **Clothsy AI Virtual Try-On** technology.

---

## What is SkillShow Fashion?
Shopping for custom, bespoke clothing online often comes with uncertainty: *How will this design look on me?* 

SkillShow Fashion solves this by bridging the gap between inspiration and craft. Customers can browse independent designer lookbooks, stage their personal photograph alongside a clothing design, preview the fit instantly using Clothsy AI, and submit structured custom tailoring requests directly to independent ateliers.

Additionally, **SkillShow Fashion** features a dedicated **Designer Studio Preview** mode, empowering independent fashion designers to preview their clothing sketches and lookbook designs on model photographs before producing physical samples—saving time, materials, and effort.

---

## Core Features

### 1. Discover Bespoke Designs & Independent Tailors
* **Curated Lookbook:** Browse sample garment designs categorized by Tailoring, Eveningwear, Outerwear, and Resort Linen.
* **Independent Ateliers:** Explore independent designer profiles, studio locations, specialties, lead times, and portfolio work.

### 2. Customer Virtual Try-On Studio
* **Separate Staging Slots:** Upload your personal photograph in Slot 1 and a clothing reference in Slot 2 (or pick from sample catalog silhouettes).
* **AI Preview Generation:** Powered by the official **Clothsy AI API**, generate realistic virtual try-on previews.
* **Seamless Handoff:** Carry your garment reference, fit preferences, and styling notes directly into a structured Custom Request brief.

### 3. Designer Studio Preview Workspace
* **Design Previews:** Independent designers can upload their original clothing sketches or lookbooks to test how garments drape on model photographs.
* **Side-by-Side Comparison:** Compare original designs and generated AI previews side-by-side to evaluate visual appearance.
* **Commercial Rights & Consent:** Includes adult-user consent verification and physical-fit estimates disclaimers.

### 4. Custom Request & Session Drafts
* Capture detailed tailoring preferences, sizing methods (standard or custom measurements), occasion dates, and budget ranges.
* Save and review your custom request drafts locally in your browser session.

---

## Privacy & Security Safeguards
* **Secure Server-Side API Keys:** Your Clothsy AI API key is stored securely on the server via environment secrets and is never exposed to the browser.
* **Local Session Privacy:** Personal photographs and AI-generated previews remain in memory for your current session only and are never saved to permanent browser storage.
* **Smart Image Optimization:** Automatically optimizes uploaded images and WebP files into JPEG/PNG within Clothsy AI's 4 MB limit before submission.

---

## Getting Started & Configuration
1. Open the **Settings > Secrets** panel in AI Studio.
2. Add your official Clothsy AI API key as a secret named **`CLOTHSY_API_KEY`**.
3. Explore the app, stage your photos, and experience AI-powered bespoke fashion discovery!
