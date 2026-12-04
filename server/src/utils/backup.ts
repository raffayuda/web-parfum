import { gzipSync, gunzipSync } from 'zlib';
import { SectionTemplate } from '@prisma/client';
import { prisma } from '../db';

export const BACKUP_PAGE_SLUG = 'db-backups';
export const RETENTION_DAYS = 7;

export interface BackupStats {
  users: number;
  fragrances: number;
  orders: number;
  certifications: number;
  pages: number;
}

export interface BackupRecordMeta {
  id: string;
  name: string;
  backupDate: string;
  createdAt: string;
  trigger: 'auto' | 'manual';
  stats: BackupStats;
  sizeBytes: number;
  expiresAt: string;
}

export function getJakartaDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

async function getOrCreateBackupContainerPageId(): Promise<string> {
  const existing = await prisma.page.findUnique({
    where: { slug: BACKUP_PAGE_SLUG },
    select: { id: true },
  });

  if (existing) return existing.id;

  const created = await prisma.page.create({
    data: {
      slug: BACKUP_PAGE_SLUG,
      title: 'Database Backups',
      description: 'Snapshot backup database harian otomatis dengan retensi 7 hari.',
      isActive: false,
    },
    select: { id: true },
  });

  return created.id;
}

/**
 * Fetches backup metadata WITHOUT transferring the large compressedGzipBase64 field over the network.
 */
async function listBackupMetadataRaw(pageId: string): Promise<BackupRecordMeta[]> {
  const rows = await prisma.$queryRaw<
    Array<{
      id: string;
      name: string;
      createdAt: Date;
      meta: Record<string, any> | null;
    }>
  >`
    SELECT
      id,
      name,
      "createdAt",
      ("contentData"::jsonb - 'compressedGzipBase64') AS meta
    FROM "page_sections"
    WHERE "pageId" = ${pageId}
    ORDER BY "createdAt" DESC
  `;

  return rows.map((row) => {
    const content = row.meta || {};
    const createdDate = row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt);
    const createdAt = content.createdAt || createdDate.toISOString();
    const expiresAt =
      content.expiresAt ||
      new Date(createdDate.getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();

    return {
      id: row.id,
      name: row.name,
      backupDate: content.backupDate || getJakartaDateKey(createdDate),
      createdAt,
      trigger: content.trigger === 'auto' ? 'auto' : 'manual',
      stats: content.stats || {
        users: 0,
        fragrances: 0,
        orders: 0,
        certifications: 0,
        pages: 0,
      },
      sizeBytes: Number(content.sizeBytes) || 0,
      expiresAt,
    };
  });
}

export async function pruneExpiredBackups(retentionDays = RETENTION_DAYS): Promise<number> {
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
  const page = await prisma.page.findUnique({
    where: { slug: BACKUP_PAGE_SLUG },
    select: { id: true },
  });

  if (!page) return 0;

  const result = await prisma.pageSection.deleteMany({
    where: {
      pageId: page.id,
      createdAt: { lt: cutoff },
    },
  });

  return result.count;
}

