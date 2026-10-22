# Quicko.com Full-stack Starter v0.2 (বাংলা)

এই ZIP-এ Quicko.com-এর responsive customer storefront, email/password signup/login, phone SMS OTP UI, cart/checkout, admin dashboard, product/category CRUD, order status, delivery tracking fields, customer list, settings, reports/CSV export এবং Supabase database/RLS schema আছে।

**এটি এখনো production-ready live store নয়।** তোমার Supabase project credentials, SMS provider, payment gateway merchant approval, image storage, hosting/domain, security testing—এসব বাস্তব অ্যাকাউন্টে সেট করতে হবে।

## ১. কীভাবে চালাবে
1. কম্পিউটারে Node.js 20+ ইনস্টল করো।
2. ZIP extract করো, `quicko_fullstack_v2` folder terminal-এ খোলো।
3. `npm install` চালাও।
4. `.env.example` কপি করে `.env.local` বানাও।
5. Supabase project URL এবং public/anon key বসাও। `service_role` key কখনো browser/env `NEXT_PUBLIC_`-এ দেবে না।
6. Supabase → SQL Editor-এ `supabase/schema.sql` সম্পূর্ণ চালাও।
7. `npm run dev` চালিয়ে `http://localhost:3000` খোলো।
8. Supabase Authentication-এ নিজের email দিয়ে user তৈরি করো, email verify করো, তারপর admin role দাও (নিচে)।
9. অ্যাডমিনে ঢুকে আগে category, তারপর product যোগ করো। Product image URL হিসেবে public image URL দিতে হবে।

## ২. নিজের অ্যাকাউন্টকে Admin বানানো
Supabase → Authentication → Users-এ নিজের account খুঁজে UUID কপি করো। SQL Editor-এ চালাও:

```sql
update public.profiles
set role = 'admin'
where id = 'YOUR-AUTH-USER-UUID';
```

শুধু নিজের নির্ভরযোগ্য account admin করবে। কোনো public admin signup চালু করবে না।

## ৩. কোন কোন অংশ কাজ করে
- Customer homepage, search/category filtering, product cards, cart and subtotal.
- Email/password signup/login; phone SMS OTP code path (SMS provider configure থাকলে)।
- Checkout via database RPC: price, stock, delivery fee database থেকে নেয় এবং stock কমায়।
- Admin: products add/edit/delete, stock/visibility, categories add, order status/payment status, own-team/courier choice, courier name/tracking number, customer profiles, delivery fee/store settings, basic sales/low-stock report and CSV export.
- Database RLS policies restrict admin data; customer can read their own orders only.

## ৪. এখনো যেগুলো বাস্তবভাবে যুক্ত করতে হবে
1. **Online payment:** এই starter-এ শুধু `online` পদ্ধতি নির্বাচন ও pending order আছে। bKash/SSLCommerz/aamarPay merchant account, server-side initiation, webhook/callback verification এবং refund flow আলাদাভাবে implement/test করতে হবে। Payment verified না হওয়া পর্যন্ত paid mark করবে না।
2. **SMS OTP:** Supabase Auth-এ Phone provider ও SMS provider (Twilio বা supported local provider) configure করতে হবে। Provider ছাড়া OTP পাঠানো যাবে না।
3. **Product image upload:** Admin form বর্তমানে public image URL নেয়। Production-এ Supabase Storage bucket, file type/size validation এবং admin-only upload policy configure করতে হবে।
4. **Courier integration:** Admin-এ courier name/tracking number manual input আছে। Pathao/Steadfast/RedX বা নির্বাচিত courier-এর API credentials ও API agreement ছাড়া automatic booking/tracking হবে না।
5. **Android app:** এই ZIP responsive web app; APK নয়। Web app পরীক্ষা করে তারপর Capacitor/React Native দিয়ে Android build ও sign করতে হবে।
6. **Customer order history:** Database policy আছে, কিন্তু customer-facing order-history page এখনো যোগ করা হয়নি।
7. **Production safety:** Admin role change, RLS, auth redirects, stock races, rate limits, privacy policy, returns/refunds, backups, error monitoring ও load tests যাচাই করতে হবে।

## ৫. Launch করার আগে checklist
- [ ] Supabase schema clean project-এ সফলভাবে run হয়েছে
- [ ] Admin role সঠিক UUID-তে দেওয়া হয়েছে
- [ ] Email signup/login ও phone OTP real device-এ পরীক্ষা
- [ ] Customer যেন অন্য customer-এর order না দেখে তা পরীক্ষা
- [ ] COD test order, stock deduction ও cancellation/refund stock-restoration policy পরীক্ষা
- [ ] Online gateway server-side callback verified না হওয়া পর্যন্ত `paid` না হয়
- [ ] Image upload, privacy/terms/return policy, support contact যোগ
- [ ] Production domain, HTTPS, deployment secrets, backups ও monitoring
- [ ] Android app build/sign এবং Play Store policy review

## গুরুত্বপূর্ণ
- Prices in BDT integer taka.
- `place_order` customer-এর browser-sent price গ্রহণ করে না; database-এর দাম ও stock ব্যবহার করে।
- এই code current environment-এ তোমার credentials দিয়ে deploy বা live integration test করা হয়নি।
