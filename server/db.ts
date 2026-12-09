import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'apartman.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      apartment_no TEXT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'resident', 'security')),
      is_active INTEGER NOT NULL DEFAULT 1,
      must_change_password INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_reset_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'resolved')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS parking_config (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      block_name TEXT NOT NULL,
      floor_label TEXT NOT NULL,
      total_spots INTEGER NOT NULL,
      guest_spots_count INTEGER NOT NULL DEFAULT 2
    );

    CREATE TABLE IF NOT EXISTS parking_spots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      spot_code TEXT NOT NULL UNIQUE,
      row_side TEXT NOT NULL CHECK(row_side IN ('north', 'south')),
      spot_type TEXT NOT NULL DEFAULT 'resident' CHECK(spot_type IN ('resident', 'guest')),
      status TEXT NOT NULL DEFAULT 'empty' CHECK(status IN ('empty', 'occupied')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS visitors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      resident_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      apartment_no TEXT NOT NULL,
      guest_name TEXT NOT NULL,
      visit_datetime TEXT NOT NULL,
      arrival_mode TEXT NOT NULL CHECK(arrival_mode IN ('Yaya', 'Araçlı')),
      status TEXT NOT NULL DEFAULT 'Bekleniyor' CHECK(status IN ('Bekleniyor', 'Giriş Yaptı', 'Çıkış Yaptı')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS dues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      resident_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      apartment_no TEXT NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Ödendi', 'Ödenmedi')),
      paid_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('Duyuru', 'Toplantı Kararı', 'Acil', 'Bakım')),
      content TEXT NOT NULL,
      is_public INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS polls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      closes_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS poll_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
      option_text TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS poll_votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
      apartment_no TEXT NOT NULL,
      option_id INTEGER NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
      voted_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(poll_id, apartment_no)
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      resident_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      service_type TEXT NOT NULL,
      provider_name TEXT NOT NULL,
      contact_info TEXT NOT NULL,
      comment TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS finance_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_type TEXT NOT NULL CHECK(entry_type IN ('Gelir', 'Gider')),
      category TEXT NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      amount REAL NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS maintenance_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      resident_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      apartment_no TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      is_anonymous_common INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Beklemede' CHECK(status IN ('Beklemede', 'İnceleniyor', 'Çözüldü')),
      admin_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS building_rules (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      building_name TEXT NOT NULL,
      building_address TEXT NOT NULL DEFAULT 'Çankaya Mah. 1420. Sokak No: 12, Ankara',
      total_apartments INTEGER NOT NULL DEFAULT 48,
      total_blocks INTEGER NOT NULL DEFAULT 2,
      rules_json TEXT NOT NULL,
      manager_contact_visible INTEGER NOT NULL DEFAULT 1,
      manager_display_name TEXT NOT NULL,
      manager_contact_channel TEXT NOT NULL,
      manager_office_hours TEXT NOT NULL
    );
  `);

  ensureSchemaMigrations();
  seedInitialData();
}

function ensureSchemaMigrations(): void {
  const annCols = db.prepare('PRAGMA table_info(announcements)').all() as Array<{ name: string }>;
  if (!annCols.some((c) => c.name === 'is_public')) {
    db.exec('ALTER TABLE announcements ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0;');
    db.exec('UPDATE announcements SET is_public = 1;');
  }

  const ruleCols = db.prepare('PRAGMA table_info(building_rules)').all() as Array<{ name: string }>;
  if (!ruleCols.some((c) => c.name === 'building_address')) {
    db.exec("ALTER TABLE building_rules ADD COLUMN building_address TEXT NOT NULL DEFAULT 'Çankaya Mah. 1420. Sokak No: 12, Ankara';");
  }
  if (!ruleCols.some((c) => c.name === 'total_apartments')) {
    db.exec('ALTER TABLE building_rules ADD COLUMN total_apartments INTEGER NOT NULL DEFAULT 48;');
  }
  if (!ruleCols.some((c) => c.name === 'total_blocks')) {
    db.exec('ALTER TABLE building_rules ADD COLUMN total_blocks INTEGER NOT NULL DEFAULT 2;');
  }
}

export function rebuildParkingGrid(totalSpots: number, guestSpotsCount: number): void {
  const safeTotal = Math.max(4, Math.min(48, Math.floor(totalSpots)));
  const safeGuest = Math.max(0, Math.min(safeTotal - 2, Math.floor(guestSpotsCount)));

  const existing = db.prepare('SELECT spot_code, status FROM parking_spots').all() as Array<{
    spot_code: string;
    status: 'empty' | 'occupied';
  }>;
  const statusMap = new Map<string, 'empty' | 'occupied'>();
  for (const row of existing) {
    statusMap.set(row.spot_code, row.status);
  }

  db.exec('DELETE FROM parking_spots;');
  const insertSpot = db.prepare(
    'INSERT INTO parking_spots (spot_code, row_side, spot_type, status) VALUES (?, ?, ?, ?)'
  );

  const half = Math.ceil(safeTotal / 2);
  for (let i = 1; i <= safeTotal; i++) {
    const code = 'P-' + String(i).padStart(2, '0');
    const rowSide = i <= half ? 'north' : 'south';
    const isGuest = i > safeTotal - safeGuest;
    const spotType = isGuest ? 'guest' : 'resident';
    const prevStatus = statusMap.get(code) ?? (i % 3 === 0 ? 'occupied' : 'empty');
    insertSpot.run(code, rowSide, spotType, prevStatus);
  }
}

function toLocalIsoMinute(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getFullYear() +
    '-' +
    pad(date.getMonth() + 1) +
    '-' +
    pad(date.getDate()) +
    'T' +
    pad(date.getHours()) +
    ':' +
    pad(date.getMinutes())
  );
}

function seedInitialData(): void {
  const userCountRow = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCountRow.count > 0) {
    return;
  }

  const demoPassword = process.env.SEED_DEMO_PASSWORD || 'Gunes2026!';
  const passwordHash = bcrypt.hashSync(demoPassword, 10);

  const insertUser = db.prepare(`
    INSERT INTO users (apartment_no, full_name, email, password_hash, role, is_active, must_change_password)
    VALUES (?, ?, ?, ?, ?, 1, 0)
  `);

  const adminRes = insertUser.run('Yönetim', 'Kemal Karahan', 'yonetici@gunesapartmani.local', passwordHash, 'admin');
  insertUser.run('Güvenlik', 'Serkan Demirtaş', 'guvenlik@gunesapartmani.local', passwordHash, 'security');
  const res1 = insertUser.run('Daire 1', 'Ayşe Yılmaz', 'daire1@gunesapartmani.local', passwordHash, 'resident');
  const res2 = insertUser.run('Daire 4', 'Mehmet Özkan', 'daire4@gunesapartmani.local', passwordHash, 'resident');

  const resident1Id = Number(res1.lastInsertRowid);
  const resident2Id = Number(res2.lastInsertRowid);
  void adminRes;

  // Parking config & grid (14 spots, 2 guest spots)
  db.prepare(`
    INSERT INTO parking_config (id, block_name, floor_label, total_spots, guest_spots_count)
    VALUES (1, 'A Blok Kapalı Otopark', '-1. Kat Otoparkı', 14, 2)
  `).run();
  rebuildParkingGrid(14, 2);

  // Building rules & opt-in manager contact
  const initialRules = [
    'Ortak merdiven boşlukları, sığınak ve yangın çıkışlarına eşya, bisiklet veya ayakkabılık bırakılmamalıdır.',
    'Hafta içi 22.00 - 08.00 ve hafta sonu 13.00 öncesi tadilat ve gürültülü çalışma yapılmaması rica olunur.',
    'Otoparkta belirlenen sürüş koridoruna veya araç çıkış yolunu kapatacak şekilde park edilmemelidir.',
    'Evsel atıklar yalnızca kapalı poşetler halinde 19.00 - 20.30 saatleri arasında kapı önüne çıkarılmalıdır.',
    'Asansör kabini yük taşımacılığında yalnızca koruyucu örtü takıldıktan sonra kullanılmalıdır.'
  ];
  db.prepare(`
    INSERT INTO building_rules (
      id, building_name, rules_json, manager_contact_visible,
      manager_display_name, manager_contact_channel, manager_office_hours
    ) VALUES (1, ?, ?, 1, ?, ?, ?)
  `).run(
    'Güneş Apartmanı',
    JSON.stringify(initialRules),
    'Kemal Karahan (Apartman Yöneticisi)',
    'yonetim@gunesapartmani.local · Dahili: 001',
    'Hafta içi 18.30 - 20.00 (Yönetim Odası)'
  );

  // Dues for current & previous month
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const prevMonthDate = new Date(currentYear, now.getMonth() - 1, 1);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth() + 1;

  const insertDue = db.prepare(`
    INSERT INTO dues (resident_id, apartment_no, year, month, amount, status, paid_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertDue.run(resident1Id, 'Daire 1', prevYear, prevMonth, 1450, 'Ödendi', new Date(prevYear, prevMonth - 1, 10).toISOString());
  insertDue.run(resident1Id, 'Daire 1', currentYear, currentMonth, 1600, 'Ödendi', new Date(currentYear, currentMonth - 1, 5).toISOString());
  insertDue.run(resident2Id, 'Daire 4', prevYear, prevMonth, 1450, 'Ödendi', new Date(prevYear, prevMonth - 1, 12).toISOString());
  insertDue.run(resident2Id, 'Daire 4', currentYear, currentMonth, 1600, 'Ödenmedi', null);

  // Announcements & meeting decisions
  const insertAnnouncement = db.prepare(`
    INSERT INTO announcements (title, category, content, is_public) VALUES (?, ?, ?, ?)
  `);
  insertAnnouncement.run(
    'Aralık Ayı Olağan Kat Malikleri Toplantı Kararı',
    'Toplantı Kararı',
    'Çatı oluklarının kış bakımı ve bahçe aydınlatmalarının zaman saatiyle otomatikleştirilmesi oy çokluğuyla kabul edilmiştir. Uygulama bu ay içinde tamamlanacaktır.',
    1
  );
  insertAnnouncement.run(
    'Asansör Yıllık Periyodik Güvenlik Muayenesi',
    'Bakım',
    'Makine mühendisleri odası kontrolü bu Cuma 10.00 - 12.00 saatleri arasında yapılacaktır. Kontrol süresince asansör geçici olarak servis dışı kalacaktır.',
    1
  );
  insertAnnouncement.run(
    'Hidrofor ve Su Deposu Dezenfeksiyon Programı',
    'Acil',
    'Apartman ana su deposu temizliği nedeniyle Cumartesi günü 13.00 - 15.30 saatleri arasında su kesintisi uygulanacaktır.',
    1
  );

  // Polls (1 secret vote per apartment)
  const pollRes = db.prepare(`
    INSERT INTO polls (question, is_active, closes_at) VALUES (?, 1, ?)
  `).run(
    'Apartman bahçe oturma alanına bisiklet park demiri eklenmesini onaylıyor musunuz?',
    new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const pollId = Number(pollRes.lastInsertRowid);
  const insertOption = db.prepare('INSERT INTO poll_options (poll_id, option_text) VALUES (?, ?)');
  insertOption.run(pollId, 'Evet, bahçe girişine eklensin');
  insertOption.run(pollId, 'Hayır, mevcut alan boş kalsın');
  insertOption.run(pollId, 'Kararsızım / Toplantıda görüşülsün');

  // Finance summary (only category totals, no person/apartment data)
  const insertFinance = db.prepare(`
    INSERT INTO finance_entries (entry_type, category, year, month, amount, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertFinance.run('Gelir', 'Toplanan Aidat', currentYear, currentMonth, 19200, 'Daire aidat tahsilatları toplamı');
  insertFinance.run('Gider', 'Ortak Elektrik', currentYear, currentMonth, 3450, 'Asansör ve merdiven otomatiği faturası');
  insertFinance.run('Gider', 'Temizlik/Bakım', currentYear, currentMonth, 4800, 'Haftalık bina temizliği ve sarf malzeme');
  insertFinance.run('Gider', 'Asansör Bakım', currentYear, currentMonth, 2200, 'Aylık yetkili servis sözleşme bedeli');
  insertFinance.run('Gider', 'Su ve Hidrofor', currentYear, currentMonth, 1150, 'Bahçe sulama ve ortak alan su gideri');

  // Maintenance requests
  const insertMaint = db.prepare(`
    INSERT INTO maintenance_requests (resident_id, apartment_no, category, title, description, is_anonymous_common, status, admin_note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertMaint.run(
    resident1Id,
    'Daire 1',
    'Su/Tesisat',
    'Giriş kat kalorifer kolektör vanasında damlama',
    'Daire girişindeki sayaç dolabında bulunan vanada hafif su sızıntısı fark edildi.',
    0,
    'İnceleniyor',
    'Tesisat ustası ile görüşüldü, yarın saat 14.00 için randevu oluşturuldu.'
  );
  insertMaint.run(
    resident2Id,
    'Daire 4',
    'Elektrik',
    '2. kat merdiven sensörlü lambası geç yanıyor',
    'Akşam saatlerinde sensör hareketi birkaç saniye gecikmeli algılıyor.',
    1,
    'Beklemede',
    ''
  );

  // Visitors: 2 upcoming/today active + 1 expired (auto-hidden from security)
  const inTwoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const inFourHours = new Date(now.getTime() + 4 * 60 * 60 * 1000);
  const yesterday = new Date(now.getTime() - 26 * 60 * 60 * 1000);

  const insertVisitor = db.prepare(`
    INSERT INTO visitors (resident_id, apartment_no, guest_name, visit_datetime, arrival_mode, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertVisitor.run(resident1Id, 'Daire 1', 'Hakan Tunç', toLocalIsoMinute(inTwoHours), 'Araçlı', 'Bekleniyor');
  insertVisitor.run(resident2Id, 'Daire 4', 'Zeynep Aksoy', toLocalIsoMinute(inFourHours), 'Yaya', 'Bekleniyor');
  insertVisitor.run(resident1Id, 'Daire 1', 'Burak Şen', toLocalIsoMinute(yesterday), 'Yaya', 'Çıkış Yaptı');

  // Neighbor Recommendations (anonymous display)
  const insertRec = db.prepare(`
    INSERT INTO recommendations (resident_id, service_type, provider_name, contact_info, comment, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertRec.run(
    resident1Id,
    'Kombi & Tesisat Ustası',
    'Ege Teknik Servis - Murat Usta',
    '0532 000 11 22',
    'Kombi yıllık bakımında çok özenli ve temiz çalıştı, fiyat konusunda da makul davrandı.',
    'approved'
  );
  insertRec.run(
    resident2Id,
    'Elektrik & Aydınlatma',
    'Anadolu Elektrik',
    '0533 000 33 44',
    'Sigorta kutusu yenileme işini aynı gün içinde sorunsuz tamamladı.',
    'approved'
  );
  insertRec.run(
    resident2Id,
    'Boya & Badana',
    'Özen Dekorasyon',
    '0542 000 55 66',
    'Salon boyası için temiz işçilik sundular, yönetici onayı bekliyor.',
    'pending'
  );
}