export async function createDatabaseBackup(
  trigger: 'auto' | 'manual' = 'manual'
): Promise<BackupRecordMeta> {
  const pageId = await getOrCreateBackupContainerPageId();
  const now = new Date();
  const backupDate = getJakartaDateKey(now);

  const [usersRows, fragrancesRows, rawOrdersRows, orderItemsRows, certsRows, pagesRows, sectionsRows] =
    await Promise.all([
      prisma.$queryRaw<Array<{ row: Record<string, any> }>>`
        SELECT row_to_json(u) AS row
        FROM "users" u
        ORDER BY u."createdAt" ASC
      `,
      prisma.$queryRaw<Array<{ row: Record<string, any> }>>`
        SELECT row_to_json(f) AS row
        FROM "fragrances" f
        ORDER BY f.edition ASC
      `,
      prisma.$queryRaw<Array<{ row: Record<string, any> }>>`
        SELECT row_to_json(o) AS row
        FROM "orders" o
        ORDER BY o."createdAt" DESC
      `,
      prisma.$queryRaw<Array<{ row: Record<string, any> }>>`
        SELECT row_to_json(oi) AS row
        FROM "order_items" oi
      `,
      prisma.$queryRaw<Array<{ row: Record<string, any> }>>`
        SELECT row_to_json(c) AS row
        FROM "certifications" c
        ORDER BY c."createdAt" DESC
      `,
      prisma.$queryRaw<Array<{ row: Record<string, any> }>>`
        SELECT row_to_json(p) AS row
        FROM "pages" p
        WHERE p.slug <> ${BACKUP_PAGE_SLUG}
        ORDER BY p.slug ASC
      `,
      prisma.$queryRaw<Array<{ row: Record<string, any> }>>`
        SELECT row_to_json(ps) AS row
        FROM "page_sections" ps
        INNER JOIN "pages" p ON p.id = ps."pageId"
        WHERE p.slug <> ${BACKUP_PAGE_SLUG}
        ORDER BY ps."order" ASC
      `,
    ]);

  const users = usersRows.map((r) => r.row);
  const fragrances = fragrancesRows.map((r) => r.row);
  const certifications = certsRows.map((r) => r.row);
  const orderItems = orderItemsRows.map((r) => r.row);
  const pageSections = sectionsRows.map((r) => r.row);

  const itemsByOrderId = new Map<string, any[]>();
  for (const item of orderItems) {
    const arr = itemsByOrderId.get(item.orderId) || [];
    arr.push(item);
    itemsByOrderId.set(item.orderId, arr);
  }
  const orders = rawOrdersRows.map(({ row }) => ({
    ...row,
    items: itemsByOrderId.get(row.id) || [],
  }));

  const sectionsByPageId = new Map<string, any[]>();
  for (const sec of pageSections) {
    const arr = sectionsByPageId.get(sec.pageId) || [];
    arr.push(sec);
    sectionsByPageId.set(sec.pageId, arr);
  }
  const pagesWithSections = pagesRows.map(({ row }) => ({
    ...row,
    sections: sectionsByPageId.get(row.id) || [],
  }));

  const stats: BackupStats = {
    users: users.length,
    fragrances: fragrances.length,
    orders: orders.length,
    certifications: certifications.length,
    pages: pagesWithSections.length,
  };

  const snapshot = {
    version: '1.0',
    app: 'OMOO',
    backupDate,
    exportedAt: now.toISOString(),
    trigger,
    stats,
    tables: {
      users,
      fragrances,
      orders,
      certifications,
      pages: pagesWithSections,
    },
  };

  const compressedBuffer = gzipSync(Buffer.from(JSON.stringify(snapshot), 'utf-8'));
  const compressedGzipBase64 = compressedBuffer.toString('base64');
  const sizeBytes = compressedBuffer.length;
  const expiresAt = new Date(now.getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const created = await prisma.pageSection.create({
    data: {
      pageId,
      name: `Backup ${backupDate} (${trigger === 'auto' ? 'Otomatis' : 'Manual'})`,
      template: SectionTemplate.RICH_TEXT_MEDIA,
      order: Math.floor(now.getTime() / 1000),
      isActive: true,
      contentData: {
        backupDate,
        createdAt: now.toISOString(),
        trigger,
        stats,
        sizeBytes,
        expiresAt,
        compressedGzipBase64,
      } as any,
    },
  });

  await pruneExpiredBackups(RETENTION_DAYS);

  return {
    id: created.id,
    name: created.name,
    backupDate,
    createdAt: now.toISOString(),
    trigger,
    stats,
    sizeBytes,
    expiresAt,
  };
}

export async function ensureDailyBackupAndPrune(): Promise<{
  createdToday: boolean;
  prunedCount: number;
  todayKey: string;
}> {
  const prunedCount = await pruneExpiredBackups(RETENTION_DAYS);
  const pageId = await getOrCreateBackupContainerPageId();
  const todayKey = getJakartaDateKey();

  const metaList = await listBackupMetadataRaw(pageId);
  const hasTodayBackup = metaList.some((b) => b.backupDate === todayKey);

  if (!hasTodayBackup) {
    await createDatabaseBackup('auto');
    return { createdToday: true, prunedCount, todayKey };
  }

  return { createdToday: false, prunedCount, todayKey };
}

export async function listBackups(): Promise<BackupRecordMeta[]> {
  const page = await prisma.page.findUnique({
    where: { slug: BACKUP_PAGE_SLUG },
    select: { id: true },
  });

  if (!page) return [];
  return listBackupMetadataRaw(page.id);
}

export async function getBackupJsonById(id: string): Promise<{
  filename: string;
  jsonString: string;
} | null> {
  const section = await prisma.pageSection.findUnique({
    where: { id },
    include: { page: { select: { slug: true } } },
  });

  if (!section || section.page.slug !== BACKUP_PAGE_SLUG) {
    return null;
  }

  const content = (section.contentData as any) || {};
  if (!content.compressedGzipBase64) {
    return null;
  }

  const rawBuffer = gunzipSync(Buffer.from(content.compressedGzipBase64, 'base64'));
  const backupDate = content.backupDate || getJakartaDateKey(section.createdAt);

  return {
    filename: `omoo-db-backup-${backupDate}.json`,
    jsonString: rawBuffer.toString('utf-8'),
  };
}

export async function deleteBackupById(id: string): Promise<boolean> {
  const section = await prisma.pageSection.findUnique({
    where: { id },
    include: { page: { select: { slug: true } } },
  });

  if (!section || section.page.slug !== BACKUP_PAGE_SLUG) {
    return false;
  }

  await prisma.pageSection.delete({ where: { id } });
  return true;
}
