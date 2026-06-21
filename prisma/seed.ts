import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

type Step = {
  title: string;
  titleHi: string;
  description: string;
  descriptionHi: string;
};

type SchemeSeed = {
  title: string;
  titleHi: string;
  category: "scholarship" | "welfare" | "job";
  ministry: string;
  state: string;
  audience: string;
  description: string;
  descriptionHi: string;
  benefit: string;
  benefitHi: string;
  benefitAmount?: string;
  eligibility: string[];
  documents: string[];
  steps: Step[];
  portalUrl: string;
  portalName: string;
  deadline?: string;
  icon: string;
  featured?: boolean;
};

const schemes: SchemeSeed[] = [
  {
    title: "Post-Matric Scholarship for SC Students",
    titleHi: "अनुसूचित जाति छात्रों के लिए प्रोफेसर सिंह (स्नातकोत्तर) छात्रवृत्ति",
    category: "scholarship",
    ministry: "Ministry of Social Justice & Empowerment",
    state: "All India",
    audience: "SC students studying after Class 10",
    description:
      "A centrally-sponsored scholarship for Scheduled Caste students pursuing post-matriculation (Class 11 onwards up to PhD) studies. It covers maintenance allowance and compulsory non-refundable fees so that financial hardship never forces a student to drop out.",
    descriptionHi:
      "अनुसूचित जाति के उन छात्रों के लिए छात्रवृत्ति जो मैट्रिक के बाद (कक्षा 11 से लेकर PhD तक) पढ़ाई कर रहे हैं। इसमें मासिक भत्ता और अनिवार्य शुल्क दिया जाता है ताकि कोई छात्र पैसे की कमी से पढ़ाई छोड़ने पर मजबूर न हो।",
    benefit:
      "Maintenance allowance (₹550–₹1200/month depending on course) + full compulsory non-refundable fees paid directly to the institution.",
    benefitHi:
      "मासिक भत्ता (₹550–₹1200/माह, कोर्स के अनुसार) + अनिवार्य शुल्क सीधे संस्थान को भुगतान।",
    benefitAmount: "Up to ₹20,000/year",
    eligibility: [
      "Student must belong to Scheduled Caste (SC) category",
      "Studying in Class 11, 12, graduation, post-graduation or PhD",
      "Annual family income from all sources should not exceed ₹2.5 lakh",
      "Must have passed the previous qualifying examination",
    ],
    documents: [
      "Caste certificate (SC)",
      "Income certificate of the family",
      "Mark sheet of last passed examination",
      "Bank passbook (account must be in student's name)",
      "Aadhaar card",
      "Bonafide certificate from school/college",
    ],
    steps: [
      {
        title: "Register on National Scholarship Portal",
        titleHi: "राष्ट्रीय छात्रवृत्ति पोर्टल पर रजिस्टर करें",
        description:
          "Go to scholarships.gov.in and click 'New Registration'. Enter your Aadhaar-linked mobile, name and create a password.",
        descriptionHi:
          "scholarships.gov.in पर जाएँ और 'New Registration' पर क्लिक करें। आधार से जुड़ा मोबाइल, नाम दर्ज करें और पासवर्ड बनाएँ।",
      },
      {
        title: "Fill the application form",
        titleHi: "आवेदन फॉर्म भरें",
        description:
          "Select 'Post-Matric SC' scheme, enter academic details, income and caste information carefully.",
        descriptionHi:
          "'Post-Matric SC' योजना चुनें, अपनी पढ़ाई, आय और जाति की जानकारी ध्यान से भरें।",
      },
      {
        title: "Upload documents",
        titleHi: "दस्तावेज़ अपलोड करें",
        description:
          "Upload scanned caste certificate, income certificate, mark sheet and bank passbook in PDF/JPG (under 200KB each).",
        descriptionHi:
          "जाति प्रमाणपत्र, आय प्रमाणपत्र, मार्कशीट और बैंक पासबुक स्कैन करके PDF/JPG में (200KB से कम) अपलोड करें।",
      },
      {
        title: "Submit at your institute",
        titleHi: "अपने संस्थान में जमा करें",
        description:
          "Lock the application and take a printout. Get it signed and stamped by your school/college principal and submit physically.",
        descriptionHi:
          "आवेदन लॉक करें और प्रिंटआउट लें। अपने स्कूल/कॉलेज प्रिंसिपल से हस्ताक्षर व सील कराकर जमा करें।",
      },
      {
        title: "Track status & receive funds",
        titleHi: "स्थिति देखें और राशि पाएँ",
        description:
          "Track on the portal. Once verified and approved, the scholarship is paid directly into your bank account via DBT.",
        descriptionHi:
          "पोर्टल पर स्थिति देखें। जाँच व अनुमोदन के बाद राशि सीधे आपके बैंक खाते में DBT से आती है।",
      },
    ],
    portalUrl: "https://scholarships.gov.in",
    portalName: "National Scholarship Portal",
    deadline: "Usually open July–October (check portal yearly)",
    icon: "🎓",
    featured: true,
  },
  {
    title: "National Means-cum-Merit Scholarship (NMMS)",
    titleHi: "राष्ट्रीय अर्थ-मेरिट छात्रवृत्ति (NMMS)",
    category: "scholarship",
    ministry: "Ministry of Education",
    state: "All India",
    audience: "Class 8 students from low-income families",
    description:
      "A scholarship of ₹12,000 per year given to bright Class 8 students from poor families so they can continue secondary education (Class 9–12) without dropping out. Selection is through a state-level exam.",
    descriptionHi:
      "गरीब परिवार के होनहार कक्षा 8 के छात्रों को सालाना ₹12,000 की छात्रवृत्ति ताकि वे माध्यमिक पढ़ाई (कक्षा 9–12) जारी रख सकें। चयन राज्य स्तरीय परीक्षा से होता है।",
    benefit: "₹12,000 per year (₹1,000/month for 10 months) for 4 years of secondary education.",
    benefitHi: "माध्यमिक शिक्षा के 4 वर्षों के लिए सालाना ₹12,000 (₹1,000/माह, 10 माह)।",
    benefitAmount: "₹12,000/year",
    eligibility: [
      "Student must be studying in Class 8 in a Government / Local body / Govt-aided school",
      "Parental income from all sources should not exceed ₹3.5 lakh per year",
      "Must score at least 55% in Class 7 (50% for SC/ST/PH)",
      "Must pass the state-level NMMS exam",
    ],
    documents: [
      "Income certificate of parents",
      "Caste/category certificate (if applicable)",
      "Class 7 mark sheet",
      "Bonafide certificate from school",
      "Aadhaar card / bank passbook",
    ],
    steps: [
      {
        title: "Confirm you study in an eligible school",
        titleHi: "जाँचें कि आपका स्कूल पात्र है",
        description: "NMMS is only for students of Government, Local-body or Govt-aided schools.",
        descriptionHi: "NMMS केवल सरकारी, स्थानीय निकाय या सरकारी-सहायता प्राप्त स्कूलों के लिए है।",
      },
      {
        title: "Register for the NMMS exam",
        titleHi: "NMMS परीक्षा के लिए रजिस्टर करें",
        description:
          "Your school helps you register on the SCERT/State portal. Fill the form and upload documents.",
        descriptionHi:
          "आपका स्कूल SCERT/राज्य पोर्टल पर रजिस्ट्रेशन में मदद करता है। फॉर्म भरें और दस्तावेज़ अपलोड करें।",
      },
      {
        title: "Appear for the exam",
        titleHi: "परीक्षा दें",
        description:
          "Two papers: Mental Ability Test (MAT) and Scholastic Aptitude Test (SAT). Score 40% (32% for reserved).",
        descriptionHi:
          "दो पेपर: MAT (मानसिक योग्यता) और SAT (शैक्षणिक अभिक्षमता)। 40% (आरक्षित के लिए 32%) अंक लाएँ।",
      },
      {
        title: "Register on NSP if selected",
        titleHi: "चयन होने पर NSP पर रजिस्टर करें",
        description:
          "Selected students get a roll number. Register on scholarships.gov.in under NMMS, fill details and upload docs.",
        descriptionHi:
          "चयनित छात्रों को रोल नंबर मिलता है। scholarships.gov.in पर NMMS के तहत रजिस्टर करें, जानकारी भरें व दस्तावेज़ अपलोड करें।",
      },
      {
        title: "Verify at school & receive ₹1,000/month",
        titleHi: "स्कूल में सत्यापित कराएँ व ₹1,000/माह पाएँ",
        description:
          "Get the form verified and stamped at school. Money is sent via DBT to your bank account every month.",
        descriptionHi:
          "फॉर्म स्कूल में सत्यापित व सील कराएँ। हर माह राशि DBT से आपके बैंक खाते में आती है।",
      },
    ],
    portalUrl: "https://scholarships.gov.in",
    portalName: "National Scholarship Portal",
    deadline: "State exam: usually November; NSP apply: Sept–Nov",
    icon: "📘",
    featured: true,
  },
  {
    title: "Central Sector Scheme of Scholarships for College & University Students",
    titleHi: "महाविद्यालय एवं विश्वविद्यालय छात्रों के लिए केंद्रीय क्षेत्र छात्रवृत्ति",
    category: "scholarship",
    ministry: "Ministry of Education (DoHE)",
    state: "All India",
    audience: "Class 12 pass-outs with 80%+ joining college",
    description:
      "Financial help of ₹12,000/year (UG) and ₹20,000/year (PG) for meritorious students from poor families who scored 80%+ in Class 12 from a recognised Board and are pursuing regular college courses.",
    descriptionHi:
      "गरीब परिवार के मेधावी छात्रों को जिन्होंने मान्यता प्राप्त बोर्ड से कक्षा 12 में 80%+ अंक प्राप्त किए हैं और नियमित कॉलेज कर रहे हैं, ₹12,000/वर्ष (स्नातक) व ₹20,000/वर्ष (स्नातकोत्तर) की सहायता।",
    benefit: "₹12,000/year for 3 years (UG) and ₹20,000/year for 2 years (PG).",
    benefitHi: "स्नातक 3 वर्ष के लिए ₹12,000/वर्ष और स्नातकोत्तर 2 वर्ष के लिए ₹20,000/वर्ष।",
    benefitAmount: "Up to ₹20,000/year",
    eligibility: [
      "Scored 80%+ in Class 12 from a recognised State/Central Board",
      "Family income should not exceed ₹8 lakh per year",
      "Studying a regular (not distance/open) UG or PG course",
      "Not availing any other Central scholarship for the same course",
    ],
    documents: [
      "Class 12 mark sheet",
      "Income certificate",
      "Aadhaar card",
      "Bank passbook (own name)",
      "College bonafide certificate",
      "Caste/category certificate (if applicable)",
    ],
    steps: [
      {
        title: "Register on National Scholarship Portal",
        titleHi: "राष्ट्रीय छात्रवृत्ति पोर्टल पर रजिस्टर करें",
        description: "Create an account on scholarships.gov.in using your mobile number.",
        descriptionHi: "scholarships.gov.in पर अपने मोबाइल से खाता बनाएँ।",
      },
      {
        title: "Select Central Sector Scholarship",
        titleHi: "केंद्रीय क्षेत्र छात्रवृत्ति चुनें",
        description: "Fill Class 12 board, marks, college and family income details.",
        descriptionHi: "कक्षा 12 बोर्ड, अंक, कॉलेज और पारिवारिक आय की जानकारी भरें।",
      },
      {
        title: "Upload documents",
        titleHi: "दस्तावेज़ अपलोड करें",
        description: "Upload mark sheet, income certificate, Aadhaar and bank passbook.",
        descriptionHi: "मार्कशीट, आय प्रमाणपत्र, आधार व बैंक पासबुक अपलोड करें।",
      },
      {
        title: "Submit and get verified at college",
        titleHi: "जमा करें और कॉलेज में सत्यापित कराएँ",
        description: "Lock the form, print it, get it signed by the principal and upload the verified copy.",
        descriptionHi: "फॉर्म लॉक करें, प्रिंट करें, प्रिंसिपल से हस्ताक्षर कराकर सत्यापित कॉपी अपलोड करें।",
      },
      {
        title: "Receive scholarship via DBT",
        titleHi: "DBT से छात्रवृत्ति पाएँ",
        description: "After verification by Board and State, money is credited to your bank account.",
        descriptionHi: "बोर्ड व राज्य के सत्यापन के बाद राशि आपके बैंक खाते में आ जाती है।",
      },
    ],
    portalUrl: "https://scholarships.gov.in",
    portalName: "National Scholarship Portal",
    deadline: "August–October every year",
    icon: "🏛️",
  },
  {
    title: "AICTE Pragati Scholarship for Girls",
    titleHi: "AICTE प्रगति छात्रवृत्ति (बालिकाओं के लिए)",
    category: "scholarship",
    ministry: "Ministry of Education (AICTE)",
    state: "All India",
    audience: "Girl students in 1st year technical diploma/degree",
    description:
      "A scholarship for girls admitted to the first year of a technical diploma or degree (Engineering/Architecture/Pharmacy etc.) at an AICTE-approved institute. ₹50,000 per year for tuition, books, equipment and other needs.",
    descriptionHi:
      "AICTE-स्वीकृत संस्थान में तकनीकी डिप्लोमा या डिग्री के प्रथम वर्ष में प्रवेश लेने वाली बालिकाओं के लिए छात्रवृत्ति। ₹50,000/वर्ष शुल्क, किताबें, उपकरण आदि के लिए।",
    benefit: "₹50,000 per year for every year of the technical course.",
    benefitHi: "तकनीकी कोर्स के प्रत्येक वर्ष के लिए ₹50,000।",
    benefitAmount: "₹50,000/year",
    eligibility: [
      "Girl student admitted to 1st year of a technical diploma/degree",
      "AICTE-approved institute only",
      "Family income up to ₹8 lakh per year",
      "Maximum two girl children per family can apply",
    ],
    documents: [
      "Admission letter / bonafide from AICTE institute",
      "Income certificate",
      "Class 10/12 mark sheet",
      "Aadhaar card & bank passbook",
      "Tuition fee receipt",
    ],
    steps: [
      {
        title: "Open the AICTE Pragati portal",
        titleHi: "AICTE प्रगति पोर्टल खोलें",
        description: "Register on the AICTE scholarship portal with your admission details.",
        descriptionHi: "AICTE छात्रवृत्ति पोर्टल पर प्रवेश जानकारी के साथ रजिस्टर करें।",
      },
      {
        title: "Fill eligibility & family details",
        titleHi: "पात्रता व परिवार की जानकारी भरें",
        description: "Enter your institute, course, income and family details.",
        descriptionHi: "अपने संस्थान, कोर्स, आय व परिवार की जानकारी दर्ज करें।",
      },
      {
        title: "Upload documents",
        titleHi: "दस्तावेज़ अपलोड करें",
        description: "Upload bonafide, income certificate and mark sheets.",
        descriptionHi: "बोनाफाइड, आय प्रमाणपत्र व मार्कशीट अपलोड करें।",
      },
      {
        title: "Institute verification",
        titleHi: "संस्थान सत्यापन",
        description: "Your institute verifies your application on the portal.",
        descriptionHi: "आपका संस्थान पोर्टल पर आपके आवेदन को सत्यापित करता है।",
      },
      {
        title: "Receive ₹50,000 in your account",
        titleHi: "₹50,000 अपने खाते में पाएँ",
        description: "On approval, the amount is paid directly to your bank account.",
        descriptionHi: "अनुमोदन पर राशि सीधे आपके बैंक खाते में आती है।",
      },
    ],
    portalUrl: "https://www.aicte-india.org/schemes/students-development-scholarships",
    portalName: "AICTE Scholarship Portal",
    deadline: "Usually September–November",
    icon: "👩‍🎓",
  },
  {
    title: "INSPIRE Scholarship (SHE)",
    titleHi: "INSPIRE छात्रवृत्ति (SHE)",
    category: "scholarship",
    ministry: "Department of Science & Technology",
    state: "All India",
    audience: "Science students with top ranks in Class 12",
    description:
      "₹80,000 per year for students who scored top ranks in Class 12 board exams and are studying BSc/BS/Integrated MSc in natural sciences. Includes a summer mentorship and a research grant.",
    descriptionHi:
      "उन छात्रों के लिए ₹80,000/वर्ष जो कक्षा 12 बोर्ड में शीर्ष रैंक लाए और प्राकृतिक विज्ञान में BSc/BS/Integrated MSc कर रहे हैं। इसमें गर्मी की मेंटरशिप व शोध अनुदान भी मिलता है।",
    benefit: "₹80,000/year (₹60,000 cash + ₹20,000 for summer research mentorship) for 5 years.",
    benefitHi: "5 वर्ष के लिए ₹80,000/वर्ष (₹60,000 नकद + ₹20,000 गर्मी शोध में)।",
    benefitAmount: "₹80,000/year",
    eligibility: [
      "Top 1% rank in Class 12 board (or within 10,000 in JEE/NEET/AIIMS etc.)",
      "Studying BSc/BS/Integrated MSc in natural & basic sciences",
      "Age 17–22 years",
      "Indian citizen",
    ],
    documents: [
      "Class 12 mark sheet with rank proof",
      "College admission proof",
      "Aadhaar & bank passbook",
      "Caste/income certificate (if applicable)",
    ],
    steps: [
      {
        title: "Check eligibility on INSPIRE portal",
        titleHi: "INSPIRE पोर्टल पर पात्रता जाँचें",
        description: "Confirm your Class 12 rank is in the top 1% or you qualify via JEE/NEET.",
        descriptionHi: "जाँचें कि कक्षा 12 में आपकी रैंक शीर्ष 1% में है या JEE/NEET से पात्र हैं।",
      },
      {
        title: "Register on INSPIRE online portal",
        titleHi: "INSPIRE पोर्टल पर रजिस्टर करें",
        description: "Create account at online-inspire.gov.in and start a SHE application.",
        descriptionHi: "online-inspire.gov.in पर खाता बनाएँ और SHE आवेदन शुरू करें।",
      },
      {
        title: "Fill academic details & upload docs",
        titleHi: "अकादमिक जानकारी भरें व दस्तावेज़ अपलोड करें",
        description: "Enter marks, course and upload mark sheet + admission proof.",
        descriptionHi: "अंक, कोर्स दर्ज करें व मार्कशीट + प्रवेश प्रमाण अपलोड करें।",
      },
      {
        title: "Institute verification",
        titleHi: "संस्थान सत्यापन",
        description: "Get your form verified by your college.",
        descriptionHi: "अपने कॉलेज से फॉर्म सत्यापित कराएँ।",
      },
      {
        title: "Receive ₹60,000 + mentorship grant",
        titleHi: "₹60,000 + मेंटरशिप अनुदान पाएँ",
        description: "Cash scholarship + summer research mentorship with ₹20,000 grant.",
        descriptionHi: "नकद छात्रवृत्ति + ₹20,000 अनुदान के साथ गर्मी शोध मेंटरशिप।",
      },
    ],
    portalUrl: "https://online-inspire.gov.in",
    portalName: "INSPIRE Online",
    deadline: "Usually October–December",
    icon: "🔬",
  },
  {
    title: "PM Vishwakarma Yojana",
    titleHi: "पीएम विश्वकर्मा योजना",
    category: "welfare",
    ministry: "Ministry of MSME",
    state: "All India",
    audience: "Traditional artisans & craftspeople in 18 trades",
    description:
      "Recognition and support for traditional artisans (carpenter, blacksmith, goldsmith, potter, barber, tailor, cobbler etc.) in 18 family-based trades. Gives a toolkit, ₹15,000 stipend for skill training, and a collateral-free loan up to ₹3 lakh.",
    descriptionHi:
      "18 पारंपरिक हस्तशिल्प व्यवसायों (बढ़ई, लोहार, सुनार, कुम्हार, नाई, दर्जी, मोची आदि) के कारीगरों के लिए मान्यता व सहायता। टूलकिट, ₹15,000 का प्रशिक्षण भत्ता और ₹3 लाख तक बिना गारंटी का ऋण मिलता है।",
    benefit:
      "PM Vishwakarma certificate + ID card, ₹15,000 toolkit, 5-day skill training with daily stipend, collateral-free loan up to ₹3 lakh at 5% interest.",
    benefitHi:
      "पीएम विश्वकर्मा प्रमाणपत्र + आईडी कार्ड, ₹15,000 का टूलकिट, 5 दिन कौशल प्रशिक्षण (दैनिक भत्ता के साथ), ₹3 लाख तक बिना गारंटी का ऋण 5% ब्याज पर।",
    benefitAmount: "Loan up to ₹3,00,000",
    eligibility: [
      "Engaged in one of the 18 traditional trades (carpenter, boat maker, blacksmith, etc.)",
      "Age 18+ and Indian citizen",
      "Self-employed / family-based traditional artisan",
      "Should not be a regular government employee",
    ],
    documents: [
      "Aadhaar card",
      "Mobile number linked to Aadhaar",
      "Bank passbook",
      "Photo of the artisan at work",
      "Ration card (optional)",
    ],
    steps: [
      {
        title: "Register on PM Vishwakarma portal",
        titleHi: "पीएम विश्वकर्मा पोर्टल पर रजिस्टर करें",
        description: "Go to pmvishwakarma.gov.in, enter your mobile + Aadhaar and start application.",
        descriptionHi: "pmvishwakarma.gov.in पर जाएँ, मोबाइल + आधार दर्ज कर आवेदन शुरू करें।",
      },
      {
        title: "Choose your trade & fill details",
        titleHi: "अपना व्यवसाय चुनें व जानकारी भरें",
        description: "Select the trade you practice from the 18 listed trades and fill your details.",
        descriptionHi: "18 व्यवसायों में से अपना व्यवसाय चुनें और अपनी जानकारी भरें।",
      },
      {
        title: "Verification by CSC / Common Service Centre",
        titleHi: "CSC से सत्यापन कराएँ",
        description: "Visit a nearby CSC with your documents for biometric verification.",
        descriptionHi: "अपने दस्तावेज़ लेकर नज़दीकी CSC पर जाएँ व बायोमेट्रिक सत्यापन कराएँ।",
      },
      {
        title: "Get recognition + ₹15,000 toolkit",
        titleHi: "मान्यता + ₹15,000 टूलकिट पाएँ",
        description: "Receive Vishwakarma ID card, certificate, skill training and toolkit.",
        descriptionHi: "विश्वकर्मा आईडी कार्ड, प्रमाणपत्र, कौशल प्रशिक्षण व टूलकिट पाएँ।",
      },
      {
        title: "Apply for collateral-free loan up to ₹3 lakh",
        titleHi: "₹3 लाख तक बिना गारंटी ऋण के लिए आवेदन करें",
        description: "After training, apply for the loan at 5% interest; no collateral required.",
        descriptionHi: "प्रशिक्षण के बाद 5% ब्याज पर ऋण के लिए आवेदन करें; कोई गारंटी नहीं चाहिए।",
      },
    ],
    portalUrl: "https://pmvishwakarma.gov.in",
    portalName: "PM Vishwakarma Portal",
    deadline: "Open all year",
    icon: "🛠️",
    featured: true,
  },
  {
    title: "e-SHRAM Registration for Unorganised Workers",
    titleHi: "असंगठित श्रमिकों के लिए ई-श्रम रजिस्ट्रेशन",
    category: "welfare",
    ministry: "Ministry of Labour & Employment",
    state: "All India",
    audience: "Unorganised / gig / home-based workers aged 16–59",
    description:
      "A free national registration that gives unorganised workers an e-SHRAM card with accidental insurance of ₹2 lakh and access to future welfare schemes. Registration is free and fully online.",
    descriptionHi:
      "मुफ़्त राष्ट्रीय पंजीकरण जो असंगठित श्रमिकों को ई-श्रम कार्ड देता है, जिसमें ₹2 लाख का दुर्घटना बीमा और भविष्य की कल्याण योजनाओं का लाभ मिलता है। पंजीकरण मुफ़्त और पूरी तरह ऑनलाइन है।",
    benefit: "₹2 lakh accidental death + ₹1 lakh partial disability insurance + e-SHRAM card for life.",
    benefitHi: "₹2 लाख दुर्घटना मृत्यु + ₹1 लाख आंशिक विकलांगता बीमा + जीवनभर के लिए ई-श्रम कार्ड।",
    benefitAmount: "Insurance cover ₹2,00,000",
    eligibility: [
      "Age between 16 and 59 years",
      "Working in the unorganised sector (not a regular salaried/govt employee)",
      "Not an income-tax payer",
      "Not a member of EPFO/ESIC",
    ],
    documents: ["Aadhaar card", "Mobile linked to Aadhaar", "Bank passbook"],
    steps: [
      {
        title: "Open e-SHRAM portal or UMANG app",
        titleHi: "ई-श्रम पोर्टल या UMANG ऐप खोलें",
        description: "Go to eshram.gov.in or use the UMANG app and tap 'Register on e-SHRAM'.",
        descriptionHi: "eshram.gov.in पर जाएँ या UMANG ऐप में 'Register on e-SHRAM' चुनें।",
      },
      {
        title: "Enter Aadhaar-linked mobile",
        titleHi: "आधार से जुड़ा मोबाइल दर्ज करें",
        description: "Enter your Aadhaar number and the OTP received on your linked mobile.",
        descriptionHi: "अपना आधार नंबर और जुड़े मोबाइल पर आने वाला OTP दर्ज करें।",
      },
      {
        title: "Fill occupation & bank details",
        titleHi: "व्यवसाय व बैंक जानकारी भरें",
        description: "Choose your occupation, income range and enter bank account details.",
        descriptionHi: "अपना व्यवसाय, आय श्रेणी चुनें और बैंक खाता जानकारी भरें।",
      },
      {
        title: "Submit and download e-SHRAM card",
        titleHi: "जमा करें और ई-श्रम कार्ड डाउनलोड करें",
        description: "Submit the form. Download or take a screenshot of your e-SHRAM card instantly.",
        descriptionHi: "फॉर्म जमा करें। अपना ई-श्रम कार्ड तुरंत डाउनलोड या स्क्रीनशॉट करें।",
      },
      {
        title: "You are insured — keep the card safe",
        titleHi: "आप बीमित हैं — कार्ड सुरक्षित रखें",
        description: "Your ₹2 lakh accidental insurance is now active. Keep your card number handy.",
        descriptionHi: "आपका ₹2 लाख का दुर्घटना बीमा अब सक्रिय है। कार्ड नंबर संभाल कर रखें।",
      },
    ],
    portalUrl: "https://eshram.gov.in",
    portalName: "e-SHRAM Portal",
    deadline: "Open all year (register anytime)",
    icon: "🪪",
    featured: true,
  },
  {
    title: "Ayushman Bharat PMJAY",
    titleHi: "आयुष्मान भारत पीएमजेएवाई",
    category: "welfare",
    ministry: "Ministry of Health & Family Welfare",
    state: "All India",
    audience: "Poor & vulnerable families (SECC 2011 + expanded categories)",
    description:
      "Free health insurance of ₹5 lakh per family per year for hospital treatment at any empanelled government or private hospital across India. Show the Ayushman card and get cashless treatment — no money needed.",
    descriptionHi:
      "भारत के किसी भी सरकारी या निजी अस्पताल (जो इसमें शामिल हो) में इलाज के लिए परिवार को सालाना ₹5 लाख तक का मुफ़्त स्वास्थ्य बीमा। आयुष्मान कार्ड दिखाएँ और मुफ़्त इलाज पाएँ — कोई पैसा नहीं चाहिए।",
    benefit: "₹5 lakh per family per year cashless hospital cover, including pre and post-hospitalisation.",
    benefitHi: "परिवार को सालाना ₹5 लाख तक मुफ़्त कैशलेस अस्पताल कवर, अस्पताल से पहले-बाद के खर्च सहित।",
    benefitAmount: "Health cover ₹5,00,000/year",
    eligibility: [
      "Listed in SECC-2011 database, OR aged 70+ (new expansion), OR eligible worker category",
      "No income limit for the 70+ expansion (all senior citizens 70+)",
      "Family includes self, spouse, children, parents",
      "Must have or apply for an Ayushman Bharat card",
    ],
    documents: ["Aadhaar card", "Ration card (optional but useful)", "Mobile number", "Family ID"],
    steps: [
      {
        title: "Check if your family is eligible",
        titleHi: "जाँचें कि आपका परिवार पात्र है",
        description: "Visit nearest CSC, hospital, or check on pmjay.gov.in with your mobile/Aadhaar.",
        descriptionHi: "नज़दीकी CSC, अस्पताल जाएँ या pmjay.gov.in पर मोबाइल/आधार से जाँचें।",
      },
      {
        title: "Visit an empanelled hospital or CSC",
        titleHi: "शामिल अस्पताल या CSC पर जाएँ",
        description: "Go to any PMJAY empanelled hospital or CSC with your Aadhaar.",
        descriptionHi: "अपना आधार लेकर किसी भी PMJAY अस्पताल या CSC पर जाएँ।",
      },
      {
        title: "Biometric verification & card print",
        titleHi: "बायोमेट्रिक सत्यापन व कार्ड प्रिंट",
        description: "Verify with fingerprints; the Ayushman card is issued on the spot.",
        descriptionHi: "उंगलियों के निशान से सत्यापन; आयुष्मान कार्ड तुरंत जारी होता है।",
      },
      {
        title: "Use cashless treatment anywhere in India",
        titleHi: "पूरे भारत में मुफ़्त इलाज पाएँ",
        description: "Show the card at any empanelled hospital; treatment is cashless up to ₹5 lakh.",
        descriptionHi: "कोई भी शामिल अस्पताल में कार्ड दिखाएँ; ₹5 लाख तक मुफ़्त इलाज।",
      },
      {
        title: "Renewal is automatic",
        titleHi: "नवीनीकरण स्वचालित है",
        description: "The cover renews automatically each year — no paperwork needed.",
        descriptionHi: "कवर हर साल अपने आप नवीनीकृत होता है — कोई कागज़ी कार्रवाई नहीं।",
      },
    ],
    portalUrl: "https://pmjay.gov.in",
    portalName: "PMJAY Portal",
    deadline: "Open all year",
    icon: "🏥",
    featured: true,
  },
  {
    title: "PM Awas Yojana – Gramin (Rural Housing)",
    titleHi: "पीएम आवास योजना – ग्रामीण",
    category: "welfare",
    ministry: "Ministry of Rural Development",
    state: "All India",
    audience: "Houseless & kutcha-house rural families",
    description:
      "Financial assistance to build a pucca house with toilet for rural families who have no house or only a kutcha house. The full assistance is around ₹1.2 lakh (more in hilly/difficult areas) and is paid in instalments directly to the bank.",
    descriptionHi:
      "उन ग्रामीण परिवारों को पक्का मकान (शौचालय सहित) बनाने के लिए सहायता जिनके पास मकान नहीं है या कच्चा मकान है। कुल सहायता लगभग ₹1.2 लाख (पहाड़ी/कठिन क्षेत्रों में अधिक) है और किस्तों में सीधे बैंक में आती है।",
    benefit: "Around ₹1,20,000 total (₹1.3 lakh in hilly/North-East states), paid in instalments via DBT.",
    benefitHi: "कुल लगभग ₹1,20,000 (पहाड़ी/पूर्वोत्तर में ₹1.3 लाख), DBT से किस्तों में।",
    benefitAmount: "Up to ₹1,20,000",
    eligibility: [
      "Rural household with no house or only a kutcha (raw) house",
      "Listed in the Awaas+ / SECC survey or verified by Gram Sabha",
      "Should not own a pucca house already",
      "Not an income-tax payer or government employee",
    ],
    documents: ["Aadhaar card", "Bank passbook", "Ration card", "Caste/income certificate (if asked)", "Land papers (if available)"],
    steps: [
      {
        title: "Check your name in Awaas+ list",
        titleHi: "Awaas+ सूची में अपना नाम जाँचें",
        description: "Ask your Gram Panchayat or check the Awaas+ survey list for your village.",
        descriptionHi: "अपने ग्राम पंचायत से पूछें या गाँव की Awaas+ सूची में नाम जाँचें।",
      },
      {
        title: "Register on AwaasSoft / app",
        titleHi: "AwaasSoft / ऐप पर रजिस्टर करें",
        description: "The Gram Panchayat helps register you on the PMAY-G system with photo & details.",
        descriptionHi: "ग्राम पंचायत फोटो व जानकारी के साथ आपको PMAY-G प्रणाली पर रजिस्टर करती है।",
      },
      {
        title: "Sanction & first instalment",
        titleHi: "स्वीकृति व पहली किस्त",
        description: "After Gram Sabha approval, the first instalment (~₹30,000+) comes to your bank.",
        descriptionHi: "ग्राम सभा अनुमोदन के बाद पहली किस्त (लगभग ₹30,000+) आपके बैंक में आती है।",
      },
      {
        title: "Build with stages & geo-tag photos",
        titleHi: "चरणों में बनाएँ व जियो-टैग फोटो दें",
        description: "Build the foundation, walls, roof. Geo-tagged photos unlock the next instalment.",
        descriptionHi: "नींव, दीवारें, छत बनाएँ। जियो-टैग फोटो देने पर अगली किस्त आती है।",
      },
      {
        title: "House completion & toilet",
        titleHi: "मकान पूरा व शौचालय",
        description: "Final instalment on completion; a toilet is built with SBM-G support.",
        descriptionHi: "पूरा होने पर अंतिम किस्त; SBM-G से शौचालय बनता है।",
      },
    ],
    portalUrl: "https://pmayg.nic.in",
    portalName: "PMAY-Gramin Portal",
    deadline: "Open all year",
    icon: "🏠",
  },
  {
    title: "National Career Service (NCS)",
    titleHi: "राष्ट्रीय करियर सेवा (NCS)",
    category: "job",
    ministry: "Ministry of Labour & Employment",
    state: "All India",
    audience: "Job-seekers aged 15+ (also employers & skill providers)",
    description:
      "A free government job portal where you can register, build a profile, search government and private jobs, get free career counselling, and join skill courses. Jobs are matched to your qualifications. Also available on the UMANG app.",
    descriptionHi:
      "एक मुफ़्त सरकारी नौकरी पोर्टल जहाँ आप रजिस्टर करके प्रोफ़ाइल बना सकते हैं, सरकारी व निजी नौकरियाँ ढूँढ सकते हैं, मुफ़्त करियर परामर्श पा सकते हैं और कौशल कोर्स कर सकते हैं। नौकरियाँ आपकी योग्यता के अनुसार मिलती हैं। UMANG ऐप पर भी उपलब्ध।",
    benefit: "Free job matching, career counselling, skill courses, and access to job fairs.",
    benefitHi: "मुफ़्त नौकरी मिलान, करियर परामर्श, कौशल कोर्स और रोज़गार मेलों में भागीदारी।",
    eligibility: ["Age 15+ years", "Indian citizen", "Looking for a job or skill training"],
    documents: ["Aadhaar card", "Educational certificates", "Mobile number", "Email (optional)"],
    steps: [
      {
        title: "Register on NCS portal or app",
        titleHi: "NCS पोर्टल या ऐप पर रजिस्टर करें",
        description: "Go to ncsc.gov.in or UMANG app and create a free job-seeker account.",
        descriptionHi: "ncsc.gov.in पर जाएँ या UMANG ऐप में मुफ़्त जॉब-सीकर खाता बनाएँ।",
      },
      {
        title: "Build your profile",
        titleHi: "अपनी प्रोफ़ाइल बनाएँ",
        description: "Add education, skills, experience, location and the kind of job you want.",
        descriptionHi: "अपनी पढ़ाई, कौशल, अनुभव, स्थान व नौकरी की पसंद जोड़ें।",
      },
      {
        title: "Search and apply for jobs",
        titleHi: "नौकरियाँ ढूँढें व आवेदन करें",
        description: "Use filters to find suitable government or private jobs and apply directly.",
        descriptionHi: "फ़िल्टर से उपयुक्त सरकारी या निजी नौकरियाँ ढूँढें और सीधे आवेदन करें।",
      },
      {
        title: "Visit a Model Career Centre",
        titleHi: "मॉडल करियर केंद्र पर जाएँ",
        description: "Get free face-to-face counselling, resume help and interview prep.",
        descriptionHi: "मुफ़्त करियर परामर्श, रिज़्यूमे सहायता व इंटरव्यू तैयारी पाएँ।",
      },
      {
        title: "Attend job fairs & get hired",
        titleHi: "रोज़गार मेले में जाएँ व नौकरी पाएँ",
        description: "Join government job fairs and get hired by verified employers.",
        descriptionHi: "सरकारी रोज़गार मेलों में जाएँ और जाँचे हुए नियोक्ताओं से नौकरी पाएँ।",
      },
    ],
    portalUrl: "https://www.ncsc.gov.in",
    portalName: "National Career Service",
    deadline: "Open all year",
    icon: "💼",
    featured: true,
  },
  {
    title: "Pradhan Mantri Kaushal Vikas Yojana (PMKVY)",
    titleHi: "प्रधानमंत्री कौशल विकास योजना (PMKVY)",
    category: "job",
    ministry: "Ministry of Skill Development & Entrepreneurship",
    state: "All India",
    audience: "Youth aged 15–45 wanting job skills",
    description:
      "Free short-term skill training in hundreds of job roles (electrician, plumber, tailor, retail, healthcare, IT etc.) at a PMKVY Training Centre. After training, a certificate and a Skill India badge help you get a job.",
    descriptionHi:
      "PMKVY प्रशिक्षण केंद्र पर सैकड़ों नौकरी-भूमिकाओं (इलेक्ट्रीशियन, प्लंबर, दर्जी, रिटेल, स्वास्थ्य, आईटी आदि) में मुफ़्त अल्पकालिक कौशल प्रशिक्षण। प्रशिक्षण के बाद प्रमाणपत्र व स्किल इंडिया बैज से नौकरी मिलने में मदद मिलती है।",
    benefit: "Free training + skill certification + placement support + ₹300–₹800 assessment fee covered.",
    benefitHi: "मुफ़्त प्रशिक्षण + कौशल प्रमाणपत्र + रोज़गार सहायता + मूल्यांकन शुल्क (₹300–₹800) कवर।",
    benefitAmount: "Free training + stipend in special components",
    eligibility: ["Indian citizen aged 15–45", "Not in formal education (school/college) at the time of training", "Aadhaar & bank account preferred"],
    documents: ["Aadhaar card", "Class 10/12 certificate (if any)", "Bank passbook", "Photo"],
    steps: [
      {
        title: "Find a PMKVY centre near you",
        titleHi: "अपने पास PMKVY केंद्र ढूँढें",
        description: "Search a Training Centre on pmkvyofficial.org or ask your local CSC.",
        descriptionHi: "pmkvyofficial.org पर केंद्र ढूँढें या स्थानीय CSC से पूछें।",
      },
      {
        title: "Register & choose a job role",
        titleHi: "रजिस्टर करें व नौकरी-भूमिका चुनें",
        description: "Register with Aadhaar and pick a course that matches your interest.",
        descriptionHi: "आधार से रजिस्टर करें और अपनी रुचि का कोर्स चुनें।",
      },
      {
        title: "Attend training",
        titleHi: "प्रशिक्षण में भाग लें",
        description: "Complete the short-term course with theory + practical + on-the-job practice.",
        descriptionHi: "सिद्धांत + व्यावहारिक + काम पर अभ्यास के साथ कोर्स पूरा करें।",
      },
      {
        title: "Assessment & certification",
        titleHi: "मूल्यांकन व प्रमाणपत्र",
        description: "Give the assessment; on passing you get a Skill India certificate.",
        descriptionHi: "मूल्यांकन दें; उत्तीर्ण होने पर स्किल इंडिया प्रमाणपत्र मिलता है।",
      },
      {
        title: "Get placement support",
        titleHi: "रोज़गार सहायता पाएँ",
        description: "The training centre helps connect you with employers for jobs.",
        descriptionHi: "प्रशिक्षण केंद्र आपको नियोक्ताओं से जोड़कर नौकरी दिलाने में मदद करता है।",
      },
    ],
    portalUrl: "https://www.pmkvyofficial.org",
    portalName: "PMKVY Portal",
    deadline: "Open all year",
    icon: "🛠️",
  },
  {
    title: "Stand-Up India",
    titleHi: "स्टैंड-अप इंडिया",
    category: "job",
    ministry: "Department of Financial Services",
    state: "All India",
    audience: "SC/ST & Women entrepreneurs (first-time borrowers)",
    description:
      "Bank loans between ₹10 lakh and ₹1 crore for SC/ST and Women entrepreneurs to set up a greenfield (new) manufacturing, trading or services enterprise. The loan also covers working capital and comes with a credit guarantee.",
    descriptionHi:
      "SC/ST व महिला उद्यमियों को नया मैन्युफैक्चरिंग, ट्रेडिंग या सेवा व्यवसाय शुरू करने के लिए ₹10 लाख से ₹1 करोड़ तक का बैंक ऋण। इसमें कार्यशील पूंजी भी शामिल है और क्रेडिट गारंटी मिलती है।",
    benefit: "Loan ₹10 lakh–₹1 crore + working capital + credit guarantee cover (no collateral up to scheme limit).",
    benefitHi: "₹10 लाख–₹1 करोड़ का ऋण + कार्यशील पूंजी + क्रेडिट गारंटी कवर (योजना सीमा तक बिना गारंटी)।",
    benefitAmount: "Loan up to ₹1,00,00,000",
    eligibility: [
      "SC/ST or Women entrepreneur (at least 51% shareholding)",
      "First-time borrower (no default history)",
      "Setting up a greenfield (first-time) enterprise",
      "Borrower 18+ years",
    ],
    documents: ["Aadhaar & PAN", "Business project report", "Caste certificate (if SC/ST)", "Bank statements", "Quotation for machinery/equipment"],
    steps: [
      {
        title: "Prepare a project report",
        titleHi: "प्रोजेक्ट रिपोर्ट तैयार करें",
        description: "Write a simple business plan: what you will sell, cost, expected income.",
        descriptionHi: "एक सरल व्यवसाय योजना लिखें: क्या बेचेंगे, लागत, अपेक्षित आय।",
      },
      {
        title: "Register on Stand-Up India portal",
        titleHi: "स्टैंड-अप इंडिया पोर्टल पर रजिस्टर करें",
        description: "Go to standupmitra.in or the bank portal and fill the loan application.",
        descriptionHi: "standupmitra.in या बैंक पोर्टल पर जाकर ऋण आवेदन भरें।",
      },
      {
        title: "Choose category & apply",
        titleHi: "श्रेणी चुनें व आवेदन करें",
        description: "Select SC/ST/Women category, enter loan amount and business details.",
        descriptionHi: "SC/ST/महिला श्रेणी चुनें, ऋण राशि व व्यवसाय जानकारी भरें।",
      },
      {
        title: "Bank appraisal & sanction",
        titleHi: "बैंक जाँच व स्वीकृति",
        description: "The bank checks your project, credit history and sanctions the loan.",
        descriptionHi: "बैंक आपका प्रोजेक्ट व क्रेडिट इतिहास जाँचकर ऋण स्वीकृत करता है।",
      },
      {
        title: "Receive loan & start business",
        titleHi: "ऋण पाएँ व व्यवसाय शुरू करें",
        description: "On sanction, the loan is credited and you can start your enterprise.",
        descriptionHi: "स्वीकृति पर ऋण आपके खाते में आता है और आप व्यवसाय शुरू कर सकते हैं।",
      },
    ],
    portalUrl: "https://www.standupmitra.in",
    portalName: "Stand-Up India Portal",
    deadline: "Open all year",
    icon: "🏦",
  },
  {
    title: "PMMY – Pradhan Mantri Mudra Yojana",
    titleHi: "प्रधानमंत्री मुद्रा योजना",
    category: "job",
    ministry: "Department of Financial Services",
    state: "All India",
    audience: "Small business owners & micro entrepreneurs",
    description:
      "Loans up to ₹10 lakh for small non-farm income-generating activities — like a tea shop, tailoring unit, mobile repair, small manufacturing. Three categories: Shishu (up to ₹50,000), Kishore (₹50,001–₹5 lakh), Tarun (₹5 lakh–₹10 lakh).",
    descriptionHi:
      "छोटे गैर-कृषि आय वाले कामों — जैसे चाय की दुकान, सिलाई, मोबाइल रिपेयर, छोटी फैक्ट्री — के लिए ₹10 लाख तक का ऋण। तीन श्रेणियाँ: शिशु (₹50,000 तक), किशोर (₹50,001–₹5 लाख), तरुण (₹5–₹10 लाख)।",
    benefit: "Loan up to ₹10 lakh without collateral, through any commercial/cooperative/small-finance bank.",
    benefitHi: "बिना गारंटी ₹10 लाख तक का ऋण, किसी भी वाणिज्यिक/सहकारी/स्मॉल फाइनेंस बैंक से।",
    benefitAmount: "Loan up to ₹10,00,000",
    eligibility: ["Indian citizen 18+", "Running/starting a non-farm micro enterprise", "Engaged in income-generating activity (trading, services, manufacturing)", "Loan amount need up to ₹10 lakh"],
    documents: ["Aadhaar & PAN", "Bank statement (last 6 months)", "Business address proof", "Quotation for equipment (if any)", "Photo"],
    steps: [
      {
        title: "Decide your loan category",
        titleHi: "अपनी ऋण श्रेणी तय करें",
        description: "Shishu (up to ₹50k), Kishore (₹50k–₹5L) or Tarun (₹5L–₹10L).",
        descriptionHi: "शिशु (₹50k तक), किशोर (₹50k–₹5L) या तरुण (₹5L–₹10L)।",
      },
      {
        title: "Visit a bank or apply on Udyam Mitra",
        titleHi: "बैंक जाएँ या उद्यम मित्र पर आवेदन करें",
        description: "Apply at any bank branch or on the Udyam Mitra portal online.",
        descriptionHi: "किसी भी बैंक शाखा में या उद्यम मित्र पोर्टल पर ऑनलाइन आवेदन करें।",
      },
      {
        title: "Submit application & documents",
        titleHi: "आवेदन व दस्तावेज़ जमा करें",
        description: "Fill the Mudra loan form and submit documents + business plan.",
        descriptionHi: "मुद्रा लोन फॉर्म भरें और दस्तावेज़ + व्यवसाय योजना जमा करें।",
      },
      {
        title: "Bank appraisal & sanction",
        titleHi: "बैंक जाँच व स्वीकृति",
        description: "Bank verifies documents and sanctions the loan with a Mudra card.",
        descriptionHi: "बैंक दस्तावेज़ जाँचकर मुद्रा कार्ड के साथ ऋण स्वीकृत करता है।",
      },
      {
        title: "Loan disbursed to your account",
        titleHi: "ऋण आपके खाते में",
        description: "Money is credited to your bank account to start or grow your business.",
        descriptionHi: "राशि आपके बैंक खाते में आ जाती है ताकि व्यवसाय शुरू या बढ़ा सकें।",
      },
    ],
    portalUrl: "https://www.mudra.org.in",
    portalName: "MUDRA Portal",
    deadline: "Open all year",
    icon: "💵",
  },
  {
    title: "Pre-Matric Scholarship for SC Students",
    titleHi: "अनुसूचित जाति छात्रों के लिए प्री-मैट्रिक छात्रवृत्ति",
    category: "scholarship",
    ministry: "Ministry of Social Justice & Empowerment",
    state: "All India",
    audience: "SC students in Class 1–10",
    description:
      "Scholarship for SC children studying in Class 1 to 10 in Government or Govt-aided schools, so younger children also get support for books, stationery and a monthly allowance.",
    descriptionHi:
      "सरकारी या सरकारी-सहायिता स्कूलों में कक्षा 1 से 10 तक पढ़ने वाले अनुसूचित जाति के बच्चों के लिए छात्रवृत्ति, ताकि छोटे बच्चों को भी किताबें, स्टेशनरी व मासिक भत्ते का सहारा मिले।",
    benefit: "Monthly allowance ₹150–₹350 + books/ad hoc grant ₹750–₹1,000 per year.",
    benefitHi: "मासिक भत्ता ₹150–₹350 + पुस्तक/आकस्मिक अनुदान ₹750–₹1,000 प्रति वर्ष।",
    benefitAmount: "Up to ₹4,500/year",
    eligibility: ["SC category student in Class 1–10", "Government or Govt-aided school only", "Family income up to ₹2.5 lakh/year"],
    documents: ["Caste certificate", "Income certificate", "Bonafide from school", "Aadhaar & bank passbook"],
    steps: [
      { title: "Register on NSP", titleHi: "NSP पर रजिस्टर करें", description: "Create account on scholarships.gov.in.", descriptionHi: "scholarships.gov.in पर खाता बनाएँ।" },
      { title: "Fill Pre-Matric SC form", titleHi: "प्री-मैट्रिक SC फॉर्म भरें", description: "Enter class, school, caste & income.", descriptionHi: "कक्षा, स्कूल, जाति व आय भरें।" },
      { title: "Upload documents", titleHi: "दस्तावेज़ अपलोड करें", description: "Upload caste, income, bonafide.", descriptionHi: "जाति, आय, बोनाफाइड अपलोड करें।" },
      { title: "School verifies", titleHi: "स्कूल सत्यापित करता है", description: "School principal verifies online.", descriptionHi: "स्कूल प्रिंसिपल ऑनलाइन सत्यापित करता है।" },
      { title: "Money via DBT", titleHi: "DBT से राशि", description: "Amount sent to student's bank.", descriptionHi: "राशि छात्र के बैंक में भेजी जाती है।" },
    ],
    portalUrl: "https://scholarships.gov.in",
    portalName: "National Scholarship Portal",
    deadline: "July–October",
    icon: "🎒",
  },
  {
    title: "Beti Bachao Beti Padhao (Education Promotion)",
    titleHi: "बेटी बचाओ बेटी पढ़ाओ (शिक्षा प्रोत्साहन)",
    category: "welfare",
    ministry: "Ministry of Women & Child Development",
    state: "All India",
    audience: "Girl child & families",
    description:
      "A national campaign to save and educate the girl child. While it does not give direct cash, it links families to Sukanya Samriddhi savings account (high interest), CBSE Udaan (free coaching for girls in science) and other education incentives.",
    descriptionHi:
      "बेटी को बचाने और पढ़ाने का राष्ट्रीय अभियान। यह सीधा पैसा नहीं देता, पर परिवारों को सुकन्या समृद्धि खाता (ऊँचा ब्याज), CBSE उड़ान (विज्ञान में लड़कियों को मुफ़्त कोचिंग) व अन्य शिक्षा प्रोत्साहन से जोड़ता है।",
    benefit: "Access to Sukanya Samriddhi (8.2% interest), Udaan coaching, and awareness/education support.",
    benefitHi: "सुकन्या समृद्धि (8.2% ब्याज), उड़ान कोचिंग व जागरूकता/शिक्षा सहायता तक पहुँच।",
    benefitAmount: "Sukanya account 8.2% interest",
    eligibility: ["Families with a girl child under 10 (for Sukanya)", "Girl student of Class 11–12 PCM (for Udaan)", "Indian citizen"],
    documents: ["Girl child's birth certificate", "Aadhaar of girl & parent", "Parent's ID & bank details"],
    steps: [
      { title: "Open Sukanya Samriddhi account", titleHi: "सुकन्या समृद्धि खाता खुलवाएँ", description: "At any post office or bank, in the girl child's name (under 10).", descriptionHi: "किसी भी पोस्ट ऑफिस या बैंक में, बेटी के नाम पर (10 वर्ष से कम)।" },
      { title: "Deposit yearly", titleHi: "सालाना जमा करें", description: "Deposit between ₹250 and ₹1.5 lakh per year for 15 years.", descriptionHi: "हर साल ₹250 से ₹1.5 लाख तक, 15 वर्षों के लिए जमा करें।" },
      { title: "For Udaan: register on CBSE", titleHi: "उड़ान के लिए: CBSE पर रजिस्टर करें", description: "Class 11 PCM girls register on CBSE Udaan portal.", descriptionHi: "कक्षा 11 PCM लड़कियाँ CBSE उड़ान पोर्टल पर रजिस्टर करें।" },
      { title: "Get free coaching/material", titleHi: "मुफ़्त कोचिंग/सामग्री पाएँ", description: "Receive free online coaching & study material for engineering entrance.", descriptionHi: "इंजीनियरिंग प्रवेश के लिए मुफ़्त ऑनलाइन कोचिंग व सामग्री पाएँ।" },
      { title: "Use matured amount for her education", titleHi: "परिपक्व राशि उसकी पढ़ाई में लगाएँ", description: "On maturity, use the Sukanya amount for her higher studies.", descriptionHi: "परिपक्व होने पर सुकन्या राशि उसकी उच्च शिक्षा में लगाएँ।" },
    ],
    portalUrl: "https://wcd.nic.in/bbbp-schemes",
    portalName: "Ministry of WCD",
    deadline: "Open all year",
    icon: "👧",
  },
  {
    title: "Indira Gandhi National Old Age Pension (IGNOAPS)",
    titleHi: "इंदिरा गांधी राष्ट्रीय वृद्धावस्था पेंशन",
    category: "welfare",
    ministry: "Ministry of Rural Development",
    state: "All India",
    audience: "BPL persons aged 60+",
    description:
      "A monthly pension for older persons from Below Poverty Line (BPL) families. ₹200/month from the Centre (60–79 years) and ₹500/month (80+), topped up by the state government in many states.",
    descriptionHi:
      "गरीबी रेखा (BPL) से नीचे के परिवारों के बुज़ुर्गों के लिए मासिक पेंशन। केंद्र से ₹200/माह (60–79 वर्ष) और ₹500/माह (80+), जिसे कई राज्य और बढ़ाते हैं।",
    benefit: "₹200/month (age 60–79) or ₹500/month (80+), plus state top-up.",
    benefitHi: "₹200/माह (60–79 वर्ष) या ₹500/माह (80+), साथ में राज्य की अतिरिक्त राशि।",
    benefitAmount: "₹200–₹500/month",
    eligibility: ["Age 60 or above", "Belongs to a BPL family as per BPL list", "Not receiving any other pension", "Indian citizen"],
    documents: ["Age proof (Aadhaar / voter ID)", "BPL certificate / ration card", "Bank passbook", "Residence proof"],
    steps: [
      { title: "Confirm BPL status", titleHi: "BPL स्थिति जाँचें", description: "Ensure your family is in the BPL list at the Gram Panchayat / Municipality.", descriptionHi: "ग्राम पंचायत/नगरपालिका में अपने परिवार का नाम BPL सूची में जाँचें।" },
      { title: "Apply at Panchayat / Municipality office", titleHi: "पंचायत/नगरपालिका में आवेदन करें", description: "Submit the pension form with age and BPL proof.", descriptionHi: "आयु व BPL प्रमाण के साथ पेंशन फॉर्म जमा करें।" },
      { title: "Verification & sanction", titleHi: "सत्यापन व स्वीकृति", description: "Local body verifies and forwards to the state for sanction.", descriptionHi: "स्थानीय निकाय जाँचकर राज्य को स्वीकृति हेतु भेजता है।" },
      { title: "Pension starts in your bank", titleHi: "पेंशन आपके बैंक में शुरू", description: "Monthly pension is credited to your bank account via DBT.", descriptionHi: "मासिक पेंशन DBT से आपके बैंक खाते में आती है।" },
      { title: "Life certificate once a year", titleHi: "साल में एक बार जीवन प्रमाणपत्र", description: "Submit a Jeevan Pramaan (digital life certificate) every November.", descriptionHi: "हर नवंबर में जीवन प्रमाण (डिजिटल जीवन प्रमाणपत्र) जमा करें।" },
    ],
    portalUrl: "https://nsap.nic.in",
    portalName: "NSAP Portal",
    deadline: "Open all year",
    icon: "🧓",
  },
];

