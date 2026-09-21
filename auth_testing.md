## Auth testing — The Vault Barber Co. Lead Inbox

Single seeded admin, JWT (Bearer header or httpOnly cookie).

### Credentials
- Email: `shop@thevaultbarberco.com`
- Password: `VaultChair2026!`
(from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `/app/backend/.env`)

### MongoDB checks
```
mongosh
use test_database
db.users.findOne({role: "admin"}, {password_hash: 1})   // hash must start with $2b$
db.users.getIndexes()                                    // unique index on email
db.offer_leads.countDocuments()
```

### API checks
```
API=$(grep REACT_APP_BACKEND_URL /app/frontend/.env | cut -d= -f2)

# login
curl -s -X POST "$API/api/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"shop@thevaultbarberco.com","password":"VaultChair2026!"}'

# me + protected leads with Bearer
TOKEN=<token from above>
curl -s "$API/api/auth/me" -H "Authorization: Bearer $TOKEN"
curl -s "$API/api/admin/offer-leads" -H "Authorization: Bearer $TOKEN"

# unauthenticated must be 401
curl -s -o /dev/null -w '%{http_code}' "$API/api/admin/offer-leads"

# wrong password must be 401
curl -s -o /dev/null -w '%{http_code}' -X POST "$API/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"shop@thevaultbarberco.com","password":"nope"}'
```

### Brute force
6 consecutive wrong passwords for the same email should start returning 429 with a
lockout message; a successful login clears the counter.

### Frontend
`/admin/leads` — unauthenticated shows the login form (`admin-login-form`).
After logging in, the leads table (`leads-table`) lists every offer lead with name,
phone, email, preferred shop, code and date. Logout returns to the login form.
