import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

import { PrismaClient } from "@/generated/prisma/client";
import { logger } from "@/lib/logging/logger";

/**
 * Prisma dipakai hanya di server. Sampai DATABASE_URL tersedia, aplikasi tetap
 * berjalan dan modul yang membutuhkan data menampilkan keadaan "belum
 * dikonfigurasi" alih-alih gagal total.
 */

const globalForPrisma = globalThis;

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export function getDb() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL belum dikonfigurasi");
  }

  if (!globalForPrisma.__sangPrisma) {
    // Prisma 7 memakai driver adapter; tanpa ini PrismaClient tidak bisa
    // membuka koneksi sama sekali. `pg` dipakai sebagai driver PostgreSQL.
    const adapter = new PrismaPg(createPool(), {
      // Nama prepared statement harus unik global, bukan hanya unik per
      // transaksi. Tanpa ini dua transaksi paralel yang menjalankan SQL
      // identik memakai nama yang sama dan PostgreSQL menolaknya dengan
      // "prepared statement already exists".
      // `process.pid` + cap waktu juga perlu: `next build` menjalankan
      // beberapa worker process sekaligus. Tiap proses memulai penghitung dari
      // nol, jadi tanpa penanda proses dua worker bisa menghasilkan nama yang
      // sama untuk SQL yang sama di pooler Supabase (transaction mode).
      statementNameGenerator: (query) =>
        `${statementTag()}_${(globalForPrisma.__sangStatementSeq += 1)}_${hashQuery(query.sql)}`,
    });

    globalForPrisma.__sangPrisma = new PrismaClient({
      adapter,
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }

  return globalForPrisma.__sangPrisma;
}

globalForPrisma.__sangStatementSeq ??= 0;

/** Awalan nama statement yang unik per proses (aman untuk banyak worker). */
function statementTag() {
  globalForPrisma.__sangStatementTag ??=
    `sang_${process.pid.toString(36)}_${Date.now().toString(36)}`;
  return globalForPrisma.__sangStatementTag;
}

/**
 * Satu pool per proses. Pool di-cache global supaya hot reload dev server
 * tidak menumpuk koneksi, dan dipakai bersama Prisma agar batas koneksi hanya
 * satu (default `pg` = 10).
 */
function createPool() {
  if (!globalForPrisma.__sangPgPool) {
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      // Pooler Supabase menutup koneksi idle; batas waktu singkat mencegah
      // permintaan memakai socket basi.
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });

    // Tanpa listener `error`, koneksi idle yang putus bisa mematikan proses.
    // Selain dicatat, pool dibuang supaya permintaan berikutnya membuka pool
    // baru: pooler yang sedang tidak bisa dijangkau tidak membuat seluruh
    // proses terus gagal karena memakai socket basi.
    pool.on("error", (error) => {
      logger.warn(
        { event: "db.pool_idle_error", err: error?.message, code: error?.code },
        "Koneksi idle PostgreSQL terputus",
      );
      if (globalForPrisma.__sangPgPool === pool) {
        globalForPrisma.__sangPgPool = null;
        // Prisma Client di-cache terpisah dan memegang adapter lama; buang juga
        // agar `getDb()` berikutnya memasang adapter dengan pool yang baru.
        globalForPrisma.__sangPrisma = null;
      }
    });

    globalForPrisma.__sangPgPool = pool;
  }

  return globalForPrisma.__sangPgPool;
}

/** Hash pendek deterministik supaya nama statement tetap stabil per SQL. */
function hashQuery(sql) {
  let hash = 0;
  for (let index = 0; index < sql.length; index += 1) {
    hash = (hash * 31 + sql.charCodeAt(index)) | 0;
  }
  return Math.abs(hash).toString(36);
}
