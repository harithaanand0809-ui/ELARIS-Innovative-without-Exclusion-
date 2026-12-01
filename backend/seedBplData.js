const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const BplRecord = require('./models/BplRecord');
const User = require('./models/User');

const uploadsDir = path.resolve(__dirname, '../uploads/bpl');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Function to generate a syntactically valid PDF document for government certificates
function generateBplPdf(filePath, title, certNo, studentName, income) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const streamLines = [
    'BT',
    '/F1 18 Tf',
    '72 720 Td',
    '(GOVERNMENT OF TAMIL NADU) Tj',
    '0 -24 Td',
    '/F1 12 Tf',
    '(Revenue & Civil Supplies Directorate - BPL Verification Desk) Tj',
    '0 -36 Td',
    '/F1 15 Tf',
    `(${title.toUpperCase()}) Tj`,
    '0 -22 Td',
    '/F1 10 Tf',
    `(Official Certificate Ref: ${certNo}) Tj`,
    '0 -30 Td',
    '/F1 11 Tf',
    `(Beneficiary Student Name: ${studentName}) Tj`,
    '0 -18 Td',
    `(Verified Annual Family Income: Rs. ${Number(income).toLocaleString('en-IN')}) Tj`,
    '0 -18 Td',
    `(Classification: ${income <= 120000 ? 'BELOW POVERTY LINE (BPL) - Category A Eligible' : 'ABOVE POVERTY LINE (APL)'}) Tj`,
    '0 -18 Td',
    '(State Portal Authentication: Validated via TN-PDS Database Records) Tj',
    '0 -18 Td',
    '(Issuing Authority: Office of the Tahsildar, Coimbatore District) Tj',
    '0 -36 Td',
    '/F1 9 Tf',
    '(Notice: This electronic record is issued for ELARIS welfare grant and fee concession eligibility.) Tj',
    'ET',
  ];

  const streamContent = streamLines.join('\n');
  const streamLength = Buffer.byteLength(streamContent, 'utf8');

  const objects = [
    { num: 1, content: '<< /Type /Catalog /Pages 2 0 R >>' },
    { num: 2, content: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>' },
    {
      num: 3,
      content: '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    },
    { num: 4, content: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>' },
    { num: 5, content: `<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream` },
  ];

  let pdfOutput = '%PDF-1.4\n';
  for (const obj of objects) {
    obj.offset = Buffer.byteLength(pdfOutput, 'utf8');
    pdfOutput += `${obj.num} 0 obj\n${obj.content}\nendobj\n`;
  }

  const startXref = Buffer.byteLength(pdfOutput, 'utf8');
  pdfOutput += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const obj of objects) {
    pdfOutput += `${String(obj.offset).padStart(10, '0')} 00000 n \n`;
  }
  pdfOutput += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`;

  fs.writeFileSync(filePath, pdfOutput, 'utf8');
}

async function seedBpl() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/elaris';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB for BPL seeding.');

  // Generate valid PDF files on disk
  generateBplPdf(path.join(uploadsDir, 'ration_card_janushree.pdf'), 'Tamil Nadu BPL Smart Family Card', 'TN-BPL-04-984210', 'Janu Shree L.S', 95000);
  generateBplPdf(path.join(uploadsDir, 'income_cert_janushree.pdf'), 'Revenue Income Certificate', 'REV-INC-2026-8841', 'Janu Shree L.S', 95000);

  generateBplPdf(path.join(uploadsDir, 'ration_card_senthil.pdf'), 'Tamil Nadu Antyodaya Anna Card', 'TN-AAY-11-209384', 'V. Senthilkumar', 72000);
  generateBplPdf(path.join(uploadsDir, 'income_cert_senthil.pdf'), 'Revenue Income Certificate', 'REV-INC-2026-5519', 'V. Senthilkumar', 72000);

  generateBplPdf(path.join(uploadsDir, 'ration_card_karthik.pdf'), 'Tamil Nadu Priority Household Card', 'TN-PHH-09-441029', 'Karthik Raja S', 115000);
  generateBplPdf(path.join(uploadsDir, 'income_cert_karthik.pdf'), 'Revenue Income Certificate', 'REV-INC-2026-3392', 'Karthik Raja S', 115000);

  generateBplPdf(path.join(uploadsDir, 'ration_card_kavitha.pdf'), 'Tamil Nadu BPL Smart Card Scan', 'TN-BPL-07-771920', 'Kavitha Murugan', 165000);
  generateBplPdf(path.join(uploadsDir, 'income_cert_kavitha.pdf'), 'Revenue Income Certificate', 'REV-INC-2026-1184', 'Kavitha Murugan', 165000);

  generateBplPdf(path.join(uploadsDir, 'ration_card_haritha.pdf'), 'Tamil Nadu BPL Smart Card', 'TN-BPL-12-334901', 'haritha.m', 88000);
  generateBplPdf(path.join(uploadsDir, 'income_cert_haritha.pdf'), 'Revenue Income Certificate', 'REV-INC-2026-9042', 'haritha.m', 88000);

  console.log('Sample BPL documents generated in uploads/bpl/.');

  // Clear existing BPL records and seed rich applications
  await BplRecord.deleteMany({});

  const sampleApps = [
    {
      applicationId: 'BPL-2026-001',
      studentId: 'usr-student-001',
      studentName: 'Janu Shree L.S',
      studentEmail: 'janushree.cs@elaris.edu',
      studentPhone: '+91 98765 43210',
      department: 'Computer Science and Engineering',
      academicYear: '1st Year',
      semester: 2,
      institution: 'Government College of Technology',
      annualFamilyIncome: 95000,
      annualIncome: 95000,
      familySize: 4,
      guardianName: 'Sundaresan L.',
      guardianOccupation: 'Handloom Weaver / Daily Wage',
      bplCardNumber: 'TN-BPL-04-984210',
      incomeCertificateNumber: 'REV-INC-2026-8841',
      address: {
        street: '14, Weaver Colony, Cross Cut Road',
        city: 'Gandhipuram',
        district: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: '641012',
      },
      uploadedDocuments: [
        {
          documentId: 'doc-rc-001',
          name: 'Tamil_Nadu_Smart_Ration_Card.pdf',
          documentType: 'ration_card',
          fileUrl: '/uploads/bpl/ration_card_janushree.pdf',
          fileSize: '1.4 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 15 * 86400000),
          verificationStatus: 'verified',
        },
        {
          documentId: 'doc-inc-001',
          name: 'Revenue_Income_Certificate_2026.pdf',
          documentType: 'income_certificate',
          fileUrl: '/uploads/bpl/income_cert_janushree.pdf',
          fileSize: '1.2 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 15 * 86400000),
          verificationStatus: 'verified',
        },
      ],
      files: {
        rationCard: { name: 'Tamil_Nadu_Smart_Ration_Card.pdf', size: '1.4 MB', type: 'application/pdf', url: '/uploads/bpl/ration_card_janushree.pdf' },
        incomeCert: { name: 'Revenue_Income_Certificate_2026.pdf', size: '1.2 MB', type: 'application/pdf', url: '/uploads/bpl/income_cert_janushree.pdf' },
      },
      status: 'verified',
      isVerified: true,
      rationCardVerified: true,
      incomeVerified: true,
      verificationNotes: 'Cross-referenced with TN-PDS portal. Verified family income is Rs. 95,000, well below Rs. 1,20,000 ceiling. Approved for 100% digital curriculum access.',
      verifiedBy: 'usr-admin-001',
      verifiedByName: 'Dr. S. Sundaresan',
      verifiedAt: new Date(Date.now() - 12 * 86400000),
      submittedAt: new Date(Date.now() - 15 * 86400000),
    },
    {
      applicationId: 'BPL-2026-002',
      studentId: 'usr-student-002',
      studentName: 'V. Senthilkumar',
      studentEmail: 'senthil.rural@elaris.edu',
      studentPhone: '+91 94431 55678',
      department: 'Information Technology',
      academicYear: '2nd Year',
      semester: 3,
      institution: 'Government College of Technology',
      annualFamilyIncome: 72000,
      annualIncome: 72000,
      familySize: 5,
      guardianName: 'Velusamy P.',
      guardianOccupation: 'Marginal Farmer / Agricultural Labor',
      bplCardNumber: 'TN-AAY-11-209384',
      incomeCertificateNumber: 'REV-INC-2026-5519',
      address: {
        street: 'Door No. 3/82, East Street, Thondamuthur',
        city: 'Thondamuthur',
        district: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: '641109',
      },
      uploadedDocuments: [
        {
          documentId: 'doc-rc-002',
          name: 'Antyodaya_Anna_Card.pdf',
          documentType: 'ration_card',
          fileUrl: '/uploads/bpl/ration_card_senthil.pdf',
          fileSize: '1.8 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 2 * 86400000),
          verificationStatus: 'pending',
        },
        {
          documentId: 'doc-inc-002',
          name: 'Income_Certificate_Tahsildar.pdf',
          documentType: 'income_certificate',
          fileUrl: '/uploads/bpl/income_cert_senthil.pdf',
          fileSize: '1.1 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 2 * 86400000),
          verificationStatus: 'pending',
        },
      ],
      files: {
        rationCard: { name: 'Antyodaya_Anna_Card.pdf', size: '1.8 MB', type: 'application/pdf', url: '/uploads/bpl/ration_card_senthil.pdf' },
        incomeCert: { name: 'Income_Certificate_Tahsildar.pdf', size: '1.1 MB', type: 'application/pdf', url: '/uploads/bpl/income_cert_senthil.pdf' },
      },
      status: 'pending',
      isVerified: false,
      rationCardVerified: false,
      incomeVerified: false,
      verificationNotes: '',
      submittedAt: new Date(Date.now() - 2 * 86400000),
    },
    {
      applicationId: 'BPL-2026-003',
      studentId: 'usr-student-003',
      studentName: 'Karthik Raja S',
      studentEmail: 'karthik.mechatronics@elaris.edu',
      studentPhone: '+91 97890 12345',
      department: 'Mechatronics Engineering',
      academicYear: '3rd Year',
      semester: 5,
      institution: 'Government College of Technology',
      annualFamilyIncome: 115000,
      annualIncome: 115000,
      familySize: 4,
      guardianName: 'Subramanian M.',
      guardianOccupation: 'Auto Rickshaw Driver',
      bplCardNumber: 'TN-PHH-09-441029',
      incomeCertificateNumber: 'REV-INC-2026-3392',
      address: {
        street: '72, Bharathiar Street, Singanallur',
        city: 'Singanallur',
        district: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: '641005',
      },
      uploadedDocuments: [
        {
          documentId: 'doc-rc-003',
          name: 'Priority_Ration_Card.pdf',
          documentType: 'ration_card',
          fileUrl: '/uploads/bpl/ration_card_karthik.pdf',
          fileSize: '1.5 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 5 * 86400000),
          verificationStatus: 'pending',
        },
        {
          documentId: 'doc-inc-003',
          name: 'Income_Certificate_2026.pdf',
          documentType: 'income_certificate',
          fileUrl: '/uploads/bpl/income_cert_karthik.pdf',
          fileSize: '1.3 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 5 * 86400000),
          verificationStatus: 'pending',
        },
      ],
      files: {
        rationCard: { name: 'Priority_Ration_Card.pdf', size: '1.5 MB', type: 'application/pdf', url: '/uploads/bpl/ration_card_karthik.pdf' },
        incomeCert: { name: 'Income_Certificate_2026.pdf', size: '1.3 MB', type: 'application/pdf', url: '/uploads/bpl/income_cert_karthik.pdf' },
      },
      status: 'under_review',
      isVerified: false,
      rationCardVerified: true,
      incomeVerified: false,
      verificationNotes: 'Ration card verified with Civil Supplies. Awaiting confirmation from Zonal Revenue Inspector regarding income certificate validation.',
      submittedAt: new Date(Date.now() - 5 * 86400000),
    },
    {
      applicationId: 'BPL-2026-004',
      studentId: 'std-1795463046203',
      studentName: 'Kavitha Murugan',
      studentEmail: 'kavitha.m@elaris.edu',
      studentPhone: '+91 98421 88990',
      department: 'Computer Science and Engineering',
      academicYear: '1st Year',
      semester: 1,
      institution: 'Government College of Technology',
      annualFamilyIncome: 82000,
      annualIncome: 82000,
      familySize: 3,
      guardianName: 'Murugan K.',
      guardianOccupation: 'Construction Daily Wage',
      bplCardNumber: 'TN-BPL-07-771920',
      incomeCertificateNumber: 'REV-INC-2026-1184',
      address: {
        street: 'Plot 18, Anna Nagar Extn, Peelamedu',
        city: 'Peelamedu',
        district: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: '641004',
      },
      uploadedDocuments: [
        {
          documentId: 'doc-rc-004',
          name: 'Smart_Card_Scan.pdf',
          documentType: 'ration_card',
          fileUrl: '/uploads/bpl/ration_card_kavitha.pdf',
          fileSize: '1.2 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 7 * 86400000),
          verificationStatus: 'verified',
        },
        {
          documentId: 'doc-inc-004',
          name: 'Income_Certificate_Blurry.pdf',
          documentType: 'income_certificate',
          fileUrl: '/uploads/bpl/income_cert_kavitha.pdf',
          fileSize: '0.9 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 7 * 86400000),
          verificationStatus: 'rejected',
        },
      ],
      files: {
        rationCard: { name: 'Smart_Card_Scan.pdf', size: '1.2 MB', type: 'application/pdf', url: '/uploads/bpl/ration_card_kavitha.pdf' },
        incomeCert: { name: 'Income_Certificate_Blurry.pdf', size: '0.9 MB', type: 'application/pdf', url: '/uploads/bpl/income_cert_kavitha.pdf' },
      },
      status: 'more_information_required',
      isVerified: false,
      rationCardVerified: true,
      incomeVerified: false,
      requestedDocuments: 'Income Certificate with clear seal and signature of Tahsildar.',
      verificationNotes: 'Income certificate document is blurry and the official seal is unreadable. Please upload a high-resolution scan or digilocker certificate.',
      submittedAt: new Date(Date.now() - 7 * 86400000),
    },
    {
      applicationId: 'BPL-2026-005',
      studentId: 'std-1795460376152',
      studentName: 'Kavitha Murugan',
      studentEmail: 'kavitha9440@elaris.edu',
      studentPhone: '+91 94440 22334',
      department: 'Computer Science and Engineering',
      academicYear: '2nd Year',
      semester: 4,
      institution: 'Government College of Technology',
      annualFamilyIncome: 165000,
      annualIncome: 165000,
      familySize: 3,
      guardianName: 'Murugan P.',
      guardianOccupation: 'Private Firm Supervisor',
      bplCardNumber: 'TN-APL-05-992314',
      incomeCertificateNumber: 'REV-INC-2026-9932',
      address: {
        street: '22, Teachers Colony',
        city: 'Vadavalli',
        district: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: '641041',
      },
      uploadedDocuments: [
        {
          documentId: 'doc-rc-005',
          name: 'Card_Scan.pdf',
          documentType: 'ration_card',
          fileUrl: '/uploads/bpl/ration_card_kavitha.pdf',
          fileSize: '1.2 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 20 * 86400000),
          verificationStatus: 'rejected',
        },
      ],
      files: {
        rationCard: { name: 'Card_Scan.pdf', size: '1.2 MB', type: 'application/pdf', url: '/uploads/bpl/ration_card_kavitha.pdf' },
      },
      status: 'rejected',
      isVerified: false,
      rejectionReason: 'Annual family income (Rs. 1,65,000) exceeds maximum permissible government BPL threshold of Rs. 1,20,000. Card submitted is green APL card.',
      verificationNotes: 'Ineligible under state BPL poverty ceiling guidelines.',
      verifiedBy: 'usr-admin-001',
      verifiedByName: 'Dr. S. Sundaresan',
      verifiedAt: new Date(Date.now() - 18 * 86400000),
      submittedAt: new Date(Date.now() - 20 * 86400000),
    },
    {
      applicationId: 'BPL-2026-006',
      studentId: 'std-1795526861373',
      studentName: 'haritha.m',
      studentEmail: '26cs064@rmd.ac.in',
      studentPhone: '+91 98840 77665',
      department: 'Computer Science and Engineering',
      academicYear: '2nd Year',
      semester: 3,
      institution: 'Government College of Technology',
      annualFamilyIncome: 88000,
      annualIncome: 88000,
      familySize: 4,
      guardianName: 'Mani R.',
      guardianOccupation: 'Agriculture & Livestock',
      bplCardNumber: 'TN-BPL-12-334901',
      incomeCertificateNumber: 'REV-INC-2026-9042',
      address: {
        street: '45, Pillayar Kovil Street',
        city: 'Kinathukadavu',
        district: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: '642109',
      },
      uploadedDocuments: [
        {
          documentId: 'doc-rc-006',
          name: 'Smart_Card_BPL.pdf',
          documentType: 'ration_card',
          fileUrl: '/uploads/bpl/ration_card_haritha.pdf',
          fileSize: '1.6 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 1 * 86400000),
          verificationStatus: 'pending',
        },
        {
          documentId: 'doc-inc-006',
          name: 'Income_Certificate.pdf',
          documentType: 'income_certificate',
          fileUrl: '/uploads/bpl/income_cert_haritha.pdf',
          fileSize: '1.3 MB',
          mimeType: 'application/pdf',
          uploadedAt: new Date(Date.now() - 1 * 86400000),
          verificationStatus: 'pending',
        },
      ],
      files: {
        rationCard: { name: 'Smart_Card_BPL.pdf', size: '1.6 MB', type: 'application/pdf', url: '/uploads/bpl/ration_card_haritha.pdf' },
        incomeCert: { name: 'Income_Certificate.pdf', size: '1.3 MB', type: 'application/pdf', url: '/uploads/bpl/income_cert_haritha.pdf' },
      },
      status: 'pending',
      isVerified: false,
      verificationNotes: '',
      submittedAt: new Date(Date.now() - 1 * 86400000),
    },
  ];

  await BplRecord.insertMany(sampleApps);
  console.log(`Successfully seeded ${sampleApps.length} comprehensive BPL applications into MongoDB.`);

  process.exit(0);
}

seedBpl().catch((err) => {
  console.error('BPL Seed error:', err);
  process.exit(1);
});
