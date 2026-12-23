/* إعدادات الموقع — عدّلها قبل الرفع على موقع المعهد
   Site settings — edit before uploading to the institute website */
window.PMS_CONFIG = {
  // معرّف عميل Google (OAuth Client ID) لتسجيل الدخول بحساب جوجل.
  // اتركه فارغاً لتعمل الصفحة في "الوضع التجريبي" (إدخال البريد دون تحقق).
  GOOGLE_CLIENT_ID: "832110479039-otb2pkalhhrbr1bvo2gi4i3p1tiksa1f.apps.googleusercontent.com",

  // رابط ملف CSV المنشور من جوجل شيت (اختياري). إن تُرك فارغاً تُستخدم البيانات الملصوقة من لوحة المشرف.
  // الأعمدة: الاسم، البريد، المسمى الوظيفي، القسم، بريد المدير
  SHEET_CSV_URL: "",

  // المشرف العام: يرى كل شيء ويدير البيانات
  SUPER_ADMINS: ["waleed.hassan@rpi.edu.sa"],

  // يرون جميع الموظفين (المدير التنفيذي والموارد البشرية)
  ALL_ACCESS: ["ceo@example.com", "hr@example.com"],

  // البريد الذي تصل إليه طلبات المساعدة
  HELP_EMAIL: "hr@example.com"
};
