# API Reference — SANG Group

Semua endpoint bisnis berjalan melalui Next.js Route Handlers. Endpoint terlindungi memvalidasi sesi Supabase Auth, role, dan kepemilikan di server. Data bisnis diakses melalui Prisma.

| Method | Endpoint | Keterangan |
|---|---|---|
| PATCH | `/api/account/profile` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| PATCH | `/api/admin/categories/[id]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET, POST | `/api/admin/categories` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| PATCH | `/api/admin/contact-messages/[id]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/admin/contact-messages` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| PATCH | `/api/admin/projects/[id]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET, POST | `/api/admin/projects` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/admin/properties/[id]/moderate` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/admin/properties/[id]/verify` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/admin/properties` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/admin/recap` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| PATCH | `/api/admin/users/[id]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET, POST | `/api/admin/users` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| PATCH | `/api/agent/inquiries/[id]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/agent/inquiries` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| PATCH | `/api/agent/properties/[id]/business-status` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| PATCH, DELETE | `/api/agent/properties/[id]/images/[imageId]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/agent/properties/[id]/images/complete` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| PATCH | `/api/agent/properties/[id]/images/order` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/agent/properties/[id]/images` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/agent/properties/[id]/images/sign` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/agent/properties/[id]/resubmit` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET, PATCH, DELETE | `/api/agent/properties/[id]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET, POST | `/api/agent/properties` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/auth/login` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/auth/logout` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/auth/register/buyer` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/categories` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/contact-messages` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET, POST, DELETE | `/api/favorites` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/health` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/inquiries/[id]/cancel` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET, PATCH | `/api/inquiries/[id]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET, POST | `/api/inquiries` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| PATCH | `/api/notifications/[id]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET, PATCH | `/api/notifications` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/projects/[slug]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/projects` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/properties/[slug]` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/properties` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| GET | `/api/push/public-key` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST, DELETE | `/api/push/subscriptions` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
| POST | `/api/push/test` | Route Handler; lihat implementasi untuk schema request dan bentuk respons. |
