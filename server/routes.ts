import type { Express, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db, rebuildParkingGrid } from './db.ts';
import {
  createSessionToken,
  generateTemporaryPassword,
  requireAuth,
  requireRoles,
  type AuthedRequest,
  type UserRole,
} from './auth.ts';

export type BroadcastFn = (event: { type: 'parking:changed' | 'visitors:changed'; targetRoles: UserRole[]; targetUserId?: number }) => void;

function parsePositiveInt(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function getLocalNowThreshold(hoursAgo: number): string {
  const d = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    d.getFullYear() +
    '-' +
    pad(d.getMonth() + 1) +
    '-' +
    pad(d.getDate()) +
    'T' +
    pad(d.getHours()) +
    ':' +
    pad(d.getMinutes())
  );
}

export function registerApiRoutes(app: Express, broadcast: BroadcastFn): void {
  // =========================================================================
  // 1. AUTHENTICATION (Closed portal: Login + Change Password + Forgot Password)
  // =========================================================================

  app.post('/api/auth/login', (req, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'E-posta ve şifre alanları zorunludur.' });
      return;
    }

    const user = db
      .prepare(
        `SELECT id, apartment_no, full_name, email, password_hash, role, is_active, must_change_password
         FROM users WHERE LOWER(email) = ?`
      )
      .get(email) as
      | {
          id: number;
          apartment_no: string | null;
          full_name: string;
          email: string;
          password_hash: string;
          role: UserRole;
          is_active: number;
          must_change_password: number;
        }
      | undefined;

    if (!user || user.is_active !== 1 || !bcrypt.compareSync(password, user.password_hash)) {
      res.status(401).json({ error: 'E-posta adresi veya şifre hatalı.' });
      return;
    }

    const token = createSessionToken(user.id, user.role);
    res.json({
      token,
      user: {
        id: user.id,
        apartmentNo: user.apartment_no,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.must_change_password === 1,
      },
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res: Response) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || newPassword.length < 8) {
      res.status(400).json({ error: 'Mevcut şifrenizi girmeli ve en az 8 karakterli yeni bir şifre belirlemelisiniz.' });
      return;
    }

    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.id) as
      | { password_hash: string }
      | undefined;

    if (!row || !bcrypt.compareSync(currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Mevcut şifreniz doğrulanamadı.' });
      return;
    }

    const newHash = bcrypt.hashSync(newPassword, 10);
    db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?').run(newHash, req.user!.id);

    res.json({ ok: true, message: 'Şifreniz başarıyla güncellendi.' });
  });

  app.post('/api/auth/forgot-password', (req, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) {
      res.status(400).json({ error: 'Lütfen kayıtlı e-posta adresinizi giriniz.' });
      return;
    }

    const user = db
      .prepare('SELECT id FROM users WHERE LOWER(email) = ? AND is_active = 1')
      .get(email) as { id: number } | undefined;

    if (user) {
      const existing = db
        .prepare("SELECT id FROM password_reset_requests WHERE user_id = ? AND status = 'pending'")
        .get(user.id) as { id: number } | undefined;
      if (!existing) {
        db.prepare("INSERT INTO password_reset_requests (user_id, status) VALUES (?, 'pending')").run(user.id);
      }
    }

    // Generic response prevents email enumeration
    res.json({
      ok: true,
      message:
        'E-posta adresiniz sistemde kayıtlıysa şifre sıfırlama talebiniz apartman yöneticisine iletilmiştir. Yönetici tarafından oluşturulacak tek kullanımlık geçici şifre ile giriş yapabilirsiniz.',
    });
  });

  // =========================================================================
  // 2. ADMIN USER MANAGEMENT (Strictly Admin Only)
  // =========================================================================

  app.get('/api/users', requireAuth, requireRoles('admin'), (_req: AuthedRequest, res: Response) => {
    const users = db
      .prepare(
        `SELECT u.id, u.apartment_no, u.full_name, u.email, u.role, u.is_active, u.must_change_password, u.created_at,
                EXISTS(SELECT 1 FROM password_reset_requests pr WHERE pr.user_id = u.id AND pr.status = 'pending') as has_pending_reset
         FROM users u
         ORDER BY CASE u.role WHEN 'admin' THEN 1 WHEN 'security' THEN 2 ELSE 3 END, u.apartment_no ASC, u.id ASC`
      )
      .all() as Array<{
      id: number;
      apartment_no: string | null;
      full_name: string;
      email: string;
      role: UserRole;
      is_active: number;
      must_change_password: number;
      created_at: string;
      has_pending_reset: number;
    }>;

    res.json({
      users: users.map((u) => ({
        id: u.id,
        apartmentNo: u.apartment_no,
        fullName: u.full_name,
        email: u.email,
        role: u.role,
        isActive: u.is_active === 1,
        mustChangePassword: u.must_change_password === 1,
        hasPendingReset: u.has_pending_reset === 1,
        createdAt: u.created_at,
      })),
    });
  });

  app.post('/api/users', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const role = req.body?.role as UserRole;
    const rawApartment = typeof req.body?.apartmentNo === 'string' ? req.body.apartmentNo.trim() : '';

    if (!fullName || !email || !['admin', 'resident', 'security'].includes(role)) {
      res.status(400).json({ error: 'Ad-soyad, geçerli e-posta ve rol bilgisi zorunludur.' });
      return;
    }

    if (role === 'resident' && !rawApartment) {
      res.status(400).json({ error: 'Apartman sakini için Daire No alanı zorunludur.' });
      return;
    }

    const apartmentNo = role === 'resident' ? rawApartment : role === 'security' ? 'Güvenlik' : 'Yönetim';

    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email) as { id: number } | undefined;
    if (existing) {
      res.status(409).json({ error: 'Bu e-posta adresi ile kayıtlı bir hesap zaten mevcut.' });
      return;
    }

    const tempPassword = generateTemporaryPassword();
    const passwordHash = bcrypt.hashSync(tempPassword, 10);

    const result = db
      .prepare(
        `INSERT INTO users (apartment_no, full_name, email, password_hash, role, is_active, must_change_password)
         VALUES (?, ?, ?, ?, ?, 1, 1)`
      )
      .run(apartmentNo, fullName, email, passwordHash, role);

    res.status(201).json({
      user: {
        id: Number(result.lastInsertRowid),
        apartmentNo,
        fullName,
        email,
        role,
        isActive: true,
        mustChangePassword: true,
        hasPendingReset: false,
      },
      temporaryPassword: tempPassword,
    });
  });

  app.post('/api/users/:id/reset-password', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      res.status(400).json({ error: 'Geçersiz kullanıcı kimliği.' });
      return;
    }

    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId) as { id: number } | undefined;
    if (!user) {
      res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }

    const tempPassword = generateTemporaryPassword();
    const passwordHash = bcrypt.hashSync(tempPassword, 10);

    db.prepare('UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?').run(passwordHash, userId);
    db.prepare("UPDATE password_reset_requests SET status = 'resolved', resolved_at = datetime('now') WHERE user_id = ?").run(
      userId
    );

    res.json({ temporaryPassword: tempPassword });
  });

  app.patch('/api/users/:id/status', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      res.status(400).json({ error: 'Geçersiz kullanıcı kimliği.' });
      return;
    }
    if (userId === req.user!.id) {
      res.status(400).json({ error: 'Kendi yönetici hesabınızı pasife alamazsınız.' });
      return;
    }

    const isActive = req.body?.isActive ? 1 : 0;
    const info = db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(isActive, userId);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }
    res.json({ ok: true });
  });

  app.delete('/api/users/:id', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      res.status(400).json({ error: 'Geçersiz kullanıcı kimliği.' });
      return;
    }
    if (userId === req.user!.id) {
      res.status(400).json({ error: 'Kendi yönetici hesabınızı silemezsiniz.' });
      return;
    }

    const info = db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // 3. PARKING LOT MAP (Privacy-preserving: No apartment/name/plate!)
  // =========================================================================

  app.get('/api/parking', requireAuth, requireRoles('admin', 'resident', 'security'), (_req: AuthedRequest, res: Response) => {
    const config = db
      .prepare('SELECT block_name, floor_label, total_spots, guest_spots_count FROM parking_config WHERE id = 1')
      .get() as {
      block_name: string;
      floor_label: string;
      total_spots: number;
      guest_spots_count: number;
    };

    const spots = db
      .prepare('SELECT id, spot_code, row_side, spot_type, status, updated_at FROM parking_spots ORDER BY id ASC')
      .all() as Array<{
      id: number;
      spot_code: string;
      row_side: 'north' | 'south';
      spot_type: 'resident' | 'guest';
      status: 'empty' | 'occupied';
      updated_at: string;
    }>;

    res.json({
      config: {
        blockName: config.block_name,
        floorLabel: config.floor_label,
        totalSpots: config.total_spots,
        guestSpotsCount: config.guest_spots_count,
      },
      spots: spots.map((s) => ({
        id: s.id,
        spotCode: s.spot_code,
        rowSide: s.row_side,
        spotType: s.spot_type,
        status: s.status,
        updatedAt: s.updated_at,
      })),
    });
  });

  app.patch(
    '/api/parking/:spotCode',
    requireAuth,
    requireRoles('admin', 'security'),
    (req: AuthedRequest, res: Response) => {
      const spotCode = typeof req.params.spotCode === 'string' ? req.params.spotCode.trim().toUpperCase() : '';
      const spot = db
        .prepare('SELECT id, status FROM parking_spots WHERE spot_code = ?')
        .get(spotCode) as { id: number; status: 'empty' | 'occupied' } | undefined;

      if (!spot) {
        res.status(404).json({ error: 'Park alanı bulunamadı.' });
        return;
      }

      const requestedStatus = req.body?.status;
      const nextStatus: 'empty' | 'occupied' =
        requestedStatus === 'empty' || requestedStatus === 'occupied'
          ? requestedStatus
          : spot.status === 'empty'
            ? 'occupied'
            : 'empty';

      db.prepare("UPDATE parking_spots SET status = ?, updated_at = datetime('now') WHERE id = ?").run(nextStatus, spot.id);
      broadcast({ type: 'parking:changed', targetRoles: ['admin', 'resident', 'security'] });
      res.json({ ok: true, spotCode, status: nextStatus });
    }
  );

  app.put('/api/parking/config', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const blockName = typeof req.body?.blockName === 'string' ? req.body.blockName.trim() : '';
    const floorLabel = typeof req.body?.floorLabel === 'string' ? req.body.floorLabel.trim() : '';
    const totalSpots = Number(req.body?.totalSpots);
    const guestSpotsCount = Number(req.body?.guestSpotsCount ?? 0);

    if (!blockName || !floorLabel || !Number.isInteger(totalSpots) || totalSpots < 4 || totalSpots > 48) {
      res.status(400).json({ error: 'Blok adı, kat adı ve 4 ile 48 arasında geçerli park alanı sayısı giriniz.' });
      return;
    }

    const safeGuest = Number.isInteger(guestSpotsCount) ? Math.max(0, Math.min(totalSpots - 2, guestSpotsCount)) : 0;

    db.prepare(
      'UPDATE parking_config SET block_name = ?, floor_label = ?, total_spots = ?, guest_spots_count = ? WHERE id = 1'
    ).run(blockName, floorLabel, totalSpots, safeGuest);

    rebuildParkingGrid(totalSpots, safeGuest);
    broadcast({ type: 'parking:changed', targetRoles: ['admin', 'resident', 'security'] });
    res.json({ ok: true });
  });

  // =========================================================================
  // 4. VISITORS (No plate/phone; auto-hide expired from Security!)
  // =========================================================================

  app.get('/api/visitors', requireAuth, requireRoles('admin', 'resident', 'security'), (req: AuthedRequest, res: Response) => {
    if (req.user!.role === 'resident') {
      const rows = db
        .prepare(
          `SELECT id, apartment_no, guest_name, visit_datetime, arrival_mode, status, created_at
           FROM visitors
           WHERE resident_id = ?
           ORDER BY visit_datetime DESC`
        )
        .all(req.user!.id) as Array<{
        id: number;
        apartment_no: string;
        guest_name: string;
        visit_datetime: string;
        arrival_mode: 'Yaya' | 'Araçlı';
        status: 'Bekleniyor' | 'Giriş Yaptı' | 'Çıkış Yaptı';
        created_at: string;
      }>;

      res.json({
        visitors: rows.map((v) => ({
          id: v.id,
          apartmentNo: v.apartment_no,
          guestName: v.guest_name,
          visitDatetime: v.visit_datetime,
          arrivalMode: v.arrival_mode,
          status: v.status,
          createdAt: v.created_at,
        })),
      });
      return;
    }

    if (req.user!.role === 'security') {
      // Automatically hide visitors whose scheduled date/time has passed (with 2-hour active arrival grace)
      const threshold = getLocalNowThreshold(2);
      const rows = db
        .prepare(
          `SELECT id, apartment_no, guest_name, visit_datetime, arrival_mode, status
           FROM visitors
           WHERE visit_datetime >= ? AND status != 'Çıkış Yaptı'
           ORDER BY visit_datetime ASC`
        )
        .all(threshold) as Array<{
        id: number;
        apartment_no: string;
        guest_name: string;
        visit_datetime: string;
        arrival_mode: 'Yaya' | 'Araçlı';
        status: 'Bekleniyor' | 'Giriş Yaptı' | 'Çıkış Yaptı';
      }>;

      res.json({
        visitors: rows.map((v) => ({
          id: v.id,
          apartmentNo: v.apartment_no,
          guestName: v.guest_name,
          visitDatetime: v.visit_datetime,
          arrivalMode: v.arrival_mode,
          status: v.status,
        })),
      });
      return;
    }

    // Admin view
    const rows = db
      .prepare(
        `SELECT id, apartment_no, guest_name, visit_datetime, arrival_mode, status, created_at
         FROM visitors
         ORDER BY visit_datetime DESC`
      )
      .all() as Array<{
      id: number;
      apartment_no: string;
      guest_name: string;
      visit_datetime: string;
      arrival_mode: 'Yaya' | 'Araçlı';
      status: 'Bekleniyor' | 'Giriş Yaptı' | 'Çıkış Yaptı';
      created_at: string;
    }>;

    res.json({
      visitors: rows.map((v) => ({
        id: v.id,
        apartmentNo: v.apartment_no,
        guestName: v.guest_name,
        visitDatetime: v.visit_datetime,
        arrivalMode: v.arrival_mode,
        status: v.status,
        createdAt: v.created_at,
      })),
    });
  });

  app.post('/api/visitors', requireAuth, requireRoles('resident'), (req: AuthedRequest, res: Response) => {
    const guestName = typeof req.body?.guestName === 'string' ? req.body.guestName.trim() : '';
    const visitDatetime = typeof req.body?.visitDatetime === 'string' ? req.body.visitDatetime.trim() : '';
    const arrivalMode = req.body?.arrivalMode === 'Araçlı' ? 'Araçlı' : req.body?.arrivalMode === 'Yaya' ? 'Yaya' : null;

    if (!guestName || !visitDatetime || !arrivalMode || !req.user!.apartmentNo) {
      res.status(400).json({ error: 'Misafir ad-soyad, geliş tarihi/saati ve geliş şekli zorunludur.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO visitors (resident_id, apartment_no, guest_name, visit_datetime, arrival_mode, status)
         VALUES (?, ?, ?, ?, ?, 'Bekleniyor')`
      )
      .run(req.user!.id, req.user!.apartmentNo, guestName, visitDatetime, arrivalMode);

    broadcast({ type: 'visitors:changed', targetRoles: ['admin', 'security'] });
    res.status(201).json({
      visitor: {
        id: Number(result.lastInsertRowid),
        apartmentNo: req.user!.apartmentNo,
        guestName,
        visitDatetime,
        arrivalMode,
        status: 'Bekleniyor',
      },
    });
  });

  app.patch('/api/visitors/:id/status', requireAuth, requireRoles('security', 'admin'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const status = req.body?.status;
    if (!id || !['Bekleniyor', 'Giriş Yaptı', 'Çıkış Yaptı'].includes(status)) {
      res.status(400).json({ error: 'Geçersiz misafir kaydı veya durum.' });
      return;
    }

    const info = db.prepare('UPDATE visitors SET status = ? WHERE id = ?').run(status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Misafir kaydı bulunamadı.' });
      return;
    }

    broadcast({ type: 'visitors:changed', targetRoles: ['admin', 'security', 'resident'] });
    res.json({ ok: true });
  });

  app.delete('/api/visitors/:id', requireAuth, requireRoles('resident', 'admin'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Geçersiz misafir kimliği.' });
      return;
    }

    const info =
      req.user!.role === 'resident'
        ? db.prepare('DELETE FROM visitors WHERE id = ? AND resident_id = ?').run(id, req.user!.id)
        : db.prepare('DELETE FROM visitors WHERE id = ?').run(id);

    if (info.changes === 0) {
      res.status(404).json({ error: 'Silinecek misafir kaydı bulunamadı.' });
      return;
    }
    broadcast({ type: 'visitors:changed', targetRoles: ['admin', 'security'] });
    res.json({ ok: true });
  });

  // =========================================================================
  // 5. DUES (Aidat Takibi - Resident sees strictly own resident_id!)
  // =========================================================================

  app.get('/api/dues', requireAuth, requireRoles('admin', 'resident'), (req: AuthedRequest, res: Response) => {
    if (req.user!.role === 'resident') {
      const rows = db
        .prepare(
          `SELECT id, apartment_no, year, month, amount, status, paid_at
           FROM dues
           WHERE resident_id = ?
           ORDER BY year DESC, month DESC`
        )
        .all(req.user!.id) as Array<{
        id: number;
        apartment_no: string;
        year: number;
        month: number;
        amount: number;
        status: 'Ödendi' | 'Ödenmedi';
        paid_at: string | null;
      }>;

      res.json({
        dues: rows.map((d) => ({
          id: d.id,
          apartmentNo: d.apartment_no,
          year: d.year,
          month: d.month,
          amount: d.amount,
          status: d.status,
          paidAt: d.paid_at,
        })),
      });
      return;
    }

    const rows = db
      .prepare(
        `SELECT d.id, d.resident_id, d.apartment_no, d.year, d.month, d.amount, d.status, d.paid_at,
                u.full_name as resident_name, u.is_active as resident_active
         FROM dues d
         LEFT JOIN users u ON u.id = d.resident_id
         ORDER BY d.year DESC, d.month DESC, d.apartment_no ASC`
      )
      .all() as Array<{
      id: number;
      resident_id: number;
      apartment_no: string;
      year: number;
      month: number;
      amount: number;
      status: 'Ödendi' | 'Ödenmedi';
      paid_at: string | null;
      resident_name: string | null;
      resident_active: number | null;
    }>;

    res.json({
      dues: rows.map((d) => ({
        id: d.id,
        residentId: d.resident_id,
        apartmentNo: d.apartment_no,
        residentName: d.resident_name ?? 'Ayrılan Sakin',
        residentActive: d.resident_active === 1,
        year: d.year,
        month: d.month,
        amount: d.amount,
        status: d.status,
        paidAt: d.paid_at,
      })),
    });
  });

  app.post('/api/dues/generate', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const year = Number(req.body?.year);
    const month = Number(req.body?.month);
    const amount = Number(req.body?.amount);

    if (!Number.isInteger(year) || year < 2020 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12 || !Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Geçerli yıl, ay ve aidat tutarı giriniz.' });
      return;
    }

    const activeResidents = db
      .prepare("SELECT id, apartment_no FROM users WHERE role = 'resident' AND is_active = 1")
      .all() as Array<{ id: number; apartment_no: string }>;

    const checkExisting = db.prepare('SELECT id FROM dues WHERE resident_id = ? AND year = ? AND month = ?');
    const insertDue = db.prepare(
      "INSERT INTO dues (resident_id, apartment_no, year, month, amount, status) VALUES (?, ?, ?, ?, ?, 'Ödenmedi')"
    );

    let createdCount = 0;
    for (const r of activeResidents) {
      const exists = checkExisting.get(r.id, year, month);
      if (!exists) {
        insertDue.run(r.id, r.apartment_no, year, month, amount);
        createdCount++;
      }
    }

    res.status(201).json({ ok: true, createdCount });
  });

  app.patch('/api/dues/:id', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const status = req.body?.status;
    if (!id || (status !== 'Ödendi' && status !== 'Ödenmedi')) {
      res.status(400).json({ error: 'Geçersiz aidat kaydı veya durum.' });
      return;
    }

    const paidAt = status === 'Ödendi' ? new Date().toISOString() : null;
    const info = db.prepare('UPDATE dues SET status = ?, paid_at = ? WHERE id = ?').run(status, paidAt, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Aidat kaydı bulunamadı.' });
      return;
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // 6. ANNOUNCEMENTS & POLLS (Admin & Resident ONLY)
  // =========================================================================

  app.get('/api/announcements', requireAuth, requireRoles('admin', 'resident'), (_req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare('SELECT id, title, category, content, is_public, created_at FROM announcements ORDER BY id DESC')
      .all() as Array<{
      id: number;
      title: string;
      category: string;
      content: string;
      is_public: number;
      created_at: string;
    }>;

    res.json({
      announcements: rows.map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        content: a.content,
        isPublic: a.is_public === 1,
        createdAt: a.created_at,
      })),
    });
  });

  app.post('/api/announcements', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    const isPublic = req.body?.isPublic ? 1 : 0;

    if (!title || !content || !['Duyuru', 'Toplantı Kararı', 'Acil', 'Bakım'].includes(category)) {
      res.status(400).json({ error: 'Başlık, geçerli kategori ve içerik zorunludur.' });
      return;
    }

    const info = db
      .prepare('INSERT INTO announcements (title, category, content, is_public) VALUES (?, ?, ?, ?)')
      .run(title, category, content, isPublic);

    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  app.patch('/api/announcements/:id/public', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Geçersiz duyuru kimliği.' });
      return;
    }
    const isPublic = req.body?.isPublic ? 1 : 0;
    db.prepare('UPDATE announcements SET is_public = ? WHERE id = ?').run(isPublic, id);
    res.json({ ok: true });
  });

  app.delete('/api/announcements/:id', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Geçersiz duyuru kimliği.' });
      return;
    }
    db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.get('/api/polls', requireAuth, requireRoles('admin', 'resident'), (req: AuthedRequest, res: Response) => {
    const polls = db.prepare('SELECT id, question, is_active, closes_at, created_at FROM polls ORDER BY id DESC').all() as Array<{
      id: number;
      question: string;
      is_active: number;
      closes_at: string;
      created_at: string;
    }>;

    const optionsStmt = db.prepare(`
      SELECT o.id, o.option_text, COUNT(v.id) as vote_count
      FROM poll_options o
      LEFT JOIN poll_votes v ON v.option_id = o.id
      WHERE o.poll_id = ?
      GROUP BY o.id
      ORDER BY o.id ASC
    `);
    const votedCheckStmt = db.prepare('SELECT 1 as voted FROM poll_votes WHERE poll_id = ? AND apartment_no = ?');

    const result = polls.map((p) => {
      const options = optionsStmt.all(p.id) as Array<{
        id: number;
        option_text: string;
        vote_count: number;
      }>;
      const totalVotes = options.reduce((sum, o) => sum + Number(o.vote_count), 0);
      const hasVoted = req.user!.apartmentNo ? Boolean(votedCheckStmt.get(p.id, req.user!.apartmentNo)) : false;

      return {
        id: p.id,
        question: p.question,
        isActive: p.is_active === 1,
        closesAt: p.closes_at,
        createdAt: p.created_at,
        hasVoted,
        totalVotes,
        options: options.map((o) => ({
          id: o.id,
          optionText: o.option_text,
          voteCount: Number(o.vote_count),
        })),
      };
    });

    res.json({ polls: result });
  });

  app.post('/api/polls', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const closesAt = typeof req.body?.closesAt === 'string' ? req.body.closesAt.trim() : '';
    const rawOptions = Array.isArray(req.body?.options) ? req.body.options : [];
    const options = rawOptions
      .map((o: unknown) => (typeof o === 'string' ? o.trim() : ''))
      .filter((o: string) => o.length > 0);

    if (!question || !closesAt || options.length < 2) {
      res.status(400).json({ error: 'Anket sorusu, bitiş tarihi ve en az 2 seçenek giriniz.' });
      return;
    }

    const pollInfo = db.prepare('INSERT INTO polls (question, is_active, closes_at) VALUES (?, 1, ?)').run(question, closesAt);
    const pollId = Number(pollInfo.lastInsertRowid);
    const insertOpt = db.prepare('INSERT INTO poll_options (poll_id, option_text) VALUES (?, ?)');
    for (const opt of options) {
      insertOpt.run(pollId, opt);
    }

    res.status(201).json({ id: pollId });
  });

  app.post('/api/polls/:id/vote', requireAuth, requireRoles('resident'), (req: AuthedRequest, res: Response) => {
    const pollId = parsePositiveInt(req.params.id);
    const optionId = parsePositiveInt(req.body?.optionId);
    if (!pollId || !optionId || !req.user!.apartmentNo) {
      res.status(400).json({ error: 'Geçersiz anket veya seçenek.' });
      return;
    }

    const poll = db.prepare('SELECT id, is_active FROM polls WHERE id = ?').get(pollId) as
      | { id: number; is_active: number }
      | undefined;
    if (!poll || poll.is_active !== 1) {
      res.status(400).json({ error: 'Bu anket oylamaya kapalıdır.' });
      return;
    }

    const option = db
      .prepare('SELECT id FROM poll_options WHERE id = ? AND poll_id = ?')
      .get(optionId, pollId) as { id: number } | undefined;
    if (!option) {
      res.status(400).json({ error: 'Seçenek bu ankete ait değil.' });
      return;
    }

    const existingVote = db
      .prepare('SELECT id FROM poll_votes WHERE poll_id = ? AND apartment_no = ?')
      .get(pollId, req.user!.apartmentNo);
    if (existingVote) {
      res.status(409).json({ error: 'Daireniz bu ankette zaten oy kullanmıştır.' });
      return;
    }

    db.prepare('INSERT INTO poll_votes (poll_id, apartment_no, option_id) VALUES (?, ?, ?)').run(
      pollId,
      req.user!.apartmentNo,
      optionId
    );
    res.json({ ok: true });
  });

  app.delete('/api/polls/:id', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const pollId = parsePositiveInt(req.params.id);
    if (!pollId) {
      res.status(400).json({ error: 'Geçersiz anket kimliği.' });
      return;
    }
    db.prepare('DELETE FROM polls WHERE id = ?').run(pollId);
    res.json({ ok: true });
  });

  // =========================================================================
  // 7. NEIGHBOR RECOMMENDATIONS (Strictly anonymous: "Apartman Sakini Önerisi")
  // =========================================================================

  app.get('/api/recommendations', requireAuth, requireRoles('admin', 'resident'), (req: AuthedRequest, res: Response) => {
    const rows =
      req.user!.role === 'admin'
        ? (db
            .prepare(
              'SELECT id, service_type, provider_name, contact_info, comment, status, created_at FROM recommendations ORDER BY id DESC'
            )
            .all() as Array<{
            id: number;
            service_type: string;
            provider_name: string;
            contact_info: string;
            comment: string;
            status: 'pending' | 'approved' | 'rejected';
            created_at: string;
          }>)
        : (db
            .prepare(
              "SELECT id, service_type, provider_name, contact_info, comment, status, created_at FROM recommendations WHERE status = 'approved' ORDER BY id DESC"
            )
            .all() as Array<{
            id: number;
            service_type: string;
            provider_name: string;
            contact_info: string;
            comment: string;
            status: 'pending' | 'approved' | 'rejected';
            created_at: string;
          }>);

    res.json({
      recommendations: rows.map((r) => ({
        id: r.id,
        serviceType: r.service_type,
        providerName: r.provider_name,
        contactInfo: r.contact_info,
        comment: r.comment,
        status: r.status,
        authorLabel: 'Apartman Sakini Önerisi',
        createdAt: r.created_at,
      })),
    });
  });

  app.post('/api/recommendations', requireAuth, requireRoles('resident'), (req: AuthedRequest, res: Response) => {
    const serviceType = typeof req.body?.serviceType === 'string' ? req.body.serviceType.trim() : '';
    const providerName = typeof req.body?.providerName === 'string' ? req.body.providerName.trim() : '';
    const contactInfo = typeof req.body?.contactInfo === 'string' ? req.body.contactInfo.trim() : '';
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';

    if (!serviceType || !providerName || !contactInfo || !comment) {
      res.status(400).json({ error: 'Hizmet türü, kişi/firma adı, iletişim ve yorum alanları zorunludur.' });
      return;
    }

    db.prepare(
      `INSERT INTO recommendations (resident_id, service_type, provider_name, contact_info, comment, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`
    ).run(req.user!.id, serviceType, providerName, contactInfo, comment);

    res.status(201).json({
      ok: true,
      message: 'Öneriniz anonim olarak kaydedildi ve yönetici onayına gönderildi.',
    });
  });

  app.patch('/api/recommendations/:id', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const status = req.body?.status;
    if (!id || !['approved', 'rejected', 'pending'].includes(status)) {
      res.status(400).json({ error: 'Geçersiz öneri veya onay durumu.' });
      return;
    }

    db.prepare('UPDATE recommendations SET status = ? WHERE id = ?').run(status, id);
    res.json({ ok: true });
  });

  app.delete('/api/recommendations/:id', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Geçersiz öneri kimliği.' });
      return;
    }
    db.prepare('DELETE FROM recommendations WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // =========================================================================
  // 8. FINANCE SUMMARY (Only totals by category, zero apartment/person info)
  // =========================================================================

  app.get('/api/finance', requireAuth, requireRoles('admin', 'resident'), (req: AuthedRequest, res: Response) => {
    const categoryTotals = db
      .prepare(
        `SELECT entry_type, category, year, month, SUM(amount) as total_amount
         FROM finance_entries
         GROUP BY entry_type, category, year, month
         ORDER BY year DESC, month DESC, entry_type ASC, category ASC`
      )
      .all() as Array<{
      entry_type: 'Gelir' | 'Gider';
      category: string;
      year: number;
      month: number;
      total_amount: number;
    }>;

    const totalIncome = categoryTotals
      .filter((c) => c.entry_type === 'Gelir')
      .reduce((sum, c) => sum + Number(c.total_amount), 0);
    const totalExpense = categoryTotals
      .filter((c) => c.entry_type === 'Gider')
      .reduce((sum, c) => sum + Number(c.total_amount), 0);

    const ledgerEntries =
      req.user!.role === 'admin'
        ? (db
            .prepare(
              'SELECT id, entry_type, category, year, month, amount, description FROM finance_entries ORDER BY year DESC, month DESC, id DESC'
            )
            .all() as Array<{
            id: number;
            entry_type: 'Gelir' | 'Gider';
            category: string;
            year: number;
            month: number;
            amount: number;
            description: string;
          }>)
        : [];

    res.json({
      summary: {
        totalIncome,
        totalExpense,
        cashBalance: totalIncome - totalExpense,
      },
      categories: categoryTotals.map((c) => ({
        entryType: c.entry_type,
        category: c.category,
        year: c.year,
        month: c.month,
        totalAmount: Number(c.total_amount),
      })),
      entries: ledgerEntries.map((e) => ({
        id: e.id,
        entryType: e.entry_type,
        category: e.category,
        year: e.year,
        month: e.month,
        amount: e.amount,
        description: e.description,
      })),
    });
  });

  app.post('/api/finance', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const entryType = req.body?.entryType;
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const year = Number(req.body?.year);
    const month = Number(req.body?.month);
    const amount = Number(req.body?.amount);
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

    if (
      (entryType !== 'Gelir' && entryType !== 'Gider') ||
      !category ||
      !Number.isInteger(year) ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      res.status(400).json({ error: 'Geçerli gelir/gider türü, kategori, dönem ve tutar giriniz.' });
      return;
    }

    const info = db
      .prepare('INSERT INTO finance_entries (entry_type, category, year, month, amount, description) VALUES (?, ?, ?, ?, ?, ?)')
      .run(entryType, category, year, month, amount, description);

    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  app.delete('/api/finance/:id', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Geçersiz kayıt kimliği.' });
      return;
    }
    db.prepare('DELETE FROM finance_entries WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // =========================================================================
  // 9. MAINTENANCE REQUESTS (Isolated per resident_id; anonymous common complaints)
  // =========================================================================

  app.get('/api/maintenance', requireAuth, requireRoles('admin', 'resident'), (req: AuthedRequest, res: Response) => {
    if (req.user!.role === 'resident') {
      const rows = db
        .prepare(
          `SELECT id, apartment_no, category, title, description, is_anonymous_common, status, admin_note, created_at, updated_at
           FROM maintenance_requests
           WHERE resident_id = ?
           ORDER BY id DESC`
        )
        .all(req.user!.id) as Array<{
        id: number;
        apartment_no: string;
        category: string;
        title: string;
        description: string;
        is_anonymous_common: number;
        status: 'Beklemede' | 'İnceleniyor' | 'Çözüldü';
        admin_note: string;
        created_at: string;
        updated_at: string;
      }>;

      res.json({
        requests: rows.map((r) => ({
          id: r.id,
          apartmentNo: r.apartment_no,
          category: r.category,
          title: r.title,
          description: r.description,
          isAnonymousCommon: r.is_anonymous_common === 1,
          status: r.status,
          adminNote: r.admin_note,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        })),
      });
      return;
    }

    const rows = db
      .prepare(
        `SELECT id, apartment_no, category, title, description, is_anonymous_common, status, admin_note, created_at, updated_at
         FROM maintenance_requests
         ORDER BY id DESC`
      )
      .all() as Array<{
      id: number;
      apartment_no: string;
      category: string;
      title: string;
      description: string;
      is_anonymous_common: number;
      status: 'Beklemede' | 'İnceleniyor' | 'Çözüldü';
      admin_note: string;
      created_at: string;
      updated_at: string;
    }>;

    res.json({
      requests: rows.map((r) => ({
        id: r.id,
        apartmentNo: r.is_anonymous_common === 1 ? 'Ortak Alan (Anonim)' : r.apartment_no,
        category: r.category,
        title: r.title,
        description: r.description,
        isAnonymousCommon: r.is_anonymous_common === 1,
        status: r.status,
        adminNote: r.admin_note,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })),
    });
  });

  app.post('/api/maintenance', requireAuth, requireRoles('resident'), (req: AuthedRequest, res: Response) => {
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const isAnonymousCommon = req.body?.isAnonymousCommon ? 1 : 0;

    if (!category || !title || !description || !req.user!.apartmentNo) {
      res.status(400).json({ error: 'Kategori, başlık ve açıklama alanları zorunludur.' });
      return;
    }

    const info = db
      .prepare(
        `INSERT INTO maintenance_requests (resident_id, apartment_no, category, title, description, is_anonymous_common, status)
         VALUES (?, ?, ?, ?, ?, ?, 'Beklemede')`
      )
      .run(req.user!.id, req.user!.apartmentNo, category, title, description, isAnonymousCommon);

    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  app.patch('/api/maintenance/:id', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const status = req.body?.status;
    const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim() : '';

    if (!id || !['Beklemede', 'İnceleniyor', 'Çözüldü'].includes(status)) {
      res.status(400).json({ error: 'Geçersiz arıza talebi veya durum.' });
      return;
    }

    db.prepare(
      "UPDATE maintenance_requests SET status = ?, admin_note = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(status, adminNote, id);

    res.json({ ok: true });
  });

  // =========================================================================
  // 10. BUILDING RULES & OPT-IN MANAGER CONTACT
  // =========================================================================

  app.get('/api/rules', requireAuth, requireRoles('admin', 'resident'), (req: AuthedRequest, res: Response) => {
    const row = db
      .prepare(
        `SELECT building_name, building_address, total_apartments, total_blocks,
                rules_json, manager_contact_visible, manager_display_name,
                manager_contact_channel, manager_office_hours
         FROM building_rules WHERE id = 1`
      )
      .get() as {
      building_name: string;
      building_address: string;
      total_apartments: number;
      total_blocks: number;
      rules_json: string;
      manager_contact_visible: number;
      manager_display_name: string;
      manager_contact_channel: string;
      manager_office_hours: string;
    };

    const showContact = row.manager_contact_visible === 1 || req.user!.role === 'admin';

    res.json({
      buildingName: row.building_name,
      buildingAddress: row.building_address,
      totalApartments: row.total_apartments,
      totalBlocks: row.total_blocks,
      rules: JSON.parse(row.rules_json) as string[],
      managerContactVisible: row.manager_contact_visible === 1,
      managerContact: showContact
        ? {
            displayName: row.manager_display_name,
            contactChannel: row.manager_contact_channel,
            officeHours: row.manager_office_hours,
          }
        : null,
    });
  });

  app.put('/api/rules', requireAuth, requireRoles('admin'), (req: AuthedRequest, res: Response) => {
    const buildingName = typeof req.body?.buildingName === 'string' ? req.body.buildingName.trim() : '';
    const buildingAddress =
      typeof req.body?.buildingAddress === 'string' && req.body.buildingAddress.trim()
        ? req.body.buildingAddress.trim()
        : 'Çankaya Mah. 1420. Sokak No: 12, Ankara';
    const rawRules = Array.isArray(req.body?.rules) ? req.body.rules : [];
    const rules = rawRules.map((r: unknown) => (typeof r === 'string' ? r.trim() : '')).filter((r: string) => r.length > 0);
    const managerContactVisible = req.body?.managerContactVisible ? 1 : 0;
    const managerDisplayName = typeof req.body?.managerDisplayName === 'string' ? req.body.managerDisplayName.trim() : '';
    const managerContactChannel =
      typeof req.body?.managerContactChannel === 'string' ? req.body.managerContactChannel.trim() : '';
    const managerOfficeHours = typeof req.body?.managerOfficeHours === 'string' ? req.body.managerOfficeHours.trim() : '';

    if (!buildingName || rules.length === 0) {
      res.status(400).json({ error: 'Apartman adı ve en az 1 kural maddesi gereklidir.' });
      return;
    }

    db.prepare(
      `UPDATE building_rules
       SET building_name = ?, building_address = ?, rules_json = ?, manager_contact_visible = ?,
           manager_display_name = ?, manager_contact_channel = ?, manager_office_hours = ?
       WHERE id = 1`
    ).run(
      buildingName,
      buildingAddress,
      JSON.stringify(rules),
      managerContactVisible,
      managerDisplayName,
      managerContactChannel,
      managerOfficeHours
    );

    res.json({ ok: true });
  });

  // =========================================================================
  // 11. PUBLIC LANDING PAGE OVERVIEW (Strictly non-sensitive public info)
  // =========================================================================

  app.get('/api/public/overview', (_req, res: Response) => {
    const rulesRow = db
      .prepare(
        `SELECT building_name, building_address, total_apartments, total_blocks,
                manager_contact_visible, manager_display_name, manager_contact_channel, manager_office_hours
         FROM building_rules WHERE id = 1`
      )
      .get() as {
      building_name: string;
      building_address: string;
      total_apartments: number;
      total_blocks: number;
      manager_contact_visible: number;
      manager_display_name: string;
      manager_contact_channel: string;
      manager_office_hours: string;
    };

    const parkingRow = db.prepare('SELECT total_spots FROM parking_config WHERE id = 1').get() as {
      total_spots: number;
    };

    const publicAnnouncements = db
      .prepare(
        `SELECT id, title, category, content, created_at
         FROM announcements
         WHERE is_public = 1
         ORDER BY id DESC
         LIMIT 3`
      )
      .all() as Array<{
      id: number;
      title: string;
      category: string;
      content: string;
      created_at: string;
    }>;

    res.json({
      buildingName: rulesRow.building_name,
      buildingAddress: rulesRow.building_address,
      stats: {
        totalApartments: rulesRow.total_apartments,
        totalParkingSpots: parkingRow?.total_spots ?? 14,
        totalBlocks: rulesRow.total_blocks,
      },
      publicAnnouncements: publicAnnouncements.map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        content: a.content,
        createdAt: a.created_at,
      })),
      managerContact:
        rulesRow.manager_contact_visible === 1
          ? {
              displayName: rulesRow.manager_display_name,
              contactChannel: rulesRow.manager_contact_channel,
              officeHours: rulesRow.manager_office_hours,
            }
          : null,
    });
  });
}
