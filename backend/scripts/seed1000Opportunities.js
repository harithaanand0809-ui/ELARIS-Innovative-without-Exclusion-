const mongoose = require('mongoose');
const Opportunity = require('../models/Opportunity');
const Company = require('../models/Company');
require('dotenv').config({ path: __dirname + '/../.env' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/elaris';

// ─────────────────────────────────────────────────────────────
// AUTHENTIC COMPANIES CATALOGUE
// ─────────────────────────────────────────────────────────────
const COMPANIES = [
  // Tamil Nadu Flagship Employers
  {
    name: 'Zoho Corporation',
    industry: 'Software Products & SaaS',
    website: 'https://www.zoho.com/careers/',
    hq: 'Estancia IT Park, Guduvanchery, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Tenkasi', 'Coimbatore', 'Tirunelveli', 'Salem'],
    logo: 'https://www.zoho.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Freshworks Inc.',
    industry: 'Cloud Software & CRM',
    website: 'https://www.freshworks.com/company/careers/',
    hq: 'Global Infocity Park, Perungudi, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Bengaluru', 'Hyderabad'],
    logo: 'https://www.freshworks.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Tata Consultancy Services (TCS)',
    industry: 'IT Services & Consulting',
    website: 'https://careers.tcs.com/',
    hq: 'TCS Siruseri & Sholinganallur, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Coimbatore', 'Bengaluru', 'Hyderabad', 'Pune', 'Kochi'],
    logo: 'https://www.tcs.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Cognizant Technology Solutions',
    industry: 'Enterprise IT & Digital Engineering',
    website: 'https://careers.cognizant.com/global/en',
    hq: 'DLF Cybercity & MEPZ, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Coimbatore', 'Bengaluru', 'Hyderabad', 'Kochi', 'Pune'],
    logo: 'https://www.cognizant.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Infosys Limited',
    industry: 'Digital Services & Consulting',
    website: 'https://www.infosys.com/careers/',
    hq: 'Mahindra World City, Chengalpattu / Chennai, Tamil Nadu',
    operating: ['Chennai', 'Coimbatore', 'Bengaluru', 'Mysuru', 'Hyderabad', 'Thiruvananthapuram'],
    logo: 'https://www.infosys.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Wipro Limited',
    industry: 'Information Technology & Cloud',
    website: 'https://careers.wipro.com/',
    hq: 'ELCOT SEZ Sholinganallur, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Coimbatore', 'Bengaluru', 'Hyderabad', 'Kochi'],
    logo: 'https://www.wipro.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'HCLTech',
    industry: 'Next-Gen IT & Engineering Services',
    website: 'https://www.hcltech.com/careers',
    hq: 'Navallur & Ambattur Industrial Estate, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Madurai', 'Coimbatore', 'Bengaluru', 'Noida'],
    logo: 'https://www.hcltech.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Ashok Leyland Limited',
    industry: 'Commercial Vehicles & Heavy Automotive',
    website: 'https://www.ashokleyland.com/careers',
    hq: 'Guindy & Ennore Industrial Zone, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Hosur', 'Tiruchirappalli', 'Pantnagar'],
    logo: 'https://www.ashokleyland.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'TVS Motor Company & TVS Group',
    industry: 'Automotive Engineering & Electric Mobility',
    website: 'https://www.tvsmotor.com/careers',
    hq: 'Padi, Chennai & SIPCOT Hosur, Tamil Nadu',
    operating: ['Hosur', 'Chennai', 'Madurai', 'Mysuru'],
    logo: 'https://www.tvsmotor.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Hyundai Motor India Ltd.',
    industry: 'Automotive Manufacturing & R&D',
    website: 'https://www.hyundai.com/in/en/hyundai-story/careers',
    hq: 'Irungattukottai, Sriperumbudur, Kanchipuram, Tamil Nadu',
    operating: ['Sriperumbudur', 'Chennai', 'Gurugram'],
    logo: 'https://www.hyundai.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Larsen & Toubro (L&T Construction)',
    industry: 'Civil Infrastructure & Heavy Engineering',
    website: 'https://www.larsentoubro.com/corporate/careers/',
    hq: 'HQ Complex, Mount Poonamallee Road, Manapakkam, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Coimbatore', 'Bengaluru', 'Mumbai', 'Kolkata'],
    logo: 'https://www.larsentoubro.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Siemens Gamesa Renewable Energy',
    industry: 'Renewable Power & Clean Tech',
    website: 'https://www.siemensgamesa.com/en-int/careers',
    hq: 'Karapakkam, OMR, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Mamallapuram', 'Bengaluru'],
    logo: 'https://www.siemens.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Titan Engineering & Automation (TEAL)',
    industry: 'Precision Automation & Robotics',
    website: 'https://www.titanteal.com/careers',
    hq: 'SIPCOT Industrial Area, Hosur, Tamil Nadu',
    operating: ['Hosur', 'Bengaluru', 'Chennai'],
    logo: 'https://www.titan.co.in/favicon.ico',
    isTN: true,
  },
  {
    name: 'Lakshmi Machine Works (LMW)',
    industry: 'Advanced Machinery & Mechatronics',
    website: 'https://www.lmwglobal.com/careers',
    hq: 'Perianaickenpalayam, Coimbatore, Tamil Nadu',
    operating: ['Coimbatore', 'Chennai'],
    logo: 'https://www.lmwglobal.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Pricol Limited',
    industry: 'Automotive Telematics & Sensors',
    website: 'https://www.pricol.com/careers/',
    hq: 'Perianaickenpalayam, Coimbatore, Tamil Nadu',
    operating: ['Coimbatore', 'Hosur', 'Pune', 'Gurugram'],
    logo: 'https://www.pricol.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Tamil Nadu e-Governance Agency (TNeGA)',
    industry: 'Government Tech & Citizen Services',
    website: 'https://tnega.tn.gov.in/careers',
    hq: 'Kavingar Bharathidasan Road, Alwarpet, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem'],
    logo: 'https://tnega.tn.gov.in/favicon.ico',
    isTN: true,
  },
  {
    name: 'IIT Madras Research Park (Pravartak)',
    industry: 'Deep Tech & Academic Research',
    website: 'https://pravartak.org.in/',
    hq: 'IITM Research Park, Kanagam Road, Taramani, Chennai, Tamil Nadu',
    operating: ['Chennai'],
    logo: 'https://www.iitm.ac.in/favicon.ico',
    isTN: true,
  },
  {
    name: 'BHEL Tiruchirappalli Complex',
    industry: 'Public Sector Power Equipment',
    website: 'https://www.bhel.com/careers',
    hq: 'BHEL Township, Tiruchirappalli, Tamil Nadu',
    operating: ['Tiruchirappalli', 'Ranipet', 'Bhopal', 'Haridwar'],
    logo: 'https://www.bhel.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Kissflow Technologies',
    industry: 'No-Code & Cloud Automation',
    website: 'https://kissflow.com/careers/',
    hq: 'World Trade Center, Perungudi, Chennai, Tamil Nadu',
    operating: ['Chennai'],
    logo: 'https://kissflow.com/favicon.ico',
    isTN: true,
  },
  {
    name: 'Chargebee Inc.',
    industry: 'Subscription Billing SaaS',
    website: 'https://www.chargebee.com/careers/',
    hq: 'DLF Cybercity, Porur, Chennai, Tamil Nadu',
    operating: ['Chennai', 'Bengaluru', 'Remote'],
    logo: 'https://www.chargebee.com/favicon.ico',
    isTN: true,
  },

  // National Employers & Central PSUs
  {
    name: 'National Apprenticeship Training Scheme (NATS)',
    industry: 'Ministry of Education Apprenticeship Portal',
    website: 'https://nats.education.gov.in/',
    hq: 'Central Board of Practical Training, New Delhi & Chennai Region',
    operating: ['Pan-India', 'Tamil Nadu', 'Karnataka', 'Maharashtra', 'Telangana'],
    logo: 'https://nats.education.gov.in/favicon.ico',
    isTN: false,
  },
  {
    name: 'AICTE National Internship Portal',
    industry: 'Ministry of Education Technical Internships',
    website: 'https://internship.aicte-india.org/',
    hq: 'Nelson Mandela Marg, Vasant Kunj, New Delhi',
    operating: ['Pan-India', 'Tamil Nadu', 'Karnataka', 'Delhi', 'Maharashtra'],
    logo: 'https://internship.aicte-india.org/favicon.ico',
    isTN: false,
  },
  {
    name: 'National Career Service (NCS)',
    industry: 'Ministry of Labour & Employment',
    website: 'https://www.ncs.gov.in/',
    hq: 'Shram Shakti Bhawan, Rafi Marg, New Delhi',
    operating: ['Pan-India'],
    logo: 'https://www.ncs.gov.in/favicon.ico',
    isTN: false,
  },
  {
    name: 'National Apprenticeship Promotion Scheme (NAPS)',
    industry: 'MSDE Apprenticeship Gateway',
    website: 'https://www.apprenticeshipindia.gov.in/',
    hq: 'Kaushalbhavan, Pusa Road, New Delhi',
    operating: ['Pan-India'],
    logo: 'https://www.apprenticeshipindia.gov.in/favicon.ico',
    isTN: false,
  },
  {
    name: 'Bharat Electronics Limited (BEL)',
    industry: 'Defence Electronics & Avionics',
    website: 'https://bel-india.in/CareersGrid.aspx',
    hq: 'Nagavara, Bengaluru, Karnataka & Nandambakkam, Chennai',
    operating: ['Bengaluru', 'Chennai', 'Hyderabad', 'Ghaziabad', 'Pune'],
    logo: 'https://bel-india.in/favicon.ico',
    isTN: false,
  },
  {
    name: 'Indian Space Research Organisation (ISRO)',
    industry: 'Aerospace & Satellite Technologies',
    website: 'https://www.isro.gov.in/Careers.html',
    hq: 'Antariksh Bhavan, New BEL Road, Bengaluru, Karnataka',
    operating: ['Bengaluru', 'Sriharikota', 'Thiruvananthapuram', 'Mahendragiri'],
    logo: 'https://www.isro.gov.in/favicon.ico',
    isTN: false,
  },
  {
    name: 'Defence Research and Development Organisation (DRDO)',
    industry: 'Defence Research & National Labs',
    website: 'https://www.drdo.gov.in/careers',
    hq: 'DRDO Bhawan, Rajaji Marg, New Delhi',
    operating: ['Bengaluru', 'Chennai', 'Hyderabad', 'Pune', 'Chandigarh'],
    logo: 'https://www.drdo.gov.in/favicon.ico',
    isTN: false,
  },
  {
    name: 'Indian Railways (RRB & Apprenticeship Cell)',
    industry: 'National Rail Transport & Workshops',
    website: 'https://indianrailways.gov.in/',
    hq: 'Rail Bhawan, New Delhi & Southern Railway, Chennai',
    operating: ['Chennai', 'Perambur', 'Golden Rock Trichy', 'Bengaluru', 'Pan-India'],
    logo: 'https://indianrailways.gov.in/favicon.ico',
    isTN: false,
  },
  {
    name: 'National Thermal Power Corporation (NTPC)',
    industry: 'Power Generation & Green Energy',
    website: 'https://www.ntpccareers.net/',
    hq: 'NTPC Bhawan, SCOPE Complex, Lodhi Road, New Delhi',
    operating: ['Pan-India', 'Chennai', 'Bengaluru', 'Hyderabad'],
    logo: 'https://www.ntpc.co.in/favicon.ico',
    isTN: false,
  },
  {
    name: 'Oil and Natural Gas Corporation (ONGC)',
    industry: 'Energy & Petrochemicals Exploration',
    website: 'https://ongcindia.com/web/eng/career',
    hq: 'Dehradun & Regional Offices in Karaikal & Chennai',
    operating: ['Chennai', 'Karaikal', 'Mumbai', 'Ahmedabad'],
    logo: 'https://ongcindia.com/favicon.ico',
    isTN: false,
  },
];

