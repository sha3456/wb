const generateCertificateHTML = (student, activity, teacherName = 'المعلمة المسؤولة') => {
  const typeLabel = activity.type === 'inside' ? 'داخل المدرسة' : 'خارج المدرسة';
  const issued    = new Date().toLocaleDateString('ar-SA', { year:'numeric', month:'long', day:'numeric' });
  const ref       = `WASAM-${Date.now()}`;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>شهادة شكر — ${student.name}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet"/>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }

  body {
    font-family: 'Cairo', Arial, sans-serif;
    background: #0d0d1a;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 20px;
  }

  .cert {
    width: 900px;
    min-height: 620px;
    background: linear-gradient(160deg, #0f2744 0%, #1a1a2e 55%, #0d1f3c 100%);
    border: 3px solid #c9a227;
    border-radius: 6px;
    padding: 52px 64px;
    text-align: center;
    position: relative;
    box-shadow: 0 0 60px rgba(201,162,39,0.25), 0 0 0 8px rgba(201,162,39,0.06);
  }

  /* Corner ornaments */
  .corner {
    position: absolute;
    width: 55px; height: 55px;
    border-color: #c9a227;
    border-style: solid;
    opacity: 0.7;
  }
  .corner.tl { top:14px; right:14px; border-width:2px 0 0 2px; border-radius:4px 0 0 0; }
  .corner.tr { top:14px; left:14px;  border-width:2px 2px 0 0; border-radius:0 4px 0 0; }
  .corner.bl { bottom:14px; right:14px; border-width:0 0 2px 2px; border-radius:0 0 0 4px; }
  .corner.br { bottom:14px; left:14px;  border-width:0 2px 2px 0; border-radius:0 0 4px 0; }

  /* Medal icon */
  .medal-wrap {
    margin: 0 auto 18px;
    width: 76px; height: 76px;
    background: radial-gradient(circle at 35% 35%, #ffd700, #b8860b);
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 0 0 6px rgba(201,162,39,0.18), 0 8px 28px rgba(0,0,0,0.5);
    font-size: 2.4rem;
  }

  /* Ministry line */
  .ministry {
    font-size: 11px;
    font-weight: 600;
    color: #c9a227;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin-bottom: 10px;
  }

  /* Main title */
  .title {
    font-size: 38px;
    font-weight: 900;
    color: #ffd700;
    margin-bottom: 16px;
    text-shadow: 0 2px 12px rgba(255,215,0,0.3);
    line-height: 1.2;
  }

  /* Gold divider */
  .divider {
    width: 140px;
    height: 2px;
    background: linear-gradient(90deg, transparent, #c9a227, transparent);
    margin: 0 auto 24px;
  }

  /* Body text */
  .certify-text {
    font-size: 15px;
    color: #8fa3c0;
    margin-bottom: 8px;
    font-weight: 400;
  }

  /* Student name */
  .student-name {
    font-size: 40px;
    font-weight: 900;
    color: #ffffff;
    margin-bottom: 6px;
    line-height: 1.2;
    text-shadow: 0 2px 16px rgba(255,255,255,0.1);
  }

  /* Grade */
  .grade {
    font-size: 15px;
    color: #6b84a0;
    margin-bottom: 22px;
  }

  .participated-text {
    font-size: 15px;
    color: #8fa3c0;
    margin-bottom: 12px;
  }

  /* Activity box */
  .activity-box {
    display: inline-block;
    background: rgba(201,162,39,0.08);
    border: 1.5px solid rgba(201,162,39,0.35);
    border-radius: 10px;
    padding: 12px 36px;
    margin-bottom: 14px;
  }

  .activity-name {
    font-size: 22px;
    font-weight: 800;
    color: #e8b84b;
    line-height: 1.3;
  }

  /* Activity meta */
  .activity-meta {
    font-size: 13px;
    color: #6b84a0;
    margin-bottom: 18px;
  }

  /* Praise text */
  .praise {
    font-size: 13px;
    color: #506070;
    font-style: italic;
    max-width: 560px;
    margin: 0 auto 36px;
    line-height: 1.8;
  }

  /* Signatures row */
  .signatures {
    display: flex;
    justify-content: space-around;
    align-items: flex-end;
    margin-bottom: 28px;
    padding: 0 40px;
  }

  .sig-block { text-align: center; }

  .sig-line {
    width: 130px;
    height: 1px;
    background: rgba(201,162,39,0.3);
    margin: 0 auto 8px;
  }

  .sig-name {
    font-size: 13px;
    color: #8fa3c0;
    font-weight: 600;
    margin-bottom: 3px;
  }

  .sig-role {
    font-size: 11px;
    color: #506070;
  }

  /* Footer */
  .cert-footer {
    border-top: 1px solid rgba(201,162,39,0.12);
    padding-top: 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .footer-text {
    font-size: 10px;
    color: #30405a;
    letter-spacing: 0.04em;
  }

  /* Print styles */
  @media print {
    body {
      background: white !important;
      padding: 0;
      margin: 0;
    }
    .cert {
      width: 100%;
      min-height: 100vh;
      border-radius: 0;
      box-shadow: none;
      page-break-inside: avoid;
      background: linear-gradient(160deg, #0f2744 0%, #1a1a2e 55%, #0d1f3c 100%) !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .print-btn { display: none !important; }
  }

  /* Print button */
  .print-btn {
    position: fixed;
    top: 20px;
    left: 20px;
    background: linear-gradient(135deg, #e8b84b, #c99a2e);
    color: #1a1a2e;
    border: none;
    padding: 12px 24px;
    border-radius: 8px;
    font-family: 'Cairo', sans-serif;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 4px 16px rgba(232,184,75,0.4);
    transition: all 0.2s;
    z-index: 999;
  }
  .print-btn:hover { filter: brightness(1.1); transform: translateY(-1px); }
</style>
</head>
<body>

<button class="print-btn" onclick="window.print()">⬇️ طباعة / حفظ PDF</button>

<div class="cert">
  <!-- Corner ornaments -->
  <div class="corner tl"></div>
  <div class="corner tr"></div>
  <div class="corner bl"></div>
  <div class="corner br"></div>

  <!-- Medal -->
  <div class="medal-wrap">🏅</div>

  <!-- Ministry -->
  <div class="ministry">المملكة العربية السعودية &nbsp;—&nbsp; وزارة التعليم</div>

  <!-- Title -->
  <div class="title">شهادة شكر وتقدير</div>
  <div class="divider"></div>

  <!-- Body -->
  <div class="certify-text">يُشهد بأن الطالبة الفاضلة</div>
  <div class="student-name">${student.name}</div>
  <div class="grade">${student.grade || ''}</div>

  <div class="participated-text">قد شاركت بنشاط وتميز في</div>

  <div class="activity-box">
    <div class="activity-name">${activity.name}</div>
  </div>

  <div class="activity-meta">
    📅 ${activity.date} &nbsp;&nbsp;·&nbsp;&nbsp; ${typeLabel}
    ${activity.location ? `&nbsp;&nbsp;·&nbsp;&nbsp; 📍 ${activity.location}` : ''}
  </div>

  <div class="praise">
    نشهد لها بالمشاركة الفعّالة والإسهام المتميز، وندعو الله أن يوفقها في مسيرتها التعليمية
    ويجعل مشاركتها مصدر إلهام لزميلاتها.
  </div>

  <!-- Signatures -->
  <div class="signatures">
    <div class="sig-block">
      <div class="sig-line"></div>
      <div class="sig-name">${teacherName}</div>
      <div class="sig-role">توقيع المعلمة</div>
    </div>
    <div class="sig-block" style="margin-top:-10px; font-size:50px; opacity:0.15; color:#c9a227;">🔰</div>
    <div class="sig-block">
      <div class="sig-line"></div>
      <div class="sig-name">مدير المدرسة</div>
      <div class="sig-role">ختم المدرسة</div>
    </div>
  </div>

  <!-- Footer -->
  <div class="cert-footer">
    <div class="footer-text">تاريخ الإصدار: ${issued}</div>
    <div class="footer-text" style="color:#1e3050; font-size:16px;">✦ ✦ ✦</div>
    <div class="footer-text">الرقم المرجعي: ${ref}</div>
  </div>
</div>

<script>
  // Auto-open print dialog after fonts load
  window.addEventListener('load', () => {
    document.fonts.ready.then(() => {
      // Small delay to let the page render fully
      setTimeout(() => window.print(), 800);
    });
  });
</script>
</body>
</html>`;
};
module.exports = { generateCertificateHTML };