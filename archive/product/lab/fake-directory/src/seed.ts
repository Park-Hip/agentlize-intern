import {
  PERSONAS,
  type Company,
  type Department,
  type EmployeeRole,
  type EmployeeType,
  type Persona,
} from '@lab/shared';

export type EmployeeDocument = Record<string, string>;

export interface SeedEmployee {
  readonly employeeId: string;
  readonly document: EmployeeDocument;
}

interface BuildOptions {
  readonly company?: Company;
  readonly departmentIds?: readonly Department[];
  readonly leaderId?: string;
  readonly employeeType?: EmployeeType;
  readonly jobTitle?: string;
}

function defaultJobTitle(department: Department, role: EmployeeRole): string {
  if (role === 'lead') return `Trưởng nhóm ${department}`;
  if (role === 'hr') return 'Chuyên viên Nhân sự';
  if (role === 'intern') return `Thực tập sinh ${department}`;
  if (role === 'shift_lead') return 'Trưởng ca CSKH';
  if (role === 'ops') return 'Vận hành game';
  if (role === 'on_duty') return 'Nhân viên trực ca';
  return `Nhân viên ${department}`;
}

function defaultLeaderId(employeeId: string, department: Department, role: EmployeeRole): string {
  if (role === 'lead' || role === 'ops') return '';
  if (role === 'shift_lead') return 'NV-22';
  if (role === 'on_duty') return 'NV-21';
  if (department === 'Vận hành' && employeeId !== 'NV-01') return 'NV-01';
  if (department === 'Kinh doanh' && employeeId !== 'NV-11') return 'NV-11';
  return '';
}

function build(
  employeeId: string,
  fullName: string,
  department: Department,
  role: EmployeeRole,
  emailLocalPart: string,
  options: BuildOptions = {},
): SeedEmployee {
  const n = employeeId.slice(3);
  const company: Company = options.company ?? (role === 'shift_lead' || role === 'ops' || role === 'on_duty' ? 'Gamota' : 'Appota');
  const departmentIds = options.departmentIds ?? [department];
  const leaderId = options.leaderId ?? defaultLeaderId(employeeId, department, role);
  const employeeType: EmployeeType = options.employeeType ?? (role === 'intern' ? 'intern' : 'full_time');
  const jobTitle = options.jobTitle ?? defaultJobTitle(department, role);
  return {
    employeeId,
    document: {
      full_name: fullName,
      department,
      department_ids: JSON.stringify(departmentIds),
      company,
      role,
      employee_type: employeeType,
      job_title: jobTitle,
      leader_id: leaderId,
      status: 'active',
      open_id: `ou_${emailLocalPart.replace(/[^a-z0-9]/gi, '_')}`,
      work_email: `${emailLocalPart}@lab.example`,
      personal_phone: `0900 555 0${n}`,
      phone_visible: 'true',
      home_address: `Số ${n} Đường Giả Định, Quận Mẫu, Thành phố Thử Nghiệm`,
    },
  };
}

function persona(p: Persona, emailLocalPart: string, options: BuildOptions = {}): SeedEmployee {
  return build(p.employeeId, p.fullName, p.department, p.role, emailLocalPart, options);
}

export const SEED_EMPLOYEES: readonly SeedEmployee[] = [
  persona(PERSONAS.quang, 'quang.tran'),
  persona(PERSONAS.nhung, 'nhung.pham'),
  persona(PERSONAS.hoa, 'hoa.nguyen'),
  persona(PERSONAS.nam, 'nam.le'),
  persona(PERSONAS.lan, 'lan.do'),
  persona(PERSONAS.minh, 'minh.vu'),
  build('NV-07', 'Bùi Thanh Tâm', 'Vận hành', 'staff', 'tam.bui'),
  build('NV-08', 'Ngô Đức Hải', 'Vận hành', 'staff', 'hai.ngo'),
  build('NV-09', 'Đặng Thu Hà', 'Vận hành', 'intern', 'ha.dang'),
  build('NV-10', 'Phan Bảo Châu', 'Vận hành', 'staff', 'chau.phan'),
  build('NV-11', 'Hoàng Gia Bảo', 'Kinh doanh', 'lead', 'bao.hoang'),
  build('NV-12', 'Lý Ngọc Anh', 'Kinh doanh', 'staff', 'anh.ly'),
  build('NV-13', 'Võ Thanh Sơn', 'Kinh doanh', 'staff', 'son.vo'),
  build('NV-14', 'Dương Mai Phương', 'Kinh doanh', 'staff', 'phuong.duong'),
  build('NV-15', 'Trịnh Công Danh', 'Kinh doanh', 'staff', 'danh.trinh'),
  build('NV-16', 'Huỳnh Kim Ngân', 'Kinh doanh', 'staff', 'ngan.huynh'),
  build('NV-17', 'Mai Anh Tuấn', 'Kinh doanh', 'staff', 'tuan.mai'),
  build('NV-18', 'Lương Thùy Dung', 'Kinh doanh', 'intern', 'dung.luong'),
  build('NV-19', 'Đinh Quốc Khánh', 'Kinh doanh', 'staff', 'khanh.dinh'),
  build('NV-20', 'Tạ Hồng Nhật', 'Kinh doanh', 'intern', 'nhat.ta'),
  build('NV-21', 'Chị Thu', 'Vận hành', 'shift_lead', 'thu.game'),
  build('NV-22', 'Anh Nam', 'Vận hành', 'ops', 'nam.ops'),
  build('NV-23', 'Nhân viên trực ca', 'Vận hành', 'on_duty', 'on-duty.game'),
];
