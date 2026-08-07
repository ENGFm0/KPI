'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

// قاموس الترجمة — عربي (افتراضي) + إنجليزي
export const DICT = {
  ar: {
    appName: 'إنجاز', tagline: 'الكفاءة الهادئة',
    login: 'تسجيل الدخول', username: 'اسم المستخدم', password: 'كلمة المرور',
    enterUsername: 'أدخل اسم المستخدم', enterPassword: 'أدخل كلمة المرور',
    loginSubtitle: 'سجّل دخولك لمتابعة مهامك بكفاءة', secureLogin: 'دخول آمن',
    dashboard: 'لوحة القيادة', tasks: 'المهام والخطط', employees: 'إدارة الموظفين',
    toolsKpis: 'الأداء والمؤشرات', profile: 'الملف الشخصي', logout: 'تسجيل الخروج',
    welcome: 'مرحبًا', overview: 'نظرة عامة على أدائك ومهامك',
    overallKpi: 'مؤشر الأداء العام', todayTasks: 'مهام اليوم', annualPlans: 'الخطط السنوية',
    completed: 'مكتمل', addTask: 'إضافة مهمة', addPlan: 'إضافة خطة', myTasks: 'المهام', myPlans: 'خططي الشخصية',
    myKpis: 'مؤشراتي', teamBoard: 'لوحة الفريق', members: 'عدد الموظفين', avgAttainment: 'متوسط تحقيق المؤشرات',
    tasksCompleted: 'المهام المنجزة', atRisk: 'تحتاج مراجعة', activeKpis: 'المؤشرات النشطة',
    teamRoster: 'قائمة الفريق', onboardEmployee: 'إضافة موظف', fullName: 'الاسم الكامل',
    jobTitle: 'المسمى الوظيفي', tempPassword: 'كلمة المرور المؤقتة', generateNew: 'توليد جديد',
    createRecord: 'إنشاء الحساب', orgRoles: 'المسميات الوظيفية', newRoleName: 'اسم مسمى جديد', addRole: 'إضافة',
    status: 'الحالة', active: 'نشط', inactive: 'معطّل', action: 'إجراء', employee: 'موظف', admin: 'مدير',
    kpiTitle: 'عنوان المؤشر', target: 'المستهدف', current: 'الحالي', unit: 'الوحدة', period: 'الفترة',
    assignIndividual: 'فرد', assignGroup: 'مجموعة (حسب المسمى)', assignEmployeeKpi: 'إضافة مؤشر للموظفين',
    linkKpi: 'احتساب المهمة ضمن مؤشر KPI', selectKpi: 'اختر المؤشر', due: 'الموعد',
    today: 'اليوم', tomorrow: 'غدًا', noDate: 'بلا موعد', afterWeek: 'بعد أسبوع', save: 'حفظ', cancel: 'إلغاء',
    add: 'إضافة', edit: 'تعديل', delete: 'حذف', priority: 'الأولوية',
    low: 'منخفضة', medium: 'متوسطة', high: 'عالية', critical: 'حرجة',
    changePassword: 'تغيير كلمة المرور', currentPassword: 'كلمة المرور الحالية', newPassword: 'كلمة المرور الجديدة',
    accountSettings: 'إعدادات الحساب', appearance: 'المظهر واللغة', language: 'اللغة', theme: 'الوضع',
    lightMode: 'نهاري', darkMode: 'ليلي', arabic: 'العربية', english: 'الإنجليزية', saveChanges: 'حفظ التغييرات',
    mustChangeTitle: 'يجب تغيير كلمة المرور', mustChangeHint: 'هذه أول مرة تسجّل فيها الدخول — اختر كلمة مرور جديدة للمتابعة.',
    connected: 'الخادم المحلي: متصل', offline: 'انقطع الاتصال', checking: 'جارٍ الفحص',
    resetPassword: 'إعادة تعيين كلمة المرور', copy: 'نسخ', copied: 'تم النسخ', done: 'تم',
    tempPwNotice: 'سلّم كلمة المرور المؤقتة للموظف — سيُطلب منه تغييرها عند أول دخول.',
    loading: 'جارٍ التحميل...', noData: 'لا توجد بيانات', error: 'حدث خطأ', retry: 'إعادة المحاولة',
    noKpis: 'لا توجد مؤشرات بعد', noTasks: 'لا توجد مهام', noPlans: 'لا توجد خطط', empName: 'الموظف',
    perf: 'الأداء', overdue: 'متأخرة', save2: 'حفظ',
  },
  en: {
    appName: 'Enjaz', tagline: 'Serene Productivity',
    login: 'Login', username: 'Username', password: 'Password',
    enterUsername: 'Enter your username', enterPassword: 'Enter your password',
    loginSubtitle: 'Sign in to manage your tasks efficiently', secureLogin: 'Secure Login',
    dashboard: 'Dashboard', tasks: 'Tasks & Plans', employees: 'Employee Management',
    toolsKpis: 'Tools & KPIs', profile: 'Profile', logout: 'Logout',
    welcome: 'Welcome', overview: 'An overview of your performance and tasks',
    overallKpi: 'Overall Performance', todayTasks: "Today's Tasks", annualPlans: 'Annual Plans',
    completed: 'complete', addTask: 'Add Task', addPlan: 'Add Plan', myTasks: 'Tasks', myPlans: 'Personal Plans',
    myKpis: 'My KPIs', teamBoard: 'Team Board', members: 'Employees', avgAttainment: 'Avg. KPI Attainment',
    tasksCompleted: 'Tasks Completed', atRisk: 'Needs Review', activeKpis: 'Active KPIs',
    teamRoster: 'Team Roster', onboardEmployee: 'Onboard Employee', fullName: 'Full Name',
    jobTitle: 'Job Title', tempPassword: 'Temporary Password', generateNew: 'Generate New',
    createRecord: 'Create Record', orgRoles: 'Job Titles', newRoleName: 'New role name', addRole: 'Add',
    status: 'Status', active: 'Active', inactive: 'Inactive', action: 'Action', employee: 'Employee', admin: 'Admin',
    kpiTitle: 'KPI Title', target: 'Target', current: 'Current', unit: 'Unit', period: 'Period',
    assignIndividual: 'Individual', assignGroup: 'Group (by title)', assignEmployeeKpi: 'Add Employee KPI',
    linkKpi: 'Count this task toward a KPI', selectKpi: 'Select KPI', due: 'Due',
    today: 'Today', tomorrow: 'Tomorrow', noDate: 'No date', afterWeek: 'In a week', save: 'Save', cancel: 'Cancel',
    add: 'Add', edit: 'Edit', delete: 'Delete', priority: 'Priority',
    low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical',
    changePassword: 'Change Password', currentPassword: 'Current Password', newPassword: 'New Password',
    accountSettings: 'Account Settings', appearance: 'Appearance & Language', language: 'Language', theme: 'Theme',
    lightMode: 'Light', darkMode: 'Dark', arabic: 'Arabic', english: 'English', saveChanges: 'Save Changes',
    mustChangeTitle: 'You must change your password', mustChangeHint: 'This is your first login — choose a new password to continue.',
    connected: 'Local server: connected', offline: 'Disconnected', checking: 'Checking',
    resetPassword: 'Reset Password', copy: 'Copy', copied: 'Copied', done: 'Done',
    tempPwNotice: 'Give this temporary password to the employee — they will be asked to change it on first login.',
    loading: 'Loading...', noData: 'No data', error: 'An error occurred', retry: 'Retry',
    noKpis: 'No KPIs yet', noTasks: 'No tasks', noPlans: 'No plans', empName: 'Employee',
    perf: 'Performance', overdue: 'Overdue', save2: 'Save',
  },
};

const I18nCtx = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState('ar');
  useEffect(() => {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('enjaz_lang') : null;
    if (saved === 'ar' || saved === 'en') setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  const setLang = useCallback((l) => { setLangState(l); localStorage.setItem('enjaz_lang', l); }, []);
  const t = useCallback((key) => DICT[lang][key] ?? DICT.ar[key] ?? key, [lang]);
  return <I18nCtx.Provider value={{ lang, setLang, t, dir: lang === 'ar' ? 'rtl' : 'ltr' }}>{children}</I18nCtx.Provider>;
}
export function useI18n() {
  const c = useContext(I18nCtx);
  return c || { lang: 'ar', setLang: () => {}, t: (k) => DICT.ar[k] ?? k, dir: 'rtl' };
}