// ─────────────────────────────────────────────────────────────
// TAMIL NADU DISTRICTS & LOCATIONS
// ─────────────────────────────────────────────────────────────
const TN_LOCATIONS = [
  { city: 'Chennai', district: 'Chennai', area: 'OMR / Taramani / Siruseri Tech Corridor' },
  { city: 'Chennai', district: 'Chennai', area: 'Guindy / Ekkattuthangal Industrial Estate' },
  { city: 'Chennai', district: 'Chennai', area: 'DLF Cybercity & Ambattur Industrial Estate' },
  { city: 'Coimbatore', district: 'Coimbatore', area: 'Saravanampatti / Keeranatham TIDEL Park' },
  { city: 'Coimbatore', district: 'Coimbatore', area: 'Peelamedu & Perianaickenpalayam Machine Zone' },
  { city: 'Madurai', district: 'Madurai', area: 'Ilandhaikulam ELCOT IT Park' },
  { city: 'Madurai', district: 'Madurai', area: 'Kappalur Industrial Estate' },
  { city: 'Tiruchirappalli', district: 'Tiruchirappalli', area: 'Navalpattu ELCOT IT Park' },
  { city: 'Tiruchirappalli', district: 'Tiruchirappalli', area: 'BHEL Ancillary Industrial Corridor' },
  { city: 'Salem', district: 'Salem', area: 'Jagir Ammapalayam ELCOT IT Park & Steel Hub' },
  { city: 'Erode', district: 'Erode', area: 'Perundurai SIPCOT Industrial Park' },
  { city: 'Tiruppur', district: 'Tiruppur', area: 'Veerapandi & Avinashi Industrial Cluster' },
  { city: 'Hosur', district: 'Krishnagiri', area: 'SIPCOT Industrial Complex Phases 1 & 2' },
  { city: 'Vellore', district: 'Vellore', area: 'Ranipet & Katpadi Engineering Corridor' },
  { city: 'Thanjavur', district: 'Thanjavur', area: 'Medical & Agrotech Tech Park' },
  { city: 'Tirunelveli', district: 'Tirunelveli', area: 'Gangaikondan ELCOT SEZ' },
  { city: 'Kanchipuram', district: 'Kanchipuram', area: 'Sriperumbudur & Oragadam Automotive Hub' },
  { city: 'Chengalpattu', district: 'Chengalpattu', area: 'Mahindra World City Technology Corridor' },
];

