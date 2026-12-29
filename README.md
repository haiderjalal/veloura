# Veloura — Spa & Wellness Booking Platform

A Next.js 15 + React 19 + TypeScript + Supabase application foundation for legitimate spa and wellness businesses. It includes customer sign-up/sign-in, live service catalogue, booking request flow, customer booking dashboard, studio registration/service management, admin payment review UI, SQL schema and responsive design.

## Included features
- Landing page with category tiles, search, category filter and price sorting.
- Email/password sign-up, sign-in and password reset.
- Booking by therapist and open time slot; customer cancellation before payment.
- Payment-proof upload (EasyPaisa, JazzCash, bank transfer) with resubmission after rejection.
- Studio portal: services and categories, team members, service assignment, weekly-repeating availability, accept/decline/complete bookings.
- Admin desk: verify or suspend studios, view payment proofs, approve or reject payments.
- Code of conduct page; studios accept it when registering.

## Setup
1. Install Node.js 20.9 or newer.
2. Create a Supabase project.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Never put a service-role key in browser environment variables.
4. Run `supabase/schema.sql` in the Supabase SQL Editor on a fresh project, then run `supabase/migrations/002_features_and_hardening.sql`. **Both are required.** Existing projects only need the second.
5. In Supabase Authentication, configure the site URL and email confirmation settings, and add `<site URL>/reset-password` to the redirect URLs.
6. `schema.sql` creates the private `payment-proofs` bucket and its policies. Confirm it is not public. Optionally set `NEXT_PUBLIC_PAYMENT_INSTRUCTIONS`.
7. Run `npm install`, `npm run typecheck`, `npm run build`, then `npm run dev`.

## First administrator
After registering your admin account, assign the role from the Supabase SQL editor using the account UUID: `update public.profiles set role='admin' where id='YOUR_AUTH_USER_UUID';`. This must be performed by a trusted project owner. Never expose admin role assignment in client code.

## Remaining work
- Rate limiting and spam protection on sign-up and booking.
- Email or WhatsApp notifications for bookings and status changes.
- Refund and cancellation rules after payment (decide the policy first).
- Terms of service and privacy policy written for your business.
- Automated payment provider integration. Never treat a screenshot as settlement without checking the provider account.

## Privacy and safety boundaries
This project is for lawful wellness services and professional appointments. It does not provide sexual-service listings, per-encounter pricing, menstrual-cycle tracking, or public HIV/STI status display. Do not collect or publish sensitive medical data as a staff marketplace feature. If a legitimate clinical service needs health records, use a separate compliant clinical system with informed consent and strict access controls.

Websites cannot guarantee prevention of screenshots or screen recordings. Private storage, short-lived signed URLs, access control, watermarking and audit logs can reduce exposure but cannot eliminate capture.

## Before launch
You must connect Supabase, apply both SQL files, assign an admin, and test with separate customer, studio and admin accounts. Have qualified local counsel review business, employment, privacy, consumer and payment requirements.
