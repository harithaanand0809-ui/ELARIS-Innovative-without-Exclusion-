const mongoose = require('mongoose');
const http = require('http');
require('dotenv').config();
const { generateTokens } = require('../utils/auth');
const User = require('../models/User');
const Certificate = require('../models/Certificate');

function apiCall(method, path, body, token, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : '';
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData),
      ...extraHeaders
    };
    if (token) {
      headers['Authorization'] = 'Bearer ' + token;
    }

    const req = http.request({
      hostname: 'localhost',
      port: 8787,
      path,
      method,
      headers
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, data: parsed });
        } catch {
          resolve({ status: res.statusCode, text: data });
        }
      });
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('=== TEST: TEACHER ISSUANCE -> RETURNING LEARNER SYNC ===');

  // 1. Generate Teacher Auth Token
  const teacherUser = await User.findOne({ role: 'teacher' });
  const teacherToken = generateTokens({
    userId: teacherUser ? teacherUser.userId : 'usr-teacher-001',
    email: teacherUser ? teacherUser.email : 'anitha.cse@elaris.edu',
    role: 'teacher',
    name: teacherUser ? teacherUser.name : 'Ms. Anitha R'
  }).accessToken;

  // 2. Generate Returning Learner Auth Token
  const learner = await User.findOne({ email: 'anand.return.test1@elaris.edu' });
  const learnerToken = generateTokens({
    userId: learner.userId,
    email: learner.email,
    role: 'returning_learner',
    name: learner.name,
    studentId: learner.studentId
  }).accessToken;

  // Clean previous run
  await Certificate.deleteMany({
    achievementTitle: /Excellence in Cloud & Scalable Systems Workshop/
  });

  console.log('1. Teacher issuing new certificate to returning learner Anand Sundar...');
  const certTitle = 'Excellence in Cloud & Scalable Systems Workshop';
  const issueRes = await apiCall('POST', '/api/teacher/certificates/issue', {
    studentId: learner.studentId, // 'RL-2026-5467'
    classroomId: 'cls-1795565498631',
    certificateType: 'Workshop Specialist Certificate',
    certificateTitle: certTitle,
    achievementDescription: 'Awarded for exceptional mastery of distributed architecture and cloud computing lab milestones.',
    issuingTeacher: 'Dr. Ramesh Ramanathan, Professor',
    issuingAuthority: 'Dr. Ramesh Ramanathan, Faculty Lead'
  }, teacherToken, { 'x-teacher-id': teacherUser ? teacherUser.userId : 'usr-teacher-001' });

  console.log('Issue status:', issueRes.status);
  if (issueRes.status !== 200 && issueRes.status !== 201) {
    console.error('Issue failed:', issueRes.data);
    process.exit(1);
  }
  const issuedCert = issueRes.data.certificate;
  console.log('Issued certificate number:', issuedCert.certificateNumber, 'for learner:', issuedCert.studentName);

  // 3. Learner fetches certificates
  console.log('2. Returning learner checking My Certificates wallet...');
  const walletRes = await apiCall('GET', '/api/student/certificates', null, learnerToken, {
    'x-student-id': learner.studentId
  });

  console.log('Wallet fetch status:', walletRes.status);
  const found = (walletRes.data.certificates || []).find(c => c.certificateNumber === issuedCert.certificateNumber);
  if (!found) {
    console.error('FAILED: Newly issued certificate not found in returning learner wallet!');
    process.exit(1);
  }
  console.log('SUCCESS: Newly issued certificate instantly found in returning learner wallet!');
  console.log('Details:', found.certificateNumber, found.achievementTitle, found.verificationStatus);

  // 4. Verify learner can download
  console.log('3. Returning learner testing PDF download...');
  const dlRes = await apiCall('GET', `/api/student/certificates/${found.certificateNumber}/download`, null, learnerToken);
  console.log('Download response status:', dlRes.status);
  if (dlRes.status !== 200) {
    console.error('FAILED: Download returned non-200 status');
    process.exit(1);
  }
  console.log('SUCCESS: Valid PDF stream returned to learner.');

  // 5. Test Teacher Revocation
  console.log('4. Teacher revoking certificate...');
  const revokeRes = await apiCall('POST', `/api/certificates/teacher/${found.certificateNumber}/revoke`, {
    reason: 'Testing compliance and revocation workflow'
  }, teacherToken, { 'x-teacher-id': teacherUser ? teacherUser.userId : 'usr-teacher-001' });

  console.log('Revoke status:', revokeRes.status);

  // 6. Check learner wallet reflects Revoked status
  console.log('5. Returning learner re-checking wallet after revocation...');
  const postRevokeWallet = await apiCall('GET', '/api/student/certificates', null, learnerToken, {
    'x-student-id': learner.studentId
  });
  const revokedInWallet = (postRevokeWallet.data.certificates || []).find(c => c.certificateNumber === issuedCert.certificateNumber);
  console.log('Revoked certificate status in learner wallet:', revokedInWallet.verificationStatus);
  if (revokedInWallet.verificationStatus !== 'Revoked') {
    console.error('FAILED: Certificate was not marked as Revoked in learner wallet!');
    process.exit(1);
  }
  console.log('SUCCESS: Certificate accurately marked as Revoked in learner wallet.');

  // 7. Verify revoked certificate cannot be downloaded
  console.log('6. Verifying download blocked for revoked certificate...');
  const blockedDl = await apiCall('GET', `/api/student/certificates/${found.certificateNumber}/download`, null, learnerToken);
  console.log('Revoked download response status:', blockedDl.status, blockedDl.data);
  if (blockedDl.status !== 403) {
    console.error('FAILED: Expected 403 Forbidden for revoked certificate download!');
    process.exit(1);
  }
  console.log('SUCCESS: Download forbidden (403) for revoked certificate.');

  // 8. Clean up the temporary test certificate
  await Certificate.deleteOne({ certificateNumber: found.certificateNumber });
  console.log('Cleaned up test certificate.');

  console.log('=== ALL AUTOMATIC SYNCHRONIZATION AND SECURITY CHECKS PASSED ===');
  process.exit(0);
}

run().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