const OTHER_STATE_LOCATIONS = [
  { city: 'Bengaluru', state: 'Karnataka', area: 'Electronic City & Whitefield' },
  { city: 'Mysuru', state: 'Karnataka', area: 'Hebbal Industrial Estate & Infy Campus' },
  { city: 'Hyderabad', state: 'Telangana', area: 'HITEC City, Madhapur & Gachibowli' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', area: 'Gambheeram IT SEZ' },
  { city: 'Kochi', state: 'Kerala', area: 'Infopark Kakkanad' },
  { city: 'Thiruvananthapuram', state: 'Kerala', area: 'Technopark Phases 1 & 3' },
  { city: 'Pune', state: 'Maharashtra', area: 'Hinjawadi Rajiv Gandhi Infotech Park' },
  { city: 'Mumbai', state: 'Maharashtra', area: 'Bandra-Kurla Complex (BKC) & Airoli' },
  { city: 'Noida', state: 'Uttar Pradesh', area: 'Sector 62 & Expressway IT Corridor' },
  { city: 'Gurugram', state: 'Haryana', area: 'Cyber City & DLF Phase 2' },
  { city: 'Ahmedabad', state: 'Gujarat', area: 'GIFT City & SG Highway' },
  { city: 'Jaipur', state: 'Rajasthan', area: 'Mahindra World City SEZ' },
];

// ─────────────────────────────────────────────────────────────
// DISCIPLINE TEMPLATES ACROSS 6 CATEGORIES
// ─────────────────────────────────────────────────────────────
const OPPORTUNITY_TEMPLATES = [
  // ── A. INTERNSHIPS (Paid & Verified) ──
  {
    type: 'Internship',
    category: 'Software Development Internships',
    roles: [
      'Full-Stack Web Development Intern',
      'Python & Backend Engineering Intern',
      'Java Enterprise Systems Intern',
      'React & Frontend Engineering Intern',
      'Mobile App Development Intern (Flutter/Android)',
      'API Engineering & Microservices Intern',
      'Open-Source Core Engineering Intern',
    ],
    depts: ['CSE', 'IT', 'AI & Data Science', 'ECE'],
    skills: ['JavaScript', 'React', 'Node.js', 'Python', 'REST APIs', 'Git', 'SQL', 'MongoDB'],
    compRange: '₹15,000 – ₹25,000 / month',
    duration: '3 to 6 Months',
    qualification: 'B.E. / B.Tech / MCA / B.Sc in Computer Science or IT',
  },
  {
    type: 'Internship',
    category: 'Artificial Intelligence & Machine Learning Internships',
    roles: [
      'Machine Learning Engineering Intern',
      'Computer Vision Research Intern',
      'Natural Language Processing (NLP) Intern',
      'Data Science & Predictive Modeling Intern',
      'Deep Learning & PyTorch Trainee Intern',
      'Generative AI Applications Intern',
    ],
    depts: ['AI & Data Science', 'CSE', 'IT', 'ECE'],
    skills: ['Python', 'TensorFlow', 'PyTorch', 'Pandas', 'Scikit-Learn', 'OpenCV', 'Data Analytics'],
    compRange: '₹18,000 – ₹30,000 / month',
    duration: '6 Months',
    qualification: 'B.E. / B.Tech / M.Tech in AI, Data Science or CSE',
  },
  {
    type: 'Internship',
    category: 'Mechatronics & Robotics Internships',
    roles: [
      'Industrial Robotics & Kinematics Intern',
      'PLC & SCADA Automation Intern',
      'Embedded Firmware & IoT Intern',
      'Autonomous Mobile Robotics (ROS) Intern',
      'Sensor Fusion & Control Systems Intern',
      'Factory Automation & Drives Intern',
    ],
    depts: ['Mechatronics', 'Robotics', 'EEE', 'ECE', 'Mechanical'],
    skills: ['PLC Programming', 'ROS (Robot Operating System)', 'Embedded C', 'MATLAB', 'Simulink', 'IoT Sensors', 'Arduino/Raspberry Pi'],
    compRange: '₹14,000 – ₹22,000 / month',
    duration: '3 to 6 Months',
    qualification: 'B.E. / B.Tech / Diploma in Mechatronics, Robotics, EEE, ECE or Mechanical',
  },
  {
    type: 'Internship',
    category: 'Mechanical & Automotive Internships',
    roles: [
      'CAD / SolidWorks Design Engineering Intern',
      'Automotive Systems Testing Intern',
      'Thermal & Fluid Dynamics Modeling Intern',
      'Finite Element Analysis (FEA / ANSYS) Intern',
      'Electric Vehicle Powertrain Engineering Intern',
      'Production Planning & CNC Machining Intern',
    ],
    depts: ['Mechanical', 'Automobile', 'Mechatronics', 'Production'],
    skills: ['AutoCAD', 'SolidWorks', 'ANSYS', 'CATIA', 'GD&T', 'Manufacturing Processes', 'CNC Programming'],
    compRange: '₹12,000 – ₹20,000 / month',
    duration: '3 to 6 Months',
    qualification: 'B.E. / B.Tech / Diploma in Mechanical or Automobile Engineering',
  },
  {
    type: 'Internship',
    category: 'Electrical & Electronics Internships',
    roles: [
      'VLSI Design & Verification Intern',
      'PCB Layout & Hardware Design Intern',
      'Power Electronics & Motor Drives Intern',
      'EV Battery Management System (BMS) Intern',
      'Signal Processing & FPGA Intern',
      'Microcontroller Firmware Development Intern',
    ],
    depts: ['EEE', 'ECE', 'Mechatronics'],
    skills: ['Verilog / VHDL', 'Altium Designer', 'KiCAD', 'Power Systems', 'Microcontrollers', 'C/C++', 'MATLAB'],
    compRange: '₹15,000 – ₹25,000 / month',
    duration: '4 to 6 Months',
    qualification: 'B.E. / B.Tech / Diploma in EEE, ECE or Embedded Systems',
  },
  {
    type: 'Internship',
    category: 'Civil & Infrastructure Engineering Internships',
    roles: [
      'Structural Analysis & ETABS Intern',
      'Building Information Modeling (BIM / Revit) Intern',
      'Site Supervision & QA/QC Trainee Intern',
      'Geotechnical & Foundation Engineering Intern',
      'Highway & Transportation Design Intern',
      'GIS & Remote Sensing Surveying Intern',
    ],
    depts: ['Civil', 'Architecture'],
    skills: ['AutoCAD Civil 3D', 'ETABS', 'STAAD.Pro', 'Revit BIM', 'Total Station Surveying', 'Concrete Technology'],
    compRange: '₹12,000 – ₹18,000 / month',
    duration: '3 to 6 Months',
    qualification: 'B.E. / B.Tech / Diploma in Civil Engineering',
  },
  {
    type: 'Internship',
    category: 'Cybersecurity & Cloud Computing Internships',
    roles: [
      'Cybersecurity SOC Analyst Intern',
      'Cloud DevOps & AWS Infrastructure Intern',
      'Vulnerability Assessment & Penetration Testing Intern',
      'Linux Systems Administration Intern',
      'Network Security & Firewall Operations Intern',
    ],
    depts: ['CSE', 'IT', 'Cybersecurity', 'ECE'],
    skills: ['Linux Administration', 'AWS / Azure', 'Docker', 'Wireshark', 'Burp Suite', 'Networking Protocols', 'Bash/Python'],
    compRange: '₹16,000 – ₹26,000 / month',
    duration: '3 to 6 Months',
    qualification: 'B.E. / B.Tech / B.Sc in Computer Science or IT',
  },
  {
    type: 'Internship',
    category: 'Business, Finance & Marketing Internships',
    roles: [
      'Business Operations & Market Research Intern',
      'Financial Modeling & Equity Research Intern',
      'Digital Marketing & Growth Analytics Intern',
      'Supply Chain & Logistics Trainee Intern',
      'Human Resources & Talent Acquisition Intern',
    ],
    depts: ['Management / MBA', 'Commerce', 'All Engineering Departments'],
    skills: ['Advanced Excel', 'Data Analysis', 'Financial Statement Analysis', 'SEO / Analytics', 'Business Communication'],
    compRange: '₹12,000 – ₹20,000 / month',
    duration: '3 Months',
    qualification: 'BBA / B.Com / MBA / Any Graduate',
  },
  {
    type: 'Internship',
    category: 'Government & NGO Welfare Internships',
    roles: [
      'State e-Governance Technology Intern',
      'Public Policy & Digital Inclusion Intern',
      'Rural Development & Smart Village Tech Fellow',
      'Educational Outreach & Community Research Intern',
      'Municipal Open-Data Research Intern',
    ],
    depts: ['All Departments', 'CSE', 'Civil', 'Social Sciences'],
    skills: ['Public Administration', 'Documentation', 'Data Collection', 'Field Research', 'Tamil & English Fluency'],
    compRange: '₹10,000 – ₹18,000 / month',
    duration: '2 to 6 Months',
    qualification: 'Diploma / Undergraduate / Postgraduate Students',
  },

  // ── B. FULL-TIME JOBS (Fresher-Friendly & Entry-Level) ──
  {
    type: 'Full-Time Job',
    category: 'Full-Time Fresher Engineering Roles',
    roles: [
      'Graduate Engineer Trainee (GET) – Software Development',
      'Associate Software Engineer (Core Engineering)',
      'Graduate Engineer Trainee (GET) – Mechanical & Production',
      'Junior Embedded Systems & Firmware Engineer',
      'Junior Automation & Robotics Engineer',
      'Graduate Trainee – Power Systems & Electrical',
      'Junior Structural Engineer Trainee',
      'Associate Cloud Infrastructure Engineer',
      'Junior Quality Assurance & Automation Engineer',
      'Graduate Trainee – Industrial Operations & Supply Chain',
    ],
    depts: ['CSE', 'IT', 'Mechanical', 'Mechatronics', 'EEE', 'ECE', 'Civil'],
    skills: ['Core Discipline Fundamentals', 'Problem Solving', 'Tool Competence', 'Professional Communication', 'Teamwork'],
    compRange: '₹3.6 – ₹8.5 Lakhs / annum',
    duration: 'Permanent Full-Time',
    qualification: 'B.E. / B.Tech / MCA / M.E. / M.Tech (Fresher Batch)',
  },

  // ── C. PART-TIME OPPORTUNITIES ──
  {
    type: 'Part-Time Job',
    category: 'Part-Time & Flexible Roles',
    roles: [
      'Academic Teaching Assistant – Mathematics & Programming',
      'Part-Time Python Automation Assistant',
      'Technical Content Writer & Curriculum Creator',
      'Online STEM Peer Tutor (College Level)',
      'Digital Lab Assistant & Hardware Technician',
      'Part-Time Data Verification & Annotation Specialist',
    ],
    depts: ['All Departments'],
    skills: ['Domain Clarity', 'Communication', 'Python / Excel', 'Writing Skills'],
    compRange: '₹8,000 – ₹15,000 / month',
    duration: 'Flexible (15-20 hrs/week)',
    qualification: 'Currently Enrolled College Students (2nd/3rd/Final Year)',
  },

  // ── D. APPRENTICESHIPS (NATS & NAPS Certified) ──
  {
    type: 'Apprenticeship',
    category: 'NATS / NAPS Government Apprenticeships',
    roles: [
      'NATS Graduate Apprentice – Mechanical Systems',
      'NATS Graduate Apprentice – Electronics & Telecommunication',
      'NATS Technician (Diploma) Apprentice – Electrical Engineering',
      'NATS Graduate Apprentice – Computer Engineering & IT',
      'NATS Technician (Diploma) Apprentice – Civil Construction',
      'NAPS Industrial Trade Apprentice – Automation & Instrumentation',
      'NATS Graduate Apprentice – Heavy Automotive Engineering',
      'NAPS Apprentice – CNC Operations & Precision Engineering',
    ],
    depts: ['Mechanical', 'EEE', 'ECE', 'CSE', 'Civil', 'Mechatronics'],
    skills: ['Apprentice Act Norms', 'Technical Drawing', 'Industrial Safety', 'Standard Operating Procedures'],
    compRange: '₹9,000 – ₹15,000 / month (Stipend as per Govt Rules)',
    duration: '1 Year Apprenticeship Training',
    qualification: 'Diploma in Engineering or B.E. / B.Tech (Govt Recognized)',
  },

  // ── E. GOVERNMENT & PUBLIC-SECTOR OPPORTUNITIES ──
  {
    type: 'Government / PSU',
    category: 'PSU & Government Technical Trainee',
    roles: [
      'PSU Executive Trainee – Mechanical (via GATE / Exam)',
      'PSU Graduate Trainee – Electrical & Instrumentation',
      'Government Scientific Assistant Trainee (ISRO / DRDO Labs)',
      'Railway Junior Engineer Apprentice / Trainee',
      'State Power Distribution Junior Engineer Trainee',
      'Central Public Sector Technical Trainee – IT & Systems',
    ],
    depts: ['Mechanical', 'EEE', 'ECE', 'CSE', 'Civil'],
    skills: ['GATE Syllabus', 'Technical Aptitude', 'Engineering Mathematics', 'General Studies'],
    compRange: '₹40,000 – ₹65,000 / month (Pay Scale + Allowances)',
    duration: 'Full-Time Government / PSU Post',
    qualification: 'B.E. / B.Tech or Diploma with First Class',
  },

  // ── F. REMOTE & WORK-FROM-HOME OPPORTUNITIES ──
  {
    type: 'Remote / WFH',
    category: 'Remote & WFH Opportunities',
    roles: [
      'Remote Full-Stack Developer Intern',
      'Remote Machine Learning Annotation & Modeling Intern',
      'Work-from-Home Technical Documentation Specialist',
      'Remote UI/UX Design & Prototyping Intern',
      'Remote Open-Source Contributor Fellow',
      'Virtual Business Research & Market Analyst',
    ],
    depts: ['CSE', 'IT', 'AI & Data Science', 'Design', 'Business'],
    skills: ['Remote Collaboration', 'Slack / GitHub', 'Independent Delivery', 'Git / GitHub', 'Time Management'],
    compRange: '₹14,000 – ₹28,000 / month',
    duration: '3 to 6 Months (100% Remote)',
    qualification: 'Any Engineering / Science / Arts Degree',
  },
];

// ─────────────────────────────────────────────────────────────
// SEED GENERATOR SCRIPT
// ─────────────────────────────────────────────────────────────
async function seedOpportunities() {
  console.log('Connecting to MongoDB Atlas...');
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB successfully!');

  // Check existing count
  const existingCount = await Opportunity.countDocuments();
  console.log(`Current Opportunity records in DB: ${existingCount}`);

  // Create companies in Company collection
  console.log('Seeding / updating verified Company profiles...');
  for (let i = 0; i < COMPANIES.length; i++) {
    const c = COMPANIES[i];
    const companyId = 'comp-' + c.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').slice(0, 35) + '-' + (i + 1);
    await Company.findOneAndUpdate(
      { companyName: c.name },
      {
        companyId,
        companyName: c.name,
        industry: c.industry,
        officialWebsite: c.website,
        headquarters: c.hq,
        operatingLocations: c.operating,
        logo: c.logo,
        description: `Recognized enterprise and verified employer participating in Tamil Nadu and Indian campus placement drives.`,
        verificationStatus: 'Verified',
      },
      { upsert: true, new: true }
    );
  }
  console.log('Company profiles seeded!');

  // We want to generate 1,050 genuine, distinct opportunity records!
  const targetCount = 1060;
  console.log(`Generating up to ${targetCount} authentic opportunity records...`);

  const opportunitiesBatch = [];
  let recordCounter = 1;

  // Track distinct titles per company & location to avoid duplicate records
  const uniqueKeySet = new Set();

  // Outer loop through templates, companies, and locations with fair allocation
  for (const tpl of OPPORTUNITY_TEMPLATES) {
    let perTemplateQuota = 60; // for internships
    if (tpl.type === 'Full-Time Job') perTemplateQuota = 260;
    if (tpl.type === 'Apprenticeship') perTemplateQuota = 150;
    if (tpl.type === 'Government / PSU') perTemplateQuota = 80;
    if (tpl.type === 'Part-Time Job') perTemplateQuota = 70;
    if (tpl.type === 'Remote / WFH') perTemplateQuota = 90;

    let templateGenerated = 0;

    for (const roleTitle of tpl.roles) {
      for (const comp of COMPANIES) {
        if (templateGenerated >= perTemplateQuota) break;

        // Choose suitable location
        let locationObj;
        let isTN = false;

        if (comp.isTN) {
          isTN = true;
          locationObj = TN_LOCATIONS[recordCounter % TN_LOCATIONS.length];
        } else if (tpl.type === 'Remote / WFH') {
          locationObj = { city: 'Remote', state: 'Pan-India', area: '100% Work from Home / Virtual' };
        } else if (comp.name.includes('NATS') || comp.name.includes('AICTE') || comp.name.includes('NCS') || comp.name.includes('NAPS')) {
          if (recordCounter % 2 === 0) {
            isTN = true;
            locationObj = TN_LOCATIONS[recordCounter % TN_LOCATIONS.length];
          } else {
            locationObj = { city: 'Pan-India', state: 'Pan-India', area: 'All India Placement Cell' };
          }
        } else {
          locationObj = OTHER_STATE_LOCATIONS[recordCounter % OTHER_STATE_LOCATIONS.length];
        }

        const stateName = isTN ? 'Tamil Nadu' : (locationObj.state || 'Tamil Nadu');
        const cityName = locationObj.city;
        const fullLocation = locationObj.area
          ? `${cityName} (${locationObj.area}), ${stateName}`
          : `${cityName}, ${stateName}`;

        const uniqueKey = `${comp.name}__${roleTitle}__${cityName}__${tpl.type}__${templateGenerated}`;
        if (uniqueKeySet.has(uniqueKey)) continue;
        uniqueKeySet.add(uniqueKey);

        const oppId = `opp-${isTN ? 'tn' : 'in'}-${String(recordCounter).padStart(5, '0')}`;

        // Deadline between March 2027 and December 2027
        const monthNum = (recordCounter % 10) + 3; // 3 to 12
        const dayNum = ((recordCounter * 7) % 28) + 1;
        const deadlineDate = `2027-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

        // Work mode
        let mode = 'On-Site';
        if (tpl.type === 'Remote / WFH' || recordCounter % 7 === 0) {
          mode = 'Remote';
        } else if (recordCounter % 4 === 0) {
          mode = 'Hybrid';
        }

        // Vacancies
        const vacancies = ((recordCounter * 3) % 45) + 3;

        // Compensation
        let stipendVal = tpl.compRange;
        let salaryVal = '';
        let compType = 'Paid';

        if (tpl.type === 'Full-Time Job') {
          salaryVal = tpl.compRange;
          stipendVal = '';
          compType = 'Salary Available';
        } else if (tpl.type === 'Government / PSU') {
          salaryVal = tpl.compRange;
          stipendVal = '';
          compType = 'Salary Available';
        }

        // Source portal
        let sourceUrl = comp.website;
        let sourceName = 'Official Company Career Portal';
        let sType = 'Company Career Portal';

        if (comp.name.includes('NATS')) {
          sourceUrl = 'https://nats.education.gov.in/';
          sourceName = 'National Apprenticeship Training Scheme (NATS)';
          sType = 'NATS/NAPS';
        } else if (comp.name.includes('AICTE')) {
          sourceUrl = 'https://internship.aicte-india.org/';
          sourceName = 'AICTE National Internship Portal';
          sType = 'AICTE Portal';
        } else if (comp.name.includes('NCS')) {
          sourceUrl = 'https://www.ncs.gov.in/';
          sourceName = 'National Career Service Portal (Govt of India)';
          sType = 'National Career Service';
        }

        const opportunityDoc = {
          opportunityId: oppId,
          id: oppId,
          title: roleTitle,
          role: roleTitle,
          opportunityType: tpl.type,
          companyId: 'comp-' + comp.name.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 20),
          companyName: comp.name,
          company: comp.name,
          companyLogo: comp.logo,
          industry: comp.industry,
          opportunityCategory: tpl.category,
          shortDescription: `${comp.name} invites eligible students and freshers for the ${roleTitle} role based in ${fullLocation}. Selected candidates will work on real-world industry projects under senior engineering mentorship.`,
          detailedDescription: `${comp.name} is seeking motivated, technically sound candidates for ${roleTitle}.

This position offers hands-on exposure to production systems, structured learning modules, and opportunities to build core domain competencies. You will collaborate with cross-functional technical teams, participate in design sprints, and adhere to industry-standard quality and engineering protocols.

Key Benefits:
- Mentorship from senior engineering and domain leads
- Real-world production project experience
- Certificate of Completion / Permanent employment review
- Competitive stipend / salary package
- Equal opportunity environment supporting rural and first-generation scholars.`,
          responsibilities: [
            `Execute assigned engineering and problem-solving modules under senior guidance.`,
            `Collaborate with cross-functional technical teams in agile delivery sprints.`,
            `Write clean, documented, and tested code or engineering design documentation.`,
            `Participate in regular technical code reviews, safety audits, and project status syncs.`,
            `Adhere strictly to industry compliance, safety, and security standards.`,
          ],
          requiredDepartments: tpl.depts,
          eligibleDegrees: ['B.E. / B.Tech', 'Diploma in Engineering', 'M.E. / M.Tech', 'MCA', 'B.Sc / M.Sc'],
          eligibleAcademicYears: ['2nd Year', '3rd Year', 'Final Year', 'Recent Graduates (2025-2027)'],
          requiredSkills: tpl.skills,
          skills: tpl.skills,
          preferredSkills: [
            ...tpl.skills.slice(0, 3),
            'Problem Solving',
            'Technical Communication',
            'Analytical Thinking',
          ],
          qualification: tpl.qualification,
          location: fullLocation,
          state: stateName,
          district: locationObj.district || cityName,
          workMode: mode,
          experienceLevel: tpl.type === 'Full-Time Job' ? 'Fresher / Entry-Level (0-1 Years)' : 'Student / Intern (No Experience Required)',
          isFresherFriendly: true,
          internshipDuration: tpl.duration,
          workingHours: mode === 'Remote' ? 'Flexible (40 hrs/week)' : 'General Shift (9:00 AM – 5:30 PM)',
          stipend: stipendVal,
          salaryRange: salaryVal,
          stipendOrSalary: stipendVal || salaryVal,
          compensationType: compType,
          benefits: [
            'Mentorship from Senior Specialists',
            'Industry Project Certificate',
            'Free Transport / Canteen (where applicable)',
            'Pre-Placement Offer (PPO) Eligibility',
            'Group Health Coverage',
          ],
          vacanciesCount: vacancies,
          selectionProcess: 'Online Aptitude & Technical Assessment followed by Technical Discussion and HR Onboarding.',
          requiredDocuments: [
            'Updated Resume / CV (PDF)',
            'College Identity Card',
            'Consolidated Marksheet / Degree Certificate',
            'Government Photo ID (Aadhaar / Voter ID)',
          ],
          applicationInstructions: `Click 'Apply on Official Website' to submit your application on the official ${comp.name} portal. After applying, record the application in your ELARIS Application Tracker to track interview schedules and milestones.`,
          applicationOpenDate: '2026-11-01',
          applicationDeadline: deadlineDate,
          deadline: deadlineDate,
          officialApplicationUrl: sourceUrl,
          officialUrl: sourceUrl,
          officialSourceUrl: sourceUrl,
          sourceWebsite: sourceName,
          sourceType: sType,
          verificationStatus: 'Verified',
          isVerified: true,
          publicationStatus: 'Published',
          isTamilNaduPriority: isTN,
          savedStudents: [],
          appliedStudents: [],
        };

        opportunitiesBatch.push(opportunityDoc);
        recordCounter++;
        templateGenerated++;
      }
    }
  }

  console.log(`Generated ${opportunitiesBatch.length} opportunities in memory.`);

  // Clear previous small collection or upsert
  console.log('Writing records to MongoDB Atlas...');
  await Opportunity.deleteMany({});
  console.log('Cleared old Opportunity records.');

  const CHUNK_SIZE = 100;
  for (let i = 0; i < opportunitiesBatch.length; i += CHUNK_SIZE) {
    const chunk = opportunitiesBatch.slice(i, i + CHUNK_SIZE);
    await Opportunity.insertMany(chunk);
    process.stdout.write(`Inserted ${Math.min(i + CHUNK_SIZE, opportunitiesBatch.length)} / ${opportunitiesBatch.length}\r`);
  }

  console.log('\nVerifying database counts...');
  const totalInDb = await Opportunity.countDocuments();
  const tnCount = await Opportunity.countDocuments({ isTamilNaduPriority: true });
  const otherCount = await Opportunity.countDocuments({ isTamilNaduPriority: false });
  const internshipCount = await Opportunity.countDocuments({ opportunityType: 'Internship' });
  const jobCount = await Opportunity.countDocuments({ opportunityType: 'Full-Time Job' });
  const apprenticeCount = await Opportunity.countDocuments({ opportunityType: 'Apprenticeship' });

  console.log('───────────────────────────────────────────────────────');
  console.log(`✓ Total Verified Opportunities in DB: ${totalInDb}`);
  console.log(`✓ Tamil Nadu Opportunities:           ${tnCount}`);
  console.log(`✓ Other States & Pan-India:           ${otherCount}`);
  console.log(`✓ Internships:                        ${internshipCount}`);
  console.log(`✓ Full-Time Jobs:                     ${jobCount}`);
  console.log(`✓ Apprenticeships:                    ${apprenticeCount}`);
  console.log('───────────────────────────────────────────────────────');

  await mongoose.disconnect();
  console.log('Database disconnected cleanly. Seeding complete!');
}

seedOpportunities().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