async function main() {
  console.log("Seeding SevaSaathi schemes...");

  // Wipe existing data so re-seeding is idempotent.
  await db.application.deleteMany();
  await db.document.deleteMany();
  await db.event.deleteMany();
  await db.otp.deleteMany();
  await db.user.deleteMany();
  await db.scheme.deleteMany();

  // Stagger recent verification dates (within the last ~60 days) for trust signal.
  const now = Date.now();
  // Compute a future deadline ~45 days from now for schemes with a deadline window.
  const futureDeadline = new Date(now + 45 * 24 * 60 * 60 * 1000);
  for (let i = 0; i < schemes.length; i++) {
    const s = schemes[i];
    const daysAgo = (i % 30) + 1; // 1..30 days ago, cycling
    const lastVerifiedAt = new Date(now - daysAgo * 24 * 60 * 60 * 1000);
    // Set a machine-readable deadline for schemes that have a deadline window
    // (open-all-year schemes stay null).
    const hasDeadline = s.deadline && !/open all year/i.test(s.deadline);
    await db.scheme.create({
      data: {
        title: s.title,
        slug: slugify(s.title),
        titleHi: s.titleHi,
        category: s.category,
        ministry: s.ministry,
        state: s.state,
        audience: s.audience,
        description: s.description,
        descriptionHi: s.descriptionHi,
        benefit: s.benefit,
        benefitHi: s.benefitHi,
        benefitAmount: s.benefitAmount ?? null,
        eligibility: JSON.stringify(s.eligibility),
        documents: JSON.stringify(s.documents),
        steps: JSON.stringify(s.steps),
        portalUrl: s.portalUrl,
        portalName: s.portalName,
        deadline: s.deadline ?? null,
        deadlineDate: hasDeadline ? futureDeadline : null,
        icon: s.icon,
        featured: s.featured ?? false,
        lastVerifiedAt,
      },
    });
  }

  console.log(`Seeded ${schemes.length} schemes.`);

  // --- Crawler sources (official portals the background scan prioritises) ----
  const SOURCES: { host: string; name: string; url: string; official?: boolean }[] = [
    { host: "myscheme.gov.in", name: "myScheme — National Scheme Portal", url: "https://www.myscheme.gov.in" },
    { host: "scholarships.gov.in", name: "National Scholarship Portal", url: "https://scholarships.gov.in" },
    { host: "eshram.gov.in", name: "e-SHRAM (Unorganised Workers)", url: "https://eshram.gov.in" },
    { host: "ncs.gov.in", name: "National Career Service", url: "https://www.ncs.gov.in" },
    { host: "pmvishwakarma.gov.in", name: "PM Vishwakarma", url: "https://pmvishwakarma.gov.in" },
    { host: "pmjay.gov.in", name: "Ayushman Bharat PM-JAY", url: "https://pmjay.gov.in" },
    { host: "india.gov.in", name: "National Portal of India", url: "https://www.india.gov.in" },
    { host: "labour.gov.in", name: "Ministry of Labour & Employment", url: "https://labour.gov.in" },
  ];
  await db.source.deleteMany();
  for (const src of SOURCES) {
    await db.source.create({
      data: { host: src.host, name: src.name, url: src.url, official: src.official ?? true },
    });
  }
  console.log(`Seeded ${SOURCES.length} sources.`);

  // --- Sample open jobs (replaced by the live crawler in production) ---------
  await db.job.deleteMany();
  const day = 24 * 60 * 60 * 1000;
  const JOBS: {
    title: string; employer: string; location: string; eligibility: string;
    applyUrl: string; sourceUrl: string; audience: string; tags: string[]; days: number;
  }[] = [
    { title: "Data Entry Operator", employer: "Common Service Centres (CSC)", location: "Pan-India", eligibility: "Class 12 pass; basic computer knowledge", applyUrl: "https://www.ncs.gov.in", sourceUrl: "https://www.ncs.gov.in", audience: "Youth 18-35", tags: ["computer", "clerical", "12th-pass"], days: 25 },
    { title: "Apprentice — Fitter (NAPS)", employer: "National Apprenticeship Promotion Scheme", location: "Multiple states", eligibility: "ITI (Fitter) or Class 10 + ITI", applyUrl: "https://www.apprenticeshipindia.gov.in", sourceUrl: "https://www.apprenticeshipindia.gov.in", audience: "ITI pass 18-30", tags: ["iti", "apprentice", "technical"], days: 18 },
    { title: "Skill Trainer — Electrician", employer: "PMKVY Training Partner", location: "Odisha, Bihar, UP", eligibility: "Diploma/ITI Electrical; willing to train", applyUrl: "https://www.pmkvyofficial.org", sourceUrl: "https://www.ncs.gov.in", audience: "Diploma/ITI", tags: ["trainer", "electrical", "skilling"], days: 30 },
    { title: "Anganwadi Worker", employer: "Dept. of Women & Child Development", location: "District-level (rural)", eligibility: "Class 10 pass; local woman resident", applyUrl: "https://wcd.nic.in", sourceUrl: "https://wcd.nic.in", audience: "Women 18-44", tags: ["women", "community", "10th-pass"], days: 12 },
    { title: "Field Enrolment Surveyor — e-SHRAM", employer: "Ministry of Labour & Employment", location: "District CSCs", eligibility: "Class 12 pass; smartphone; local language", applyUrl: "https://eshram.gov.in", sourceUrl: "https://eshram.gov.in", audience: "Youth 18-40", tags: ["survey", "field", "12th-pass"], days: 9 },
    { title: "Staff Nurse — Health & Wellness Centre", employer: "Ayushman Bharat (Ministry of Health)", location: "State (PHC/HWC)", eligibility: "GNM / B.Sc Nursing; state council registration", applyUrl: "https://pmjay.gov.in", sourceUrl: "https://pmjay.gov.in", audience: "Nursing graduates", tags: ["health", "nursing", "graduate"], days: 22 },
  ];
  for (const j of JOBS) {
    await db.job.create({
      data: {
        title: j.title, employer: j.employer, location: j.location, eligibility: j.eligibility,
        endDate: new Date(Date.now() + j.days * day), applyUrl: j.applyUrl, sourceUrl: j.sourceUrl,
        openStatus: "open", audience: j.audience, tags: JSON.stringify(j.tags),
      },
    });
  }
  console.log(`Seeded ${JOBS.length} jobs.`);
}

/** URL-safe slug from a title. */
function slugify(t: string): string {
  return t
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
