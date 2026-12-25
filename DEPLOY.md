# Free hosting and services

1. **Database:** create a free Postgres at neon.tech.
2. **App:** at render.com choose New > Blueprint and pick this repo (`render.yaml`). Enter:
   `DB_URL` (`jdbc:postgresql://HOST/DB?sslmode=require`), `DB_USERNAME`, `DB_PASSWORD`,
   `FRONTEND_URL` (the web site's address), `REACT_APP_API_URL` (the API's address + `/api`).
3. **Email** (e.g. Brevo free SMTP): `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT=587`, `SPRING_MAIL_USERNAME`,
   `SPRING_MAIL_PASSWORD`, `SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH=true`,
   `SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_ENABLE=true`, `APP_MAIL_FROM`.
4. **Payments:** `APP_STRIPE_SECRET_KEY` = a Stripe *test* key (`sk_test_...`). Live keys are ignored.
5. **Uploads:** free hosts wipe local files, so set the free-tier `CLOUDINARY_CLOUD_NAME`,
   `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

A new database has no accounts (demo data is dev-only): register, then promote yourself in SQL:
`update users set role = 'SUPER_ADMIN' where email = 'you@example.com';`
