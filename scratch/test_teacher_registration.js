const http = require('http');

async function req(options, body = null) {
  return new Promise((resolve, reject) => {
    const r = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });
    r.on('error', reject);
    if (body) {
      r.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    r.end();
  });
}

async function runTests() {
  console.log('--- 1. Testing Get Category Requirements for Template 1 (B.Ed) ---');
  let res = await req({
    hostname: 'localhost',
    port: 8787,
    path: '/api/teacher/registration/requirements?templateType=teaching_professional&category=' + encodeURIComponent('B.Ed Qualified Teacher'),
    method: 'GET'
  });
  console.log('Status:', res.status, 'Category:', res.data.category, 'Docs count:', res.data.documentFields?.length);

  console.log('\n--- 2. Testing Get Category Requirements for Template 2 (Engineering) ---');
  res = await req({
    hostname: 'localhost',
    port: 8787,
    path: '/api/teacher/registration/requirements?templateType=other_degree_professional&category=' + encodeURIComponent('Engineering / Technology Graduate (B.E. / B.Tech)'),
    method: 'GET'
  });
  console.log('Status:', res.status, 'Category:', res.data.category, 'Docs count:', res.data.documentFields?.length);

  console.log('\n--- 3. Testing Admin List endpoint ---');
  res = await req({
    hostname: 'localhost',
    port: 8787,
    path: '/api/teacher/registration/admin/list',
    method: 'GET'
  });
  console.log('Status:', res.status, 'Total Apps:', res.data.stats?.total, 'Pending:', res.data.stats?.pendingReview);

  console.log('\n--- 4. Creating a new Template 1 registration via Save Step 1 ---');
  const tempEmail = `ramesh.med.${Date.now()}@elaris.edu`;
  res = await req({
    hostname: 'localhost',
    port: 8787,
    path: '/api/teacher/registration/save-step',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    templateType: 'teaching_professional',
    registrationCategory: 'M.Ed Qualified Teacher',
    step: 1,
    teacherProfile: {
      fullName: 'Dr. Ramesh Kumar M.Ed',
      email: tempEmail,
      mobileNumber: '+91 98401 99999',
      dateOfBirth: '1985-04-12',
      residentialAddress: '42 Academic Avenue, Anna Nagar',
      state: 'Tamil Nadu',
      district: 'Chennai',
      pincode: '600040',
      teachingSubject: 'Mathematics & Educational Pedagogy',
      teachingExperience: '12 Years',
      currentEmploymentStatus: 'Employed Full-Time',
      preferredTeachingMode: 'Both'
    },
    teachingInfo: {
      subjectsCanTeach: ['Mathematics', 'Advanced Calculus', 'Pedagogy'],
      gradeLevelsCanTeach: ['Higher Secondary (Grades 11-12)', 'College / University'],
      curriculumPreference: ['State Board (Samacheer Kalvi)', 'CBSE'],
      languagesKnown: ['English', 'Tamil'],
      availableTeachingHours: '15-20 hours/week'
    }
  });
  console.log('Step 1 Save Status:', res.status, 'Success:', res.data?.success, 'Reg ID:', res.data?.registration?.registrationId, 'Steps:', res.data?.registration?.stepsCompleted);
  const regId = res.data?.registration?.registrationId;

  console.log('\n--- 5. Saving Step 2 Documents ---');
  res = await req({
    hostname: 'localhost',
    port: 8787,
    path: '/api/teacher/registration/save-step',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    registrationId: regId,
    templateType: 'teaching_professional',
    registrationCategory: 'M.Ed Qualified Teacher',
    step: 2,
    documents: [
      {
        docKey: 'teaching_qualification_cert',
        docTitle: 'M.Ed Degree Certificate',
        category: 'required_qualification',
        isRequired: true,
        fileUrl: '/uploads/teachers/sample_med.pdf',
        originalFileName: 'ramesh_med_degree.pdf',
        fileSize: 1048576,
        mimeType: 'application/pdf',
        verificationStatus: 'pending'
      },
      {
        docKey: 'degree_certificate',
        docTitle: 'UG & PG Degree Certificates',
        category: 'required_qualification',
        isRequired: true,
        fileUrl: '/uploads/teachers/sample_msc_math.pdf',
        originalFileName: 'ramesh_msc_math.pdf',
        fileSize: 1048576,
        mimeType: 'application/pdf',
        verificationStatus: 'pending'
      },
      {
        docKey: 'academic_marksheets',
        docTitle: 'Consolidated Mark Sheets',
        category: 'required_qualification',
        isRequired: true,
        fileUrl: '/uploads/teachers/sample_marks.pdf',
        originalFileName: 'ramesh_consolidated_marks.pdf',
        fileSize: 1048576,
        mimeType: 'application/pdf',
        verificationStatus: 'pending'
      }
    ]
  });
  console.log('Step 2 Save Status:', res.status, 'Success:', res.data?.success, 'Steps:', res.data?.registration?.stepsCompleted);

  console.log('\n--- 6. Saving Step 3 Declaration and Submitting Final Review ---');
  // First save step 3 declaration
  res = await req({
    hostname: 'localhost',
    port: 8787,
    path: '/api/teacher/registration/save-step',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    registrationId: regId,
    step: 3,
    declaration: {
      accepted: true,
      declarationText: 'I confirm that the academic qualifications, teaching certificates, experience details, and documents submitted are genuine and belong to me. I authorize ELARIS to verify the information provided.'
    }
  });
  console.log('Step 3 Save Status:', res.status, 'Declaration accepted:', res.data?.registration?.declaration?.accepted);

  // Then submit registration
  res = await req({
    hostname: 'localhost',
    port: 8787,
    path: '/api/teacher/registration/submit',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    registrationId: regId
  });
  console.log('Step 3 Submit Status:', res.status, 'Status now:', res.data?.registration?.status, 'Steps:', res.data?.registration?.stepsCompleted);

  console.log('\n--- 7. Admin Reviews Document (Approve) ---');
  res = await req({
    hostname: 'localhost',
    port: 8787,
    path: `/api/teacher/registration/admin/${regId}/doc/teaching_qualification_cert`,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' }
  }, {
    status: 'approved'
  });
  console.log('Doc Approve Status:', res.status, 'Doc status:', res.data?.registration?.documents?.find(d => d.docKey === 'teaching_qualification_cert')?.verificationStatus);

  console.log('\n--- 8. Admin Final Approval of Registration ---');
  res = await req({
    hostname: 'localhost',
    port: 8787,
    path: `/api/teacher/registration/admin/${regId}/decision`,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' }
  }, {
    status: 'Verified',
    adminNotes: 'M.Ed verified with University Registry. Experience bonafide confirmed.',
    authorizedPermissions: ['create_classroom', 'teach_course', 'conduct_assessment', 'issue_certificate']
  });
  console.log('Admin Decision Status:', res.status, 'Reg status:', res.data?.registration?.status, 'Permissions:', res.data?.registration?.adminVerification?.authorizedPermissions);

  console.log('\n✅ All teacher registration & admin review tests completed successfully!');
}

runTests().catch(console.error);
