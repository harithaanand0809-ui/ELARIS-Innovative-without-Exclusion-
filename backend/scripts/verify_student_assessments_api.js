const testApi = async () => {
  try {
    const loginRes = await fetch('http://localhost:8787/api/auth/returning-learner/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailOrPhone: 'anand.return.test1@elaris.edu',
        password: 'password123',
      }),
    });

    const loginData = await loginRes.json();
    console.log('Login success:', loginData.user ? loginData.user.name : loginData, 'Token received.');
    const token = loginData.token;

    const asmtRes = await fetch('http://localhost:8787/api/student/assessments', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const asmtData = await asmtRes.json();
    console.log('Assessments response status:', asmtRes.status);
    console.log('Stats:', asmtData.stats);
    console.log('Assessments list count:', (asmtData.assessments || []).length);
    (asmtData.assessments || []).forEach(a => {
      console.log(`- [${a.studentStatus}] ${a.title} | Teacher: ${a.teacherName} | Subject: ${a.subject} | Sub: ${a.submission ? a.submission.status + ' (' + a.submission.score + '/' + a.submission.totalMarks + ')' : 'None'}`);
    });
  } catch (err) {
    console.error('API Error:', err);
  }
};

testApi();
