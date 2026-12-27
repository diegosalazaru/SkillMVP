export type BlogSection = {
  heading: string;
  points: string[];
};

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  intro: string;
  sections: BlogSection[];
  commonMistakes: string[];
  internalLinks: { href: string; label: string }[];
  checklist: string[];
  sources?: { href: string; label: string }[];
};

export const powerBiGuideSlug = "pl-300-microsoft-learn-vs-datacamp";

export const beginnerPythonGuideSlug = "python-for-beginners-saylor-microsoft-google";

export const machineLearningGuideSlug = "ibm-ai-engineering-vs-microsoft-learn";

export const blogPosts: BlogPost[] = [
  {
    slug: machineLearningGuideSlug,
    "title": "IBM AI Engineering vs Microsoft Learn: Which Machine Learning Path Fits?",
    "description": "Compare IBM AI Engineering's certificate program with Microsoft Learn's model-building and Azure Databricks paths by goal, prerequisites and cost.",
    "intro": "If you already code in Python, the choice is less about which provider wins and more about what you need to practice. Microsoft Learn offers a focused route into model-building; IBM's program spans machine learning and deep learning with projects and a certificate; Azure Databricks is a next step when you need experience running machine learning workflows on that platform.",
    "sections": [
      {
        "heading": "Start with your current skills, not the credential name",
        "points": [
          "Microsoft's Create machine learning models path covers data exploration, numeric prediction, classification, clustering and neural networks. Basic math is assumed; Python experience helps. Choose it to test whether these topics are the gap you need to close.",
          "IBM describes its AI Engineering program as an intermediate option for learners with Python, notebooks and math experience. The curriculum expands into deep learning libraries and broader AI projects. If you have not written Python before, work on those fundamentals first."
        ]
      },
      {
        "heading": "When IBM is a better fit for your goal",
        "points": [
          "Choose IBM if you want a structured sequence of practical work in Python, neural networks and frameworks such as PyTorch and TensorFlow, and if the program's completion credential matters to you. Review the current sequence of projects to make sure it fills gaps in your existing work rather than repeating material.",
          "Coursera offers enrollment and a shareable certificate, but do not assume that free enrollment means free access to every graded activity or the credential. Check subscription terms, any trial conditions, cancellation, and the total amount you expect to pay at your own pace. The current program page gives conflicting workload and course-count descriptions, so confirm the current sequence rather than relying on a fixed duration."
        ]
      },
      {
        "heading": "When Microsoft Learn is the better starting point",
        "points": [
          "If your immediate goal is to understand why a model succeeds or fails, start with the focused model-building path and apply the concepts yourself. Self-paced training materials are free; finishing a learning path is not a Microsoft professional certification. Check any separately required services or assessment terms.",
          "If you can already train models in Python and need to work with Spark jobs, MLflow or model deployment on Azure Databricks, the Databricks path is the more relevant follow-on. Microsoft explicitly suggests the model-building path as preparation. Azure workspace and compute usage can incur charges, even when the lessons themselves are free. Check access and budget before starting exercises."
        ]
      },
      {
        "heading": "Try one experiment before committing to a longer program",
        "points": [
          "Use a small public tabular dataset with a known numeric or categorical target. Hold out a test set; train a simple baseline model on the rest; compare the model against the baseline using an appropriate metric. Record one mistake you found and how you avoided leaking test data into training.",
          "If you struggle to interpret the result, focus first on model-building fundamentals. If you can explain it and want to explore neural networks or produce a broader project portfolio, inspect IBM's project sequence. If you already do this locally and need repeatable experiments across a shared cloud environment, compare the Databricks path. This exercise is an independent planning aid, not a provider assessment or an official credential."
        ]
      }
    ],
    "commonMistakes": [
      "Comparing a full certificate program with a single self-paced path as if they were equivalent qualifications.",
      "Treating free learning materials as proof that certification, graded assignments or cloud compute are also free.",
      "Paying for a broader program before identifying the skill gap you actually need to fill."
    ],
    "internalLinks": [
      {
        "href": "/compare?ids=ibm-ai-engineering-ibm,microsoft-learn-9d61457aeaaeb43bb1b142bc",
        "label": "Compare IBM AI Engineering and Microsoft Learn model-building"
      },
      {
        "href": "/compare?ids=microsoft-learn-9d61457aeaaeb43bb1b142bc,microsoft-learn-9f8f8ef77425ddf17c9a6654",
        "label": "Compare Microsoft Learn model-building and Azure Databricks"
      },
      {
        "href": "/skills/machine-learning",
        "label": "Browse Machine Learning courses"
      },
      {
        "href": "/skills/python",
        "label": "Build your Python foundations first"
      }
    ],
    "checklist": [
      "I can identify the model-building skill I want to practice.",
      "I checked Python and math prerequisites.",
      "I checked certificate access and payment terms separately from course access.",
      "I know whether I need a Databricks workspace and who pays for compute.",
      "I have a concrete project or experiment to judge my progress."
    ],
    "sources": [
      {
        "href": "https://www.coursera.org/professional-certificates/ai-engineer",
        "label": "Coursera: IBM AI Engineering program and prerequisites"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/create-machine-learn-models/",
        "label": "Microsoft Learn: Create machine learning models"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/build-operate-machine-learning-solutions-azure-databricks/",
        "label": "Microsoft Learn: Build machine learning solutions using Azure Databricks"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/support/faq",
        "label": "Microsoft Learn training and credentials FAQ"
      },
      {
        "href": "https://learn.microsoft.com/en-us/azure/databricks/getting-started/starter-journey/cost-monitoring/",
        "label": "Microsoft Learn: Azure Databricks cost controls"
      }
    ]
  },
  {
    slug: beginnerPythonGuideSlug,
    title: "Where to Start With Python: Saylor, Microsoft Learn, or Google?",
    description: "Compare Saylor CS105 and Microsoft Learn for your first Python course, or use Google's Python Class if you already know basic programming.",
    intro: "New to coding? Saylor CS105 offers a full introductory syllabus. Microsoft Learn offers a four-module first step if you want to set up VS Code and start writing code. If you already understand variables and if statements in another language, Google's exercises give you a way to practice Python syntax without repeating a full introductory course.",
    sections: [
      {
        heading: "Saylor CS105: start from zero and follow a full syllabus",
        points: [
          "Saylor estimates 41 hours. You start with basic programming and continue into functions, files, exceptions, and classes. Pick it if you want a fuller sequence you can work through at your own pace.",
          "Saylor lists free access and a free completion certificate. Its syllabus requires at least 70% on the final exam. This is a course completion certificate, not a professional certification."
        ]
      },
      {
        heading: "Two more options if you want to start free",
        points: [
          "Python for Everybody (PY4E) provides free lessons, a textbook and programming assignments. Try its materials if you prefer to work through programming fundamentals independently.",
          "If a credential matters too, freeCodeCamp offers a free Python certification with interactive practice, five required projects and an exam. The certification comes from freeCodeCamp; do not assume that it substitutes for a degree or another provider's credential. Both resources are editorial links, not additional listings in the comparison below."
        ]
      },
      {
        heading: "Microsoft Learn: write your first programs and set up VS Code",
        points: [
          "Part 1 is a beginner learning path with four modules. It covers basic input and output, working with data, setting up VS Code, and writing decisions in code. The setup module also introduces GitHub Copilot.",
          "Compare this path for its training and tooling. Do not treat it as a professional certification or assume that separate tools have the same access terms as the training."
        ]
      },
      {
        heading: "Already know how to code? Try Google's Python Class",
        points: [
          "Google provides free written materials, videos, and exercises for learners who already understand basic programming. Start with strings and lists, then progress to programs that work with files.",
          "This is a linked practice resource, not a third catalog listing or a credential in this comparison."
        ]
      },
      {
        heading: "A small exercise to make the decision",
        points: [
          "Write a script that asks for an item and its price, then prints whether the price is within a budget. Try it with two different prices and explain why the output changes.",
          "If the condition itself is new, work through a beginner path. If your main friction is editor setup, try the Microsoft Learn setup module. If the logic is already clear and you only need Python syntax practice, try a Google exercise next."
        ]
      }
    ],
    commonMistakes: [
      "Picking by certificate alone rather than by what you need to practice.",
      "Treating a resource for people with coding experience as a first lesson for someone who has never programmed."
    ],
    internalLinks: [
      { href: "/compare?ids=saylor-university-cs105,microsoft-learn-87c362119e3751b506a238e4", label: "Compare Saylor and Microsoft Learn side by side" },
      { href: "/skills/python", label: "Browse Python courses" }
    ],
    checklist: [
      "Decide whether you need programming fundamentals or just Python syntax practice.",
      "Try a short exercise before committing to a full syllabus.",
      "Check the provider's enrollment and certificate conditions if those matter to you."
    ],
    sources: [
      { href: "https://learn.saylor.org/course/cs105", label: "Saylor CS105 course page" },
      { href: "https://learn.saylor.org/mod/page/view.php?id=94217", label: "Saylor CS105 syllabus" },
      { href: "https://learn.microsoft.com/en-us/training/paths/get-started-with-python-fundamentals/", label: "Microsoft Learn Python Fundamentals" },
      { href: "https://developers.google.com/edu/python", label: "Google's Python Class and exercises" },
      { href: "https://www.py4e.com/", label: "Python for Everybody free learning materials" },
      { href: "https://www.freecodecamp.org/learn/python-v9/", label: "freeCodeCamp Python curriculum" },
      { href: "https://www.freecodecamp.org/news/freecodecamps-new-python-certification-is-now-live/", label: "freeCodeCamp Python certification requirements" }
    ]
  },
  {
    "slug": "dp-600-vs-dp-700",
    "title": "DP-600 vs. DP-700: Which Microsoft Fabric exam should you study for?",
    "description": "Choose DP-600 for Fabric analytics and semantic models or DP-700 for data ingestion and operations. Try both on one delivery dataset before booking an exam.",
    "intro": "Start with DP-600 (Fabric Analytics Engineer Associate) if your job is to make reporting metrics trustworthy and reusable. Start with DP-700 (Fabric Data Engineer Associate) if your job is to get data into Fabric reliably and keep those loads running. Both involve data preparation. The better first exam depends on which part of the work you need to own.",
    "sections": [
      {
        "heading": "DP-700: Get raw deliveries into a table you can trust",
        "points": [
          "Imagine that each depot sends a daily CSV with a delivery ID, depot, promised time, and actual delivery time. One file arrives late and another repeats a delivery. Your task is to get to one row per delivery in a Fabric lakehouse table without adding duplicates when a file is rerun. Keep a record of each load so someone can see when it failed or when a depot’s file is missing.",
          "That is the DP-700 side of the exercise: choose how to load and transform data, decide when the pipeline runs, and make failures visible. Start with Microsoft Learn’s Ingest data with Microsoft Fabric path for loading and orchestration. Use the official DP-700 study guide for the separate monitoring, troubleshooting, security, and optimization objectives."
        ]
      },
      {
        "heading": "DP-600: Turn the same table into a consistent report metric",
        "points": [
          "Use that same table to define an on-time delivery rate. Count completed deliveries with an actual time at or before their promised time, and divide by completed deliveries with both timestamps. Use the same DAX measure in a depot view and an overall view. Check the overall rate from the underlying counts instead of averaging the individual depot percentages.",
          "That is the DP-600 side of the exercise: turn a business rule into a reusable metric in a semantic model, the shared layer that defines relationships and calculations for reports. Start with the semantic-model path if you already know basic Power BI reporting, DAX, and dimensional modeling. The official DP-600 study guide also covers preparing data and maintaining and securing analytics assets."
        ]
      },
      {
        "heading": "Pick the first gap, not the higher exam number",
        "points": [
          "The exams overlap in data preparation, workspace security, and governance. DP-600 includes ingestion and transformation; DP-700 includes monitoring semantic model refresh. A useful tie-breaker is the failure you need to fix first: missing or duplicated records point toward DP-700; two reports disagreeing about the same metric point toward DP-600.",
          "Compare the two free Microsoft Learn paths below as targeted starting points, not full exam courses. Course completion does not earn either credential. Booking the exam is separate; use the official credential page to check current regional pricing. Hands-on Fabric practice also needs appropriate workspace access. Check Microsoft’s trial eligibility and your organization’s settings before assuming you can run exercises in Fabric."
        ]
      }
    ],
    "commonMistakes": [
      "Assuming DP-700 comes after DP-600 because the exam number is higher.",
      "Treating DP-600 as only report design or DP-700 as only copying files.",
      "Buying a course or booking an exam before checking which objectives and hands-on practice you still need."
    ],
    "internalLinks": [
      {
        "href": "/compare?ids=microsoft-learn-8cd25f528710ccb5952cd4d1,microsoft-learn-ab61d466e07f80e0952f07ef",
        "label": "Compare the Fabric ingestion and semantic-model learning paths"
      },
      {
        "href": "/blog/dp-900-vs-pl-300",
        "label": "Compare beginner cloud data concepts with Power BI report-building"
      }
    ],
    "checklist": [
      "I can say whether I need to own the data load or the reporting metric first.",
      "I checked the full study guide and chose which gap to practice.",
      "I checked Fabric workspace access and exam booking separately."
    ],
    "sources": [
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/fabric-analytics-engineer-associate/",
        "label": "Microsoft: Fabric Analytics Engineer Associate credential (DP-600)"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-600",
        "label": "Microsoft: DP-600 study guide"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/fabric-data-engineer-associate/",
        "label": "Microsoft: Fabric Data Engineer Associate credential (DP-700)"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-700",
        "label": "Microsoft: DP-700 study guide"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/design-manage-semantic-models-fabric/",
        "label": "Microsoft Learn: Design and manage semantic models in Microsoft Fabric"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/ingest-data-with-microsoft-fabric/",
        "label": "Microsoft Learn: Ingest data with Microsoft Fabric"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/support/faq",
        "label": "Microsoft Learn: Free training and account FAQ"
      },
      {
        "href": "https://learn.microsoft.com/en-us/fabric/fundamentals/fabric-trial",
        "label": "Microsoft: Fabric trial and workspace access"
      }
    ]
  },
  {
    "slug": "google-vs-ibm-data-analyst-certificate",
    "title": "Google vs IBM Data Analyst Certificate: Which to Choose?",
    "description": "Compare Google and IBM data analyst certificates by tools, portfolio projects, and learning goals. See which fits your needs before enrolling.",
    "intro": "Choose Google if you want a broad introduction to data analytics and an optional portfolio case study focused on explaining a business question. Choose IBM if you want more explicit practice with Excel, Python notebooks, and interactive dashboards. Both beginner programs on Coursera include spreadsheets, SQL, Python, and data visualization; compare the projects and current enrollment terms rather than choosing by tool name alone.",
    "sections": [
      {
        "heading": "Google: Build a case around a business question",
        "points": [
          "Google teaches a sequence that takes you from deciding what to ask through preparing, analyzing, and presenting the data. Its published curriculum includes Tableau, and the capstone offers an optional case study you can use in a portfolio. Look at that route if you want a work sample that explains your question, what the data shows, and what you’d do next."
        ]
      },
      {
        "heading": "IBM: Practice the steps in a notebook and a dashboard",
        "points": [
          "IBM lists Excel, Jupyter notebooks, Python libraries such as pandas, and Cognos Analytics. Its projects include spreadsheet analysis and dashboards. The capstone uses Python for data preparation and analysis, and includes an interactive dashboard and presentation. Look at that route if you want to practice showing how you got to a result, not just presenting it."
        ]
      },
      {
        "heading": "Try one question in both styles",
        "points": [
          "Imagine a shop processed four online orders and six in-store orders. Two online orders and one in-store order were returned. Compare the return rate, not just the raw tally: online is 2 of 4 (50%), in-store is 1 of 6 (about 17%), and overall it’s 3 of 10 (30%). This is an original exercise, not a program assignment.",
          "For the case-study version, write a three-sentence note to the shop owner. State the question, give both rates, and explain why ten orders aren’t enough to infer a persistent channel difference. For the notebook or dashboard version, build a small table with orders, returns, and the formula for each rate; make a chart that shows the denominators. Choose the program that gives you more practice on the part you found harder. You can try both versions in a spreadsheet."
        ]
      },
      {
        "heading": "Check the terms for the certificate you want",
        "points": [
          "Before enrolling, open each exact Coursera offer and check the price shown for your region, what access includes, and what you must complete to earn the certificate. Don’t treat incomplete pricing in the side-by-side comparison as zero, or assume a free enrollment prompt means the certificate is free."
        ]
      }
    ],
    "commonMistakes": [
      "Treating the programs as a choice between R and Python rather than checking the current syllabi.",
      "Picking the larger return count without dividing by the number of orders.",
      "Assuming that a shared platform means both programs have identical pricing or completion terms."
    ],
    "internalLinks": [
      {
        "href": "/compare?ids=google-data-analytics-google,ibm-data-analyst-ibm",
        "label": "Compare Google Data Analytics and IBM Data Analyst side by side"
      },
      {
        "href": "/skills/data-analysis",
        "label": "Browse other data analysis courses"
      }
    ],
    "checklist": [
      "I know whether I need more practice telling the story or reproducing the analysis.",
      "I checked the course list and the format of the projects I want to do.",
      "I checked the current offer and certificate requirements on Coursera."
    ],
    "sources": [
      {
        "href": "https://www.coursera.org/professional-certificates/google-data-analytics",
        "label": "Coursera: Google Data Analytics curriculum and case study"
      },
      {
        "href": "https://www.coursera.org/professional-certificates/ibm-data-analyst",
        "label": "Coursera: IBM Data Analyst curriculum and hands-on projects"
      },
      {
        "href": "https://www.coursera.org/learn/google-data-analytics-capstone",
        "label": "Coursera: Google capstone and optional portfolio case study"
      },
      {
        "href": "https://www.coursera.org/learn/ibm-data-analyst-capstone-project",
        "label": "Coursera: IBM capstone and interactive dashboard"
      }
    ]
  },
  {
    "slug": "google-data-analytics-vs-microsoft-learn",
    "title": "Google Data Analytics Certificate vs. Microsoft Learn: Where to Start",
    "description": "Compare Google’s beginner certificate with Microsoft Learn’s Power BI and Fabric introduction. Try a four-row orders exercise to see what you need to learn first.",
    "intro": "Start with Google’s Data Analytics Professional Certificate if you want a structured beginner program that takes you from a business question to a case study. Start with Microsoft Learn’s Get started with Microsoft data analytics if you already work with data and need a short introduction to Power BI and Fabric. The Microsoft path can help you start preparing for PL-300, but it does not award that certification.",
    "sections": [
      {
        "heading": "What each option helps you practice",
        "points": [
          "The Google program on Coursera covers the broader analysis workflow: framing questions, preparing and cleaning data, analyzing it, and explaining findings. Spreadsheets, SQL, and Tableau are among the tools covered. The program includes a case study and leads to a Google certificate when you meet its completion requirements.",
          "Microsoft Learn’s four-module path introduces the analytics process, Power BI reports, and how Fabric fits into an analytics workflow. Microsoft lists no prerequisites, even though it labels the path intermediate. It’s a way to get oriented, not a substitute for a full beginner curriculum or hands-on PL-300 preparation."
        ]
      },
      {
        "heading": "Try one dataset before choosing",
        "points": [
          "Put four rows in a spreadsheet: order A01, North, 40; another identical A01 row; order A02, North, 15; and order A03, no region, 20. Assume the repeated A01 row is an accidental duplicate. Remove that copy and keep A03 under “Unknown” rather than guessing its region. You should get North 55, Unknown 20, and a total of 75.",
          "Was it harder to decide which rows counted and explain why? Start with the broader Google curriculum. If the cleanup was easy, sketch a report with a region filter. North alone should show 55, and clearing the filter should restore 75, with Unknown still visible. If turning the analysis into a report is your sticking point, start with the Microsoft Learn path. You can try this on paper or in a spreadsheet; a paid lab is not required for the exercise."
        ]
      },
      {
        "heading": "Check what enrollment includes",
        "points": [
          "If you want the Google certificate, check the exact Coursera offer for access, billing, and completion requirements. “Enroll for free” on the program page does not mean you can earn the certificate for free.",
          "If you want the Microsoft Power BI Data Analyst Associate credential, check PL-300 separately. The learning path, access to features for practical exercises, and the exam are separate. If you only need to build a report at work, try the relevant lessons before committing to either credential."
        ]
      }
    ],
    "commonMistakes": [
      "Comparing a full certificate program with a short introduction as if they were equivalent.",
      "Dropping orders with an unknown region and reporting an understated total.",
      "Assuming a course includes a certification exam or the tools required for every exercise."
    ],
    "internalLinks": [
      {
        "href": "/compare?ids=google-data-analytics-google,data-analytics-microsoft-learn",
        "label": "Compare Google Data Analytics and Microsoft Learn side by side"
      },
      {
        "href": "/skills/data-analysis",
        "label": "Browse other data analysis courses"
      },
      {
        "href": "/blog/pl-300-microsoft-learn-vs-datacamp",
        "label": "See what dedicated PL-300 preparation involves"
      }
    ],
    "checklist": [
      "I know whether I need broad analysis practice or a Power BI introduction.",
      "I can explain both my cleanup choices and which orders the report counts.",
      "I checked what the exact course offer includes before enrolling."
    ],
    "sources": [
      {
        "href": "https://www.coursera.org/professional-certificates/google-data-analytics",
        "label": "Coursera: Google Data Analytics Professional Certificate curriculum and enrollment"
      },
      {
        "href": "https://grow.google/certificates/data-analytics/",
        "label": "Google: Data Analytics Certificate and case study"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/data-analytics-microsoft/",
        "label": "Microsoft Learn: Get started with Microsoft data analytics"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/data-analyst-associate/",
        "label": "Microsoft: Power BI Data Analyst Associate and PL-300"
      }
    ]
  },
  {
    "slug": "dp-900-vs-pl-300",
    "title": "DP-900 vs. PL-300: Azure Data Fundamentals or Power BI?",
    "description": "Choose DP-900 for cloud data fundamentals or PL-300 for building and governing Power BI reports. Try both kinds of work before paying for an exam.",
    "intro": "Start with DP-900 material if you need to understand how cloud data is stored and used. Start with PL-300 material if you need to clean, model, and report on data in Power BI. Microsoft does not list DP-900 as a requirement for PL-300, so there’s no need to book both exams just to learn Power BI.",
    "sections": [
      {
        "heading": "DP-900: Understand the data before it reaches a report",
        "points": [
          "Azure Data Fundamentals is a beginner credential. Its exam focuses on data concepts, relational and non-relational data in Azure, and analytics workloads. You’ll encounter Power BI as part of the analytics landscape, but that is not the same as learning to build a Power BI model.",
          "Try this after reading Microsoft Learn’s core data concepts path: imagine an online store saving each order and a manager reviewing sales by region each month. Explain why entering an order is a transactional workload and summarizing orders is an analytical workload. Then explain why the store might use relational tables for orders and a different data store for flexible product documents. You can reason through this without deploying Azure resources."
        ]
      },
      {
        "heading": "PL-300: Turn the same data into a report someone can use",
        "points": [
          "Power BI Data Analyst Associate is an intermediate credential. Its exam covers preparing and modeling data, building reports, and managing and securing Power BI. Microsoft also expects you to be comfortable with Power Query and DAX (Data Analysis Expressions).",
          "Read Microsoft’s Financial Sample tutorial first. If you have Power BI Desktop available, try importing the sample workbook, setting the sales column to a numeric type in Power Query, and creating a DAX measure for total sales. Chart the result by country or region and check the total against the workbook. That’s a practice task, not a full exam simulation; publishing and sharing are separate from this local exercise."
        ]
      },
      {
        "heading": "Decide what to study before booking an exam",
        "points": [
          "If the data-store choice or workload definitions stopped you, start with the DP-900 material. If the difficulty was preparing data, writing the measure, or checking the report, focus on Power BI practice. The two paths overlap in vocabulary, not in what they teach you to do.",
          "Reading the Microsoft material and booking a certification exam are separate. If you want the credential, use Microsoft’s current objectives and check the exam fee for your region. If you only need the skill, decide whether you can complete your target task before paying for an exam or a course."
        ]
      }
    ],
    "commonMistakes": [
      "Taking DP-900 because it sounds like a mandatory step toward PL-300.",
      "Expecting introductory data material to replace practice with Power Query and DAX.",
      "Assuming a course includes an exam voucher, software access, or a hosted lab."
    ],
    "internalLinks": [
      {
        "href": "/blog/pl-300-microsoft-learn-vs-datacamp",
        "label": "Compare Microsoft Learn and DataCamp for PL-300 preparation"
      },
      {
        "href": "/blog/dp-600-vs-dp-700",
        "label": "Already working in Fabric? Compare the DP-600 and DP-700 paths"
      },
      {
        "href": "/skills/data-analysis",
        "label": "Compare data analysis courses by price and practical work"
      }
    ],
    "checklist": [
      "I know whether I need cloud data fundamentals or Power BI report-building skills.",
      "I tried a task that matches the work I want to do.",
      "I checked exam fees and any software or account requirements separately."
    ],
    "sources": [
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/azure-data-fundamentals/",
        "label": "Microsoft: Azure Data Fundamentals credential and exam details"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-900",
        "label": "Microsoft: DP-900 study objectives"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/azure-data-fundamentals-explore-core-data-concepts/",
        "label": "Microsoft Learn: Explore core data concepts"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/data-analyst-associate/",
        "label": "Microsoft: Power BI Data Analyst Associate credential and exam details"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300",
        "label": "Microsoft: PL-300 study objectives"
      },
      {
        "href": "https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-excel-stunning-report",
        "label": "Microsoft: Build a Power BI Desktop report from the Financial Sample"
      }
    ]
  },
  {
    "slug": "ai-901-vs-ai-900",
    "title": "AI-901 vs. AI-900: What to Study for Azure AI Fundamentals",
    "description": "AI-900 is retired. See what Microsoft’s AI-901 exam tests, what you can practice without Azure, and what to check before paying for prep.",
    "intro": "If you want the Azure AI Fundamentals credential, prepare for AI-901. Microsoft retired AI-900 on June 30, 2026. If you only need AI literacy, start with the concepts and a browser exercise; you don’t have to book an exam or provision Azure to find out what you need next.",
    "sections": [
      {
        "heading": "What changed for exam candidates?",
        "points": [
          "The credential name is still Azure AI Fundamentals, but AI-901 is the exam Microsoft now lists. An old AI-900 course may still explain useful ideas, but use the current AI-901 objectives to decide what to keep.",
          "In the published objectives, 40–45% covers AI concepts and capabilities and 55–60% covers implementing AI solutions with Microsoft Foundry. Microsoft expects some familiarity with Python and Azure resources. If you have only used chat apps, work through basic Python syntax and Azure concepts before attempting the implementation exercises."
        ]
      },
      {
        "heading": "Start with a no-subscription practice route",
        "points": [
          "Open Microsoft’s AI concepts path and pick one task to explain in your own words. For example, describe when a team needs to extract text from a document rather than generate a new answer. Then use the local browser exercises to try a matching task.",
          "These exercises use a model that runs in your browser and don't require an Azure subscription. They teach the underlying concepts through simplified interfaces; they are not practice deploying or configuring a real Foundry project."
        ]
      },
      {
        "heading": "When Foundry practice and paid prep make sense",
        "points": [
          "If the credential is your goal, use the separate Azure applications and agents path to work on the implementation objectives. Microsoft's Foundry lab instructions require an Azure subscription to run those exercises. Check your permissions and any resource or model charges before starting; reading the instructions does not include Azure capacity.",
          "Use Microsoft’s exam page for the current study guide and its sign-in link to the practice assessment. If you're considering paid training, check whether it maps to AI-901, provides guided Foundry practice, and explicitly includes lab access or a voucher. Course completion does not earn the credential; check the separate exam fee for your region."
        ]
      }
    ],
    "commonMistakes": [
      "Buying AI-900 prep because the credential name still matches.",
      "Treating local browser exercises as a substitute for Azure implementation practice.",
      "Assuming a course price includes cloud usage or the exam."
    ],
    "internalLinks": [
      {
        "href": "/skills/ai",
        "label": "Browse AI courses if you only need the underlying skills"
      },
      {
        "href": "/skills/python",
        "label": "Compare beginner Python courses before the implementation labs"
      },
      {
        "href": "/blog/what-to-compare-before-paying-for-a-course",
        "label": "Check what a paid course includes before enrolling"
      }
    ],
    "checklist": [
      "I know whether my goal is AI literacy or the Microsoft credential.",
      "I mapped my study plan to the current AI-901 objectives.",
      "I checked Azure access and costs separately from any course or exam fee."
    ],
    "sources": [
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-900",
        "label": "Microsoft: AI-900 retirement"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-fundamentals/",
        "label": "Microsoft: Azure AI Fundamentals credential requirements"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/exams/ai-901/",
        "label": "Microsoft: AI-901 objectives, assessment and exam fee"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/ai-concepts/",
        "label": "Microsoft Learn: AI concepts for technical learners"
      },
      {
        "href": "https://microsoftlearning.github.io/mslearn-ai-concepts/",
        "label": "Microsoft Learning: local browser exercises without an Azure subscription"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/get-started-ai-apps-agents/",
        "label": "Microsoft Learn: AI applications and agents on Azure"
      },
      {
        "href": "https://microsoftlearning.github.io/mslearn-ai-fundamentals/",
        "label": "Microsoft Learning: Foundry practice and subscription requirements"
      }
    ]
  },
  {
    "slug": "az-400-vs-az-401",
    "title": "AZ-400 vs. AZ-401: Which DevOps exam should you prepare for?",
    "description": "Microsoft is retiring AZ-400 on February 1, 2027. Compare prerequisites, what you can reuse from AZ-400 training, and when it makes sense to switch to AZ-401.",
    "intro": "If you are starting from scratch and want a Microsoft DevOps credential, plan around AZ-401 rather than buying an AZ-400 course by default. If you are already close to taking AZ-400, first check whether you can finish both the exam and the certification requirements before February 1, 2027. If your goal is hands-on DevOps rather than the credential, use the objectives to pick what to practice without committing to either exam.",
    "sections": [
      {
        "heading": "What is changing, and when?",
        "points": [
          "Microsoft lists February 1, 2027 as the retirement date for AZ-400, the DevOps Engineer Expert certification, and its renewal assessments. A credential you earn or renew before retirement stays active on your transcript until its own expiration date.",
          "As of December 27, 2026, Microsoft’s AZ-401 exam page still lists it as a beta. Microsoft announced that December was the target for general availability, not a confirmed date you can plan around. Beta results are not immediate. Check the current exam page before booking, especially if you need a result by a deadline.",
          "Microsoft’s AZ-401 launch announcement specifies passing AZ-401 plus either AZ-104 (Azure Administrator) or GH-300 (GitHub Copilot) for the new expert certification. The beta credential page prominently lists AZ-401, so read the announcement as well and confirm how your existing exams count before paying. Do not treat AZ-400 as a substitute for AZ-401."
        ]
      },
      {
        "heading": "What you can reuse from AZ-400 preparation",
        "points": [
          "Compare the official study guides rather than the course names. Both cover source control, build and release pipelines, security and compliance, and monitoring. Reuse labs where you can show that a pull request triggers checks, that a release needs approval, and that failures are visible.",
          "AZ-401 adds explicit AI-assisted workflows using Azure DevOps and GitHub. Start in a practice repository: let an AI assistant suggest a workflow edit, inspect the diff yourself, and check that approvals and permissions still behave as intended. A course that only shows how to generate code does not cover that decision.",
          "Microsoft Learn now has four advanced AZ-401-titled learning paths covering planning, building, deployment and operations. Treat them as complementary practice paths rather than separate credentials or proof that the exam training collection is complete. Compare their topics and prerequisites to decide what to practice next."
        ]
      },
      {
        "heading": "What to do before spending",
        "points": [
          "Already booked AZ-400? Check your prerequisite credential, exam appointment, and buffer before retirement. If you cannot complete the requirements in time, reuse your labs and map the gaps to the AZ-401 study guide.",
          "Starting AZ-401 from scratch? Compare the content of AZ-104 and GH-300 against your day-to-day work. Administration practice is useful if you work with Azure resources; Copilot practice is useful if you need to build fluency with AI-assisted coding. If you already passed one, verify whether it counts before booking it again.",
          "Before buying a prep course, ask which exam and study-guide revision it maps to, whether labs need paid Azure resources or a Copilot plan, and whether an exam voucher is included. Check each local exam fee separately. Course completion alone does not award the Microsoft credential."
        ]
      }
    ],
    "commonMistakes": [
      "Buying an AZ-400 course simply because it says “DevOps Expert.”",
      "Planning around an unconfirmed AZ-401 release date or same-day beta result.",
      "Assuming you need to pay for both prerequisite exams."
    ],
    "internalLinks": [
      {
        "href": "/compare?ids=microsoft-learn-fcc8d3fdccdab2da9fb40ec2,microsoft-learn-fa041e04fab56c8183fe65b1",
        "label": "Compare AZ-401 planning and build practice"
      },
      {
        "href": "/compare?ids=microsoft-learn-0f63ef1079b577a2987cc5f6,microsoft-learn-f07b2fceb685879dbeb08a03",
        "label": "Compare AZ-401 deployment and operations practice"
      },
      {
        "href": "/skills/cloud-computing",
        "label": "Compare cloud courses for Azure fundamentals and practice"
      },
      {
        "href": "/blog/what-to-compare-before-paying-for-a-course",
        "label": "Check a prep course’s real cost before you pay"
      }
    ],
    "sources": [
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/devops-engineer/",
        "label": "AZ-400 certification and renewal retirement"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/support/credential-retirement",
        "label": "Microsoft policy on active and retired credentials"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/exams/az-401/",
        "label": "AZ-401 exam status and regional pricing"
      },
      {
        "href": "https://techcommunity.microsoft.com/blog/skills-hub-blog/new-microsoft-certified-agentic-devops-engineer-expert/4528356",
        "label": "Microsoft’s AZ-401 launch announcement and prerequisite exams"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-400",
        "label": "Official AZ-400 study guide"
      },
      {
        "href": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-401",
        "label": "Official AZ-401 study guide"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/az-401-plan-govern-agentic-devops/",
        "label": "Microsoft Learn: AZ-401 planning and governance practice"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/az-401-build-validate-governed-ai/",
        "label": "Microsoft Learn: AZ-401 build and validation practice"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/az-401-deploy-safely-ai-automation/",
        "label": "Microsoft Learn: AZ-401 deployment practice"
      },
      {
        "href": "https://learn.microsoft.com/en-us/training/paths/az-401-operate-evolve-agentic-devops/",
        "label": "Microsoft Learn: AZ-401 operations practice"
      }
    ],
    "checklist": [
      "I know whether I need a credential by a deadline or just the practical skills.",
      "I checked exam status, prerequisite credit, and region-specific fees.",
      "I chose a lab that fills a named gap before paying for prep."
    ]
  },
  {
    slug: powerBiGuideSlug,
    title: "PL-300 Prep: Microsoft Learn vs. DataCamp",
    description:
      "Preparing for Microsoft’s Power BI exam? Compare free Microsoft Learn training with DataCamp’s paid practice, then check the real cost with and without an exam voucher.",
    intro:
      "If your goal is to pass PL-300, start with Microsoft Learn. Pay for a structured track only if you need more guided practice or know what you will do with it. Both routes prepare you for the same separate Microsoft exam; completing a course is not the same as earning the certification.",
    sections: [
      {
        heading: "Start free if you can organize your own practice",
        points: [
          "Use Microsoft’s study guide as a checklist: prepare data, model it, build and analyze reports, and manage and secure Power BI assets. Check the objectives for your exam date.",
          "Try one project before you pay. Open Microsoft’s public PL-300 lab directory and use the exercises on data cleaning, DAX and report design as a checklist. In Power BI Desktop on Windows, clean a public dataset in Power Query, build one measure and explain what your report shows.",
          "Check the setup before assuming you can run every lab locally. The written instructions are public, but some Power BI Service exercises need a work or school account, and individual labs can have extra setup. Public instructions don’t include a hosted lab, a Service license or the exam.",
          "If you can repeat the workflow without the instructions, keep studying with the free route and focus on the steps that still trip you up. If the concepts are the problem, guided exercises may help. If access or setup is the problem, check what the paid track actually provides before subscribing.",
          "Use Microsoft’s practice assessment to decide what to revisit. Microsoft points to a newer assessment that requires sign-in."
        ]
      },
      {
        heading: "Consider DataCamp if you need guided exercises",
        points: [
          "The Data Analyst in Power BI track offers structured hands-on practice. It is a paid route to preparing for PL-300, not an alternative exam or an included certification.",
          "DataCamp says paying subscribers who complete the full track can qualify for a 50% exam voucher. Allow for delivery after finishing the track and check the voucher expiry before you set an exam date."
        ]
      },
      {
        heading: "Compare the total cost before subscribing",
        points: [
          "Microsoft Learn training has no course fee; the exam price depends on where you take it. Check the local exam fee separately.",
          "DataCamp’s annual plan is billed upfront: its displayed monthly equivalent is not a monthly installment. If you choose an actual monthly plan, use the number of months you expect to need, and check currency and taxes at checkout.",
          "Let E be the full local exam fee and C your total DataCamp cost. If you have no separate exam voucher, free Microsoft Learn prep plus the exam costs E. DataCamp plus the exam costs C + 0.5 × E if its 50% voucher is valid and applied, or C + E without it. With the DataCamp voucher, that route costs less than this baseline only if C is below half the full exam fee. If you already have a separate valid PL-300 voucher, compare what you would actually pay for each route in the same currency, including any conversion costs. Don’t assume buying training saves you money."
        ]
      }
    ],
    commonMistakes: [
      "Treating a course completion badge as the Microsoft certification.",
      "Comparing the advertised monthly equivalent of a yearly plan against a true monthly charge.",
      "Counting the voucher before checking eligibility and delivery."
    ],
    internalLinks: [
      { href: "/courses/data-analytics-microsoft-learn", label: "View the free Microsoft Data Analytics learning path" },
      { href: "/skills/data-analysis", label: "Browse free and paid Data Analysis courses" },
      { href: "/blog/free-vs-paid-courses-what-really-changes", label: "When free training is enough" }
    ],
    sources: [
      { href: "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300", label: "Microsoft’s official PL-300 study guide" },
      { href: "https://learn.microsoft.com/en-us/credentials/certifications/exams/pl-300/", label: "Microsoft PL-300 exam and regional pricing" },
      { href: "https://microsoftlearning.github.io/PL-300-Microsoft-Power-BI-Data-Analyst/", label: "Microsoft’s public PL-300 lab exercises" },
      { href: "https://microsoftlearning.github.io/PL-300-Microsoft-Power-BI-Data-Analyst/Instructions/Labs/00-setup.html", label: "Microsoft’s Windows lab setup and account requirements" },
      { href: "https://www.datacamp.com/tracks/data-analyst-in-power-bi", label: "DataCamp’s Power BI track" },
      { href: "https://support.datacamp.com/en-us/articles/17598906-microsoft-s-pl-300-certification-through-datacamp", label: "DataCamp’s exam voucher rules" },
      { href: "https://support.datacamp.com/en-us/articles/17598779-understanding-datacamp-s-billing-options-and-installment-payments", label: "DataCamp’s billing options" }
    ],
    checklist: [
      "I know whether I need guided practice or an exam credential.",
      "I checked the current exam objectives and practiced what I struggled with.",
      "I checked the exam fee, total subscription cost and any voucher before assuming I will save."
    ]
  },
  {
    slug: "how-to-choose-between-two-courses",
    title: "How to choose between two courses",
    description:
      "A practical framework to compare two online courses with clear criteria and fewer regrets.",
    intro:
      "When two courses look similar, it helps to compare them with the same structure instead of relying on marketing copy. This guide shows a short process you can use in under 20 minutes before you enroll.",
    sections: [
      {
        heading: "1) Start with your outcome and constraints",
        points: [
          "Write one concrete outcome, such as building a portfolio project or preparing for a role transition.",
          "Set your weekly study capacity first (for example, 4 hours per week) so duration is realistic.",
          "Define your maximum budget, including certificate cost if proof of completion matters to you."
        ]
      },
      {
        heading: "2) Compare total cost, not just the headline price",
        points: [
          "A free course can still require payment for graded assignments or certificates.",
          "Subscriptions can become more expensive than one-time payments if completion takes longer than planned.",
          "Use the compare view to verify whether each option is free, subscription-based, or one-time paid."
        ]
      },
      {
        heading: "3) Check duration against your real schedule",
        points: [
          "If one option is 12 hours and another is 40 hours, they are different commitments even if topics overlap.",
          "Shorter courses can work better when you need momentum, while longer ones may be better for depth.",
          "If duration is unverified, treat that as uncertainty and validate directly on the provider page."
        ]
      },
      {
        heading: "4) Match level and certificate expectations",
        points: [
          "Beginner courses are best when you are changing domains; advanced courses are more useful when foundations are already strong.",
          "Certificate status should be verified before purchase if you need formal proof for hiring or internal promotion.",
          "Example: choose a beginner option with clear certificate details over an advanced option without them when proof is mandatory."
        ]
      }
    ],
    commonMistakes: [
      "Choosing based on platform reputation alone without checking level fit.",
      "Ignoring total time commitment and dropping the course halfway.",
      "Assuming certificates are included by default.",
      "Comparing courses without opening provider pages for the latest terms."
    ],
    internalLinks: [
      { href: "/compare?ids=google-data-analytics-google,data-analytics-microsoft-learn", label: "See Google and Microsoft Learn data analysis side by side" },
      { href: "/skills/data-analysis", label: "Browse Data Analysis courses" },
      { href: "/skills/project-management", label: "Browse Project Management courses" },
      { href: "/", label: "Return to skills discovery" }
    ],
    checklist: [
      "I can explain my learning outcome in one sentence.",
      "I verified total cost and certificate terms for both options.",
      "The course duration fits my weekly schedule.",
      "The level matches my current starting point."
    ]
  },
  {
    slug: "what-to-compare-before-paying-for-a-course",
    title: "What to compare before paying for a course",
    description:
      "A decision checklist to review before paying, so your budget and time are aligned with the course.",
    intro:
      "Paying for a course is easier than finishing one. Before checkout, compare the factors that most often lead to poor learning outcomes: unclear level match, underestimated time, and hidden certificate costs.",
    sections: [
      {
        heading: "1) Validate payment model and true total",
        points: [
          "Identify whether the course is one-time paid, subscription, or free with optional paid certificate.",
          "For subscriptions, estimate total spend based on your likely completion pace.",
          "If price is unverified, do not assume discount or final amount—confirm on the provider page."
        ]
      },
      {
        heading: "2) Evaluate time-to-completion risk",
        points: [
          "Duration matters only when paired with your weekly availability.",
          "Example: a 30-hour course can be realistic in 6 weeks at 5 hours/week, but risky at 1 hour/week.",
          "Courses with missing duration should be treated as higher planning risk."
        ]
      },
      {
        heading: "3) Confirm content fit before checkout",
        points: [
          "Read syllabus bullets and prerequisites to avoid paying for material that is too basic or too advanced.",
          "If your goal is job-ready output, prioritize practical assignments over broad theory-only outlines.",
          "Use course detail pages to check whether key facts are verified or still pending."
        ]
      },
      {
        heading: "4) Compare platform experience and support",
        points: [
          "Platform differences can affect pacing, accessibility, and learner support.",
          "Check language availability and subtitle options early if English is not your first language.",
          "If two courses are close on cost and level, platform experience is often the tie-breaker."
        ]
      }
    ],
    commonMistakes: [
      "Paying first, then realizing the prerequisites were not a fit.",
      "Comparing only discounts, not total subscription cost.",
      "Skipping language and subtitle checks.",
      "Treating missing data as a positive signal instead of uncertainty."
    ],
    internalLinks: [
      { href: `/blog/${powerBiGuideSlug}`, label: "Compare Power BI prep before paying" },
      { href: "/skills/ai", label: "Explore AI learning paths" },
      { href: "/blog/az-400-vs-az-401", label: "Check which Microsoft DevOps exam to prepare for" },
      { href: "/skills/cloud-computing", label: "Explore Cloud Computing courses" },
      { href: "/", label: "Start from the catalog" }
    ],
    checklist: [
      "I verified payment model, certificate terms, and total expected spend.",
      "I estimated completion time using my real weekly availability.",
      "I reviewed prerequisites and key syllabus points.",
      "I compared at least two options before paying."
    ]
  },
  {
    slug: "free-vs-paid-courses-what-really-changes",
    title: "Are Paid Online Courses Worth It? Free vs. Paid Compared",
    description:
      "Compare free and paid online courses by projects, assessments, certificates, and total cost—then decide when paying adds real value.",
    intro:
      "Pay only if the paid option adds something you need, such as graded work or a specific credential. A statement of completion shows you finished a course. A verified course certificate can show you passed its assessments. An exam-based certification requires a separate exam. Check what the issuer actually awards before choosing.",
    sections: [
      {
        heading: "1) What free options do well",
        points: [
          "Great for exploration when you are still deciding whether a skill is relevant to your goals.",
          "Lower financial risk lets you test interest before committing.",
          "Good starting point for broad topics like AI, data analysis, or cybersecurity fundamentals."
        ]
      },
      {
        heading: "2) What paid options can add",
        points: [
          "Paid tracks may include structured assessments, graded projects, or certificate options.",
          "A financial commitment can improve consistency for some learners, but it does not guarantee better outcomes.",
          "If certificate credibility matters, verify whether it is included or requires separate payment."
        ]
      },
      {
        heading: "3) Free certificate of completion vs. paid verified certificate",
        points: [
          "Completion record: The Open University’s OpenLearn offers a free Statement of Participation after you complete an enrolled course. It documents completion but does not count as formal credit toward a qualification.",
          "Verified course certificate: On edX courses with both tracks, free audit access does not award a certificate. Learners in the paid verified track qualify for one by earning a passing score before the course ends. Paying alone does not earn it.",
          "Exam-based certification: Microsoft Learn training can prepare you for the Power BI Data Analyst Associate certification, but finishing the training does not award the credential. You need to pass the PL-300 exam. Check the exam registration and fee separately from the training.",
          "If someone else needs the credential, ask which issuer and type they accept. Price alone tells you neither what was assessed nor whether the result meets their requirement."
        ]
      },
      {
        heading: "4) Decision criteria that matter most",
        points: [
          "Choose based on level fit, expected duration, and language support before looking at promotions.",
          "Compare total cost over expected completion time, especially for subscriptions.",
          "Use side-by-side comparison to spot meaningful differences instead of relying on course titles."
        ]
      },
      {
        heading: "5) Example decision paths",
        points: [
          "If you are exploring a new field, begin with a free course and then upgrade only if you need deeper projects or certification.",
          "If you want to show what you learned, choose the evidence that suits your goal: a project you can share, a record of completion, or an assessed credential someone has actually requested.",
          "If time is limited, prioritize the option with clear duration and realistic weekly pacing."
        ]
      }
    ],
    commonMistakes: [
      "Assuming paid always means better teaching quality.",
      "Treating free courses as low value without checking syllabus depth.",
      "Ignoring total subscription cost when completion takes longer.",
      "Choosing a certificate path without confirming verification status."
    ],
    internalLinks: [
      { href: "/skills/cybersecurity", label: "Browse Cybersecurity options" },
      { href: "/skills/ai", label: "Browse AI courses" },
      { href: "/skills/data-analysis", label: "Browse free and paid Data Analysis courses" },
      { href: `/blog/${powerBiGuideSlug}`, label: "See how free and paid Power BI exam prep compare" },
      { href: "/", label: "Review all skill categories" }
    ],
    checklist: [
      "I know whether my goal is exploration, portfolio output, or certification.",
      "I compared total cost and completion timeline, not just free vs paid labels.",
      "I checked who issues the credential, what I must complete or pass, and whether the recipient accepts it.",
      "I picked a course whose level and language match my current needs."
    ],
    sources: [
      { href: "https://www.open.edu/openlearn/get-started/frequently-asked-questions/understanding-statements-participation", label: "OpenLearn: Statements of Participation" },
      { href: "https://support.edx.org/hc/en-us/articles/360013426573-What-are-the-differences-between-audit-free-and-verified-paid-courses", label: "edX: free audit and paid verified tracks" },
      { href: "https://learn.microsoft.com/en-us/credentials/certifications/data-analyst-associate/", label: "Microsoft: Power BI Data Analyst Associate certification and exam" }
    ]
  }
];

export const getBlogPost = (slug: string) =>
  blogPosts.find((post) => post.slug === slug) ?? null;
