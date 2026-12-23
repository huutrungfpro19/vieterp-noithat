import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { hashPassword } from './auth';

const DB_PATH = path.join(process.cwd(), 'erp-data.sqlite');

declare global {
  var __erpDb: DatabaseSync | undefined;
}

function createSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      manager_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      role_code TEXT NOT NULL,
      department_id TEXT NOT NULL REFERENCES departments(id),
      phone TEXT NOT NULL,
      password_hash TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_code);
    CREATE INDEX IF NOT EXISTS idx_users_dept ON users(department_id);

    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id),
      employee_code TEXT UNIQUE NOT NULL,
      position TEXT NOT NULL,
      join_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'WORKING'
    );

    CREATE TABLE IF NOT EXISTS leave_requests (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL REFERENCES employees(id),
      leave_type TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendance_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      work_date TEXT NOT NULL,
      check_in TEXT,
      check_out TEXT,
      status TEXT NOT NULL DEFAULT 'WORKING',
      UNIQUE(user_id, work_date)
    );

    CREATE TABLE IF NOT EXISTS interior_projects (
      id TEXT PRIMARY KEY,
      project_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      architect_name TEXT NOT NULL,
      supervisor_name TEXT NOT NULL,
      stage TEXT NOT NULL DEFAULT 'SURVEY',
      budget REAL NOT NULL,
      progress_pct INTEGER NOT NULL DEFAULT 10,
      deadline TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS work_orders (
      id TEXT PRIMARY KEY,
      work_code TEXT UNIQUE NOT NULL,
      project_id TEXT NOT NULL REFERENCES interior_projects(id),
      item_name TEXT NOT NULL,
      material_summary TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      stage TEXT NOT NULL DEFAULT 'PENDING',
      workshop_team TEXT NOT NULL,
      due_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      unit TEXT NOT NULL,
      unit_price REAL NOT NULL,
      stock_qty INTEGER NOT NULL,
      min_stock_alert INTEGER NOT NULL,
      warehouse_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id),
      movement_type TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      reference_code TEXT NOT NULL,
      note TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      tax_code TEXT NOT NULL,
      address TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sales_orders (
      id TEXT PRIMARY KEY,
      order_code TEXT UNIQUE NOT NULL,
      customer_id TEXT NOT NULL REFERENCES customers(id),
      created_by_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      total_amount REAL NOT NULL,
      item_count INTEGER NOT NULL DEFAULT 1,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      tx_code TEXT UNIQUE NOT NULL,
      tx_type TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT NOT NULL,
      reference_code TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_name TEXT NOT NULL,
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

function seedIfEmpty(db: DatabaseSync) {
  const row = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (row.cnt > 0) return;

  const now = new Date();
  const isoAgo = (hours: number) => new Date(now.getTime() - hours * 3600_000).toISOString();

  const depts = [
    { id: 'dept-bgd', code: 'BGD', name: 'Ban Giám Đốc', managerName: 'Nguyễn Minh Quân' },
    { id: 'dept-tk', code: 'TK', name: 'Phòng Thiết Kế & Kiến Trúc', managerName: 'Trần Thu Hà' },
    { id: 'dept-xsx', code: 'XSX', name: 'Xưởng Sản Xuất Nội Thất', managerName: 'Lê Hoàng Nam' },
    { id: 'dept-tc', code: 'TC', name: 'Đội Thi Công Công Trình', managerName: 'Phạm Quốc Huy' },
    { id: 'dept-kv', code: 'KV', name: 'Kho Vật Tư & Phụ Kiện', managerName: 'Đỗ Thanh Tùng' },
    { id: 'dept-kt', code: 'KT', name: 'Phòng Kế Toán Công Trình', managerName: 'Vũ Đức Thịnh' },
  ];

  const insertDept = db.prepare(
    'INSERT INTO departments (id, code, name, manager_name) VALUES (?, ?, ?, ?)',
  );
  for (const d of depts) {
    insertDept.run(d.id, d.code, d.name, d.managerName);
  }

  const lastNames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ'];
  const middleNames = ['Minh', 'Thu', 'Hoàng', 'Ngọc', 'Đức', 'Quốc', 'Thanh', 'Anh', 'Gia', 'Bảo'];
  const firstNames = ['Quân', 'Hà', 'Nam', 'Lan', 'Thịnh', 'Bảo', 'Huy', 'Trang', 'Linh', 'Tùng', 'Dũng', 'Vy', 'Phúc', 'Nhi'];

  const defaultPasswordHash = hashPassword(process.env.ERP_SEED_PASSWORD || '123456');

  const insertUser = db.prepare(
    `INSERT INTO users (id, email, full_name, role_code, department_id, phone, password_hash, is_active, last_login_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertEmp = db.prepare(
    `INSERT INTO employees (id, user_id, employee_code, position, join_date, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );

  // Seed 120 users (>100 users across design, workshop, construction, warehouse, accounting)
  const employeeIds: string[] = [];
  for (let i = 1; i <= 120; i++) {
    const uid = `user-${String(i).padStart(3, '0')}`;
    const eid = `emp-${String(i).padStart(3, '0')}`;
    employeeIds.push(eid);

    let fullName: string;
    let roleCode: string;
    let deptId: string;
    let position: string;

    if (i === 1) {
      fullName = 'Đặng Quốc Bảo';
      roleCode = 'ADMIN';
      deptId = 'dept-bgd';
      position = 'Quản trị hệ thống ERP';
    } else if (i === 2) {
      fullName = 'Nguyễn Minh Quân';
      roleCode = 'DIRECTOR';
      deptId = 'dept-bgd';
      position = 'Giám đốc Điều hành';
    } else if (i === 3) {
      fullName = 'Trần Thu Hà';
      roleCode = 'SALES';
      deptId = 'dept-tk';
      position = 'Kiến trúc sư trưởng & Kinh doanh';
    } else if (i === 4) {
      fullName = 'Lê Hoàng Nam';
      roleCode = 'MANAGER';
      deptId = 'dept-xsx';
      position = 'Quản đốc Xưởng Sản Xuất';
    } else if (i === 5) {
      fullName = 'Vũ Đức Thịnh';
      roleCode = 'ACCOUNTANT';
      deptId = 'dept-kt';
      position = 'Kế toán trưởng Công trình';
    } else if (i === 6) {
      fullName = 'Đỗ Thanh Tùng';
      roleCode = 'WAREHOUSE';
      deptId = 'dept-kv';
      position = 'Thủ kho Vật tư & Phụ kiện';
    } else {
      const ln = lastNames[i % lastNames.length];
      const mn = middleNames[(i * 3) % middleNames.length];
      const fn = firstNames[(i * 7) % firstNames.length];
      fullName = `${ln} ${mn} ${fn}`;
      const dept = depts[i % depts.length];
      deptId = dept.id;
      if (dept.code === 'TK') {
        roleCode = i % 3 === 0 ? 'SALES' : 'STAFF';
        position = i % 3 === 0 ? 'Chuyên viên Tư vấn Thiết kế' : 'Kiến trúc sư 3D / Bóc tách BOQ';
      } else if (dept.code === 'XSX') {
        roleCode = i % 10 === 0 ? 'MANAGER' : 'STAFF';
        position = i % 2 === 0 ? 'Thợ mộc kỹ thuật / CNC' : 'Thợ sơn PU & Hoàn thiện';
      } else if (dept.code === 'TC') {
        roleCode = i % 8 === 0 ? 'MANAGER' : 'STAFF';
        position = i % 4 === 0 ? 'Giám sát Công trình' : 'Thợ lắp đặt Nội thất';
      } else if (dept.code === 'KV') {
        roleCode = 'WAREHOUSE';
        position = 'Nhân viên Kho Vật tư';
      } else if (dept.code === 'KT') {
        roleCode = 'ACCOUNTANT';
        position = 'Kế toán Công nợ & Dự toán';
      } else {
        roleCode = 'STAFF';
        position = 'Trợ lý Dự án';
      }
    }

    const email = `nv${String(i).padStart(3, '0')}@noithat-erp.vn`;
    const phone = `09${String(10000000 + i * 1357).slice(0, 8)}`;
    const isActive = i % 25 === 0 ? 0 : 1;
    const lastLogin = isActive ? isoAgo((i % 48) + 1) : null;
    const createdAt = isoAgo(24 * (30 + (i % 60)));

    insertUser.run(uid, email, fullName, roleCode, deptId, phone, defaultPasswordHash, isActive, lastLogin, createdAt);
    insertEmp.run(
      eid,
      uid,
      `NV-${String(i).padStart(4, '0')}`,
      position,
      `2025-${String((i % 12) + 1).padStart(2, '0')}-15`,
      isActive ? 'WORKING' : 'ON_LEAVE',
    );
  }

  // Leave requests
  const insertLeave = db.prepare(
    `INSERT INTO leave_requests (id, employee_id, leave_type, start_date, end_date, reason, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertLeave.run(randomUUID(), employeeIds[6], 'ANNUAL', '2026-12-10', '2026-12-12', 'Nghỉ phép năm cùng gia đình', 'PENDING', isoAgo(5));
  insertLeave.run(randomUUID(), employeeIds[9], 'REMOTE', '2026-12-09', '2026-12-09', 'Render phối cảnh 3D tại nhà', 'PENDING', isoAgo(12));
  insertLeave.run(randomUUID(), employeeIds[14], 'SICK', '2026-12-07', '2026-12-08', 'Khám sức khỏe định kỳ', 'APPROVED', isoAgo(26));

  // Interior Design & Construction Projects
  const insertProj = db.prepare(
    `INSERT INTO interior_projects (id, project_code, name, customer_name, architect_name, supervisor_name, stage, budget, progress_pct, deadline, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertProj.run('proj-1', 'DA-2026-001', 'Biệt thự Vinhomes Riverside — Hoa Lan 08', 'Anh Hoàng Minh Tuấn', 'Trần Thu Hà', 'Phạm Quốc Huy', 'PRODUCTION', 1450000000, 65, '2026-12-28', 'Đã chốt 3D & BOQ, xưởng đang gia công hệ tủ gỗ Óc chó', isoAgo(72));
  insertProj.run('proj-2', 'DA-2026-002', 'Văn phòng TechHub Tower (1.200m2)', 'Công ty CP Công Nghệ TechHub', 'Nguyễn Gia Linh', 'Phạm Quốc Huy', 'INSTALLATION', 2380000000, 85, '2026-12-18', 'Đang lắp đặt vách tiêu âm, bàn họp và quầy lễ tân', isoAgo(120));
  insertProj.run('proj-3', 'DA-2026-003', 'Căn hộ Penthouse Estella Heights', 'Chị Lê Bảo Ngọc', 'Trần Thu Hà', 'Đặng Thanh Dũng', 'DESIGN_3D', 890000000, 35, '2027-01-15', 'Đang chỉnh sửa phối cảnh phòng bếp Acrylic & đảo đá', isoAgo(24));
  insertProj.run('proj-4', 'DA-2026-004', 'Showroom Thời trang Heritage Boutique', 'Heritage Fashion Group', 'Nguyễn Gia Linh', 'Đặng Thanh Dũng', 'SURVEY', 620000000, 15, '2027-01-25', 'Mới đo đạc hiện trạng mặt bằng và kiểm tra MEP', isoAgo(6));

  // Workshop Work Orders (Lệnh sản xuất xưởng)
  const insertWO = db.prepare(
    `INSERT INTO work_orders (id, work_code, project_id, item_name, material_summary, quantity, stage, workshop_team, due_date, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertWO.run('wo-1', 'LSX-2026-001', 'proj-1', 'Hệ tủ bếp trên dưới + Đảo bếp', 'MDF lõi xanh An Cường 17mm, Acrylic bóng gương, Ray Blum', 1, 'FINISHING', 'Tổ Sơn PU & Hoàn thiện', '2026-12-16', isoAgo(48));
  insertWO.run('wo-2', 'LSX-2026-002', 'proj-1', 'Giường ngủ Master & Tủ áo cánh kính', 'Gỗ Óc chó Bắc Mỹ, Kính cường lực trà, Bản lề Hafele', 2, 'ASSEMBLY', 'Tổ Mộc Kỹ thuật 1', '2026-12-19', isoAgo(36));
  insertWO.run('wo-3', 'LSX-2026-003', 'proj-2', 'Cụm bàn làm việc 24 chỗ & Vách Veneer', 'MDF chống ẩm phủ Veneer Sồi, Khung sắt sơn tĩnh điện', 6, 'QC_PASSED', 'Tổ Mộc Công nghiệp CNC', '2026-12-10', isoAgo(90));
  insertWO.run('wo-4', 'LSX-2026-004', 'proj-1', 'Kệ TV & Vách lam gỗ phòng khách', 'Gỗ Óc chó xẻ sấy 25mm, Sơn PU 2K mờ 50%', 1, 'CUTTING', 'Tổ CNC Pha phôi', '2026-12-22', isoAgo(10));

  // Furniture Materials & Hardware Inventory
  const products = [
    { id: 'prod-1', sku: 'VAN-MDF-17', name: 'Ván MDF lõi xanh chống ẩm An Cường 17mm', category: 'Ván công nghiệp', unit: 'Tấm', price: 680000, qty: 185, min: 50, wh: 'Kho Xưởng Bình Dương' },
    { id: 'prod-2', sku: 'GO-OCCHO-25', name: 'Gỗ Óc chó Bắc Mỹ (Walnut) xẻ sấy 25mm', category: 'Gỗ tự nhiên', unit: 'm3', price: 32500000, qty: 4, min: 6, wh: 'Kho Gỗ Tự Nhiên' },
    { id: 'prod-3', sku: 'BEMAT-ACR-01', name: 'Tấm Acrylic bóng gương Noline 1220x2440', category: 'Bề mặt phủ', unit: 'Tấm', price: 1450000, qty: 48, min: 15, wh: 'Kho Xưởng Bình Dương' },
    { id: 'prod-4', sku: 'PK-BLUM-01', name: 'Bản lề giảm chấn Blum Clip Top (Cặp)', category: 'Phụ kiện kim khí', unit: 'Cặp', price: 195000, qty: 32, min: 50, wh: 'Kho Phụ Kiện' },
    { id: 'prod-5', sku: 'PK-RAY-02', name: 'Ray trượt âm giảm chấn Hafele 450mm', category: 'Phụ kiện kim khí', unit: 'Bộ', price: 420000, qty: 94, min: 30, wh: 'Kho Phụ Kiện' },
    { id: 'prod-6', sku: 'SON-PU-2K', name: 'Sơn PU 2K hệ dung môi (Thùng 20L)', category: 'Hóa chất & Sơn', unit: 'Thùng', price: 3800000, qty: 5, min: 8, wh: 'Kho Sơn & Hoàn thiện' },
    { id: 'prod-7', sku: 'TP-SOFA-L', name: 'Sofa Da Bò Ý chữ L (Thành phẩm trưng bày)', category: 'Thành phẩm', unit: 'Bộ', price: 46000000, qty: 3, min: 2, wh: 'Kho Showroom Q2' },
  ];
  const insertProduct = db.prepare(
    `INSERT INTO products (id, sku, name, category, unit, unit_price, stock_qty, min_stock_alert, warehouse_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const p of products) {
    insertProduct.run(p.id, p.sku, p.name, p.category, p.unit, p.price, p.qty, p.min, p.wh);
  }

  // Stock movements
  const insertMove = db.prepare(
    `INSERT INTO stock_movements (id, product_id, movement_type, quantity, reference_code, note, actor_name, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertMove.run(randomUUID(), 'prod-1', 'OUT', 45, 'PXK-2026-201', 'Xuất ván MDF cắt CNC cho lệnh SX LSX-2026-001', 'Đỗ Thanh Tùng', isoAgo(28));
  insertMove.run(randomUUID(), 'prod-2', 'OUT', 2, 'PXK-2026-202', 'Xuất gỗ Óc chó gia công giường Master DA-2026-001', 'Đỗ Thanh Tùng', isoAgo(16));
  insertMove.run(randomUUID(), 'prod-5', 'IN', 60, 'PNK-2026-118', 'Nhập bổ sung ray trượt Hafele từ nhà cung cấp', 'Đỗ Thanh Tùng', isoAgo(8));

  // Customers (Chủ đầu tư / Đối tác thi công)
  const customers = [
    { id: 'cust-1', code: 'CĐT-001', name: 'Anh Hoàng Minh Tuấn (Biệt thự Hoa Lan)', email: 'tuan.hm@gmail.com', phone: '0912345678', tax: '8012345678', addr: 'Vinhomes Riverside, Long Biên, Hà Nội' },
    { id: 'cust-2', code: 'CĐT-002', name: 'Công ty CP Công Nghệ TechHub', email: 'admin@techhub.vn', phone: '02838221100', tax: '0301234567', addr: 'Quận 1, TP.HCM' },
    { id: 'cust-3', code: 'CĐT-003', name: 'Chị Lê Bảo Ngọc (Estella Heights)', email: 'ngoc.lebao@gmail.com', phone: '0987654321', tax: '8098765432', addr: 'TP. Thủ Đức, TP.HCM' },
    { id: 'cust-4', code: 'CĐT-004', name: 'Heritage Fashion Group', email: 'projects@heritage.vn', phone: '02439445566', tax: '0109876543', addr: 'Hoàn Kiếm, Hà Nội' },
  ];
  const insertCust = db.prepare(
    `INSERT INTO customers (id, code, name, email, phone, tax_code, address) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const c of customers) {
    insertCust.run(c.id, c.code, c.name, c.email, c.phone, c.tax, c.addr);
  }

  // Sales Orders / Hợp đồng Thi công & Cung cấp Nội thất
  const insertOrder = db.prepare(
    `INSERT INTO sales_orders (id, order_code, customer_id, created_by_name, status, total_amount, item_count, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertOrder.run('ord-1', 'HD-2026-001', 'cust-2', 'Trần Thu Hà', 'SHIPPED', 2380000000, 1, 'Hợp đồng thiết kế & thi công trọn gói VP TechHub', isoAgo(96));
  insertOrder.run('ord-2', 'HD-2026-002', 'cust-1', 'Trần Thu Hà', 'APPROVED', 1450000000, 1, 'Hợp đồng nội thất gỗ Óc chó Biệt thự Hoa Lan 08', isoAgo(48));
  insertOrder.run('ord-3', 'HD-2026-003', 'cust-3', 'Trần Thu Hà', 'PENDING', 890000000, 1, 'Chờ duyệt phụ lục BOQ phòng bếp & phòng ngủ', isoAgo(12));
  insertOrder.run('ord-4', 'HD-2026-004', 'cust-4', 'Nguyễn Gia Linh', 'PENDING', 620000000, 1, 'Báo giá thi công quầy kệ Showroom Heritage', isoAgo(3));

  // Finance transactions
  const insertTx = db.prepare(
    `INSERT INTO transactions (id, tx_code, tx_type, category, amount, description, reference_code, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertTx.run(randomUUID(), 'PT-2026-051', 'INCOME', 'Tạm ứng Hợp đồng', 952000000, 'Thu tạm ứng 40% HĐ TechHub Tower (HD-2026-001)', 'HD-2026-001', isoAgo(72));
  insertTx.run(randomUUID(), 'PT-2026-052', 'INCOME', 'Tạm ứng Hợp đồng', 580000000, 'Thu tạm ứng 40% Biệt thự Hoa Lan 08 (HD-2026-002)', 'HD-2026-002', isoAgo(30));
  insertTx.run(randomUUID(), 'PC-2026-031', 'EXPENSE', 'Mua vật tư gỗ', 245000000, 'Thanh toán gỗ Óc chó & ván MDF An Cường cho xưởng', 'PNK-2026-118', isoAgo(24));
  insertTx.run(randomUUID(), 'PC-2026-032', 'EXPENSE', 'Nhân công công trình', 85000000, 'Tạm ứng chi phí lắp đặt đội thi công TechHub', 'DA-2026-002', isoAgo(10));

  // Audit logs
  const insertAudit = db.prepare(
    `INSERT INTO audit_logs (id, actor_name, action, entity, entity_id, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  insertAudit.run(randomUUID(), 'Đặng Quốc Bảo', 'SYSTEM_INIT', 'PLATFORM', 'VIETERP-INTERIOR', 'Khởi tạo ERP ngành Thiết kế - Thi công - Sản xuất Nội thất (120 nhân sự)', isoAgo(72));
  insertAudit.run(randomUUID(), 'Lê Hoàng Nam', 'WORK_ORDER_QC', 'WORK_ORDER', 'LSX-2026-003', 'Xác nhận QC đạt chuẩn cụm bàn Veneer TechHub Tower', isoAgo(14));
  insertAudit.run(randomUUID(), 'Trần Thu Hà', 'PROJECT_STAGE', 'PROJECT', 'DA-2026-001', 'Chuyển dự án Biệt thự Hoa Lan 08 sang giai đoạn Sản xuất tại xưởng', isoAgo(6));
}

export function getDb(): DatabaseSync {
  if (!globalThis.__erpDb) {
    const db = new DatabaseSync(DB_PATH);
    createSchema(db);
    try {
      db.exec('ALTER TABLE users ADD COLUMN password_hash TEXT');
    } catch {
      // column already exists
    }
    seedIfEmpty(db);
    globalThis.__erpDb = db;
  }
  return globalThis.__erpDb;
}

export function writeAuditLog(
  actorName: string,
  action: string,
  entity: string,
  entityId: string,
  detail: string,
) {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (id, actor_name, action, entity, entity_id, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(randomUUID(), actorName, action, entity, entityId, detail, new Date().toISOString());
}
