// ===============================================
//  إعدادات صفحة «رسالة إلى بطل» — حملة يامال العز
// ===============================================

// 1) الصقي هنا إعدادات مشروع Firebase (من Project settings › Your apps › Web app)
//    إذا بقيت فارغة تعمل الصفحة في «وضع التجربة» برسائل نموذجية ولا تحفظ شيئًا.
export const firebaseConfig = {
  apiKey: "AIzaSyA4QBlWT7o-L56H5SCEUeVLTQmMJgB9Ipg",
  authDomain: "yamal-f570f.firebaseapp.com",
  projectId: "yamal-f570f",
  storageBucket: "yamal-f570f.firebasestorage.app",
  messagingSenderId: "937838384238",
  appId: "1:937838384238:web:941454617df2fb7223427f"
};

// 2) بيانات المدرسة
export const SCHOOL = {
  name: "الابتدائية الثانية بالخبراء",
  tagline: "منسوبات وطالبات المدرسة يكتبن لأبطال الوطن",
  creditLabel: "مشاركة وتنفيذ المعلمات",
  designer: "أ. لمى القرزعي، أ. خزنة الحربي، أ. مناهل العثمان",
  principal: "أ. أمل الشايع"
};
// شعار المدرسة: ضعي ملفه باسم assets/school-logo.png ليظهر تلقائيًا بجانب اسم المدرسة

// 3) الصفوف التي تظهر للطالبات
export const GRADES = ["أول ابتدائي", "ثاني ابتدائي", "ثالث ابتدائي", "رابع ابتدائي", "خامس ابتدائي", "سادس ابتدائي"];

// 4) كلمات ممنوعة إضافية (تُضاف إلى القائمة المدمجة)
export const EXTRA_BLOCKED_WORDS = [];
