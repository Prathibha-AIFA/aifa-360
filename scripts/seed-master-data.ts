import { DataSource } from 'typeorm';
import { MasterDataCategory, MasterDataValue } from '../src/common/entities/master-data.entity';

export async function seedMasterData(dataSource: DataSource) {
  const categoryRepo = dataSource.getRepository(MasterDataCategory);
  const valueRepo = dataSource.getRepository(MasterDataValue);

  const categoriesWithValues: Array<{
    category: { code: string; name: string; description: string };
    values: Array<{ code: string; value: string }>;
  }> = [
    // ─── Employee Dropdowns ───
    {
      category: {
        code: 'DEPARTMENT',
        name: 'Departments',
        description: 'Employee departments',
      },
      values: [
        { code: 'ENGINEERING', value: 'Engineering' },
        { code: 'HUMAN_RESOURCES', value: 'Human Resources' },
        { code: 'FINANCE', value: 'Finance' },
        { code: 'MARKETING', value: 'Marketing' },
        { code: 'SALES', value: 'Sales' },
        { code: 'OPERATIONS', value: 'Operations' },
        { code: 'PRODUCT_MANAGEMENT', value: 'Product Management' },
        { code: 'CUSTOMER_SUPPORT', value: 'Customer Support' },
        { code: 'QUALITY_ASSURANCE', value: 'Quality Assurance' },
        { code: 'IT_SUPPORT', value: 'IT Support' },
        { code: 'ADMINISTRATION', value: 'Administration' },
        { code: 'LEGAL', value: 'Legal' },
        { code: 'RESEARCH_DEVELOPMENT', value: 'Research & Development' },
      ],
    },
    {
      category: {
        code: 'DESIGNATION',
        name: 'Designations',
        description: 'Employee designations / job titles',
      },
      values: [
        { code: 'INTERN', value: 'Intern' },
        { code: 'JUNIOR_SOFTWARE_ENGINEER', value: 'Junior Software Engineer' },
        { code: 'SOFTWARE_ENGINEER', value: 'Software Engineer' },
        { code: 'SOFTWARE_ENGINEER_II', value: 'Software Engineer II' },
        { code: 'SENIOR_SOFTWARE_ENGINEER', value: 'Senior Software Engineer' },
        { code: 'STAFF_ENGINEER', value: 'Staff Engineer' },
        { code: 'PRINCIPAL_ENGINEER', value: 'Principal Engineer' },
        { code: 'ENGINEERING_MANAGER', value: 'Engineering Manager' },
        { code: 'SENIOR_ENGINEERING_MANAGER', value: 'Senior Engineering Manager' },
        { code: 'DIRECTOR_OF_ENGINEERING', value: 'Director of Engineering' },
        { code: 'VP_OF_ENGINEERING', value: 'VP of Engineering' },
        { code: 'ANALYST', value: 'Analyst' },
        { code: 'SENIOR_ANALYST', value: 'Senior Analyst' },
        { code: 'CONSULTANT', value: 'Consultant' },
        { code: 'SENIOR_CONSULTANT', value: 'Senior Consultant' },
        { code: 'MANAGER', value: 'Manager' },
        { code: 'SENIOR_MANAGER', value: 'Senior Manager' },
        { code: 'ASSOCIATE_DIRECTOR', value: 'Associate Director' },
        { code: 'DIRECTOR', value: 'Director' },
        { code: 'VICE_PRESIDENT', value: 'Vice President' },
        { code: 'SENIOR_VICE_PRESIDENT', value: 'Senior Vice President' },
      ],
    },
    {
      category: {
        code: 'EMPLOYEE_LOCATION',
        name: 'Employee Locations',
        description: 'Office locations for employees',
      },
      values: [
        { code: 'BANGALORE', value: 'Bangalore' },
        { code: 'HYDERABAD', value: 'Hyderabad' },
        { code: 'MUMBAI', value: 'Mumbai' },
        { code: 'PUNE', value: 'Pune' },
        { code: 'CHENNAI', value: 'Chennai' },
        { code: 'DELHI_NCR', value: 'Delhi NCR' },
        { code: 'KOLKATA', value: 'Kolkata' },
        { code: 'REMOTE', value: 'Remote' },
        { code: 'HYBRID', value: 'Hybrid' },
      ],
    },
    {
      category: {
        code: 'REGION',
        name: 'Regions',
        description: 'Geographic regions for employees and projects',
      },
      values: [
        { code: 'ASIA_PACIFIC', value: 'Asia Pacific' },
        { code: 'NORTH_AMERICA', value: 'North America' },
        { code: 'EUROPE', value: 'Europe' },
        { code: 'MIDDLE_EAST', value: 'Middle East' },
        { code: 'AFRICA', value: 'Africa' },
        { code: 'LATIN_AMERICA', value: 'Latin America' },
        { code: 'SOUTH_ASIA', value: 'South Asia' },
        { code: 'SOUTHEAST_ASIA', value: 'Southeast Asia' },
        { code: 'GLOBAL', value: 'Global' },
      ],
    },
    {
      category: {
        code: 'PRIMARY_TECHNOLOGY',
        name: 'Primary Technologies',
        description: 'Primary technology skills for employees',
      },
      values: [
        { code: 'FRONTEND_DEVELOPMENT', value: 'Frontend Development' },
        { code: 'BACKEND_DEVELOPMENT', value: 'Backend Development' },
        { code: 'FULL_STACK_DEVELOPMENT', value: 'Full Stack Development' },
        { code: 'MOBILE_DEVELOPMENT', value: 'Mobile Development' },
        { code: 'DEVOPS', value: 'DevOps' },
        { code: 'CLOUD_ENGINEERING', value: 'Cloud Engineering' },
        { code: 'DATA_SCIENCE', value: 'Data Science' },
        { code: 'MACHINE_LEARNING', value: 'Machine Learning' },
        { code: 'QUALITY_ASSURANCE', value: 'Quality Assurance' },
        { code: 'UI_UX_DESIGN', value: 'UI/UX Design' },
        { code: 'PRODUCT_MANAGEMENT', value: 'Product Management' },
        { code: 'BUSINESS_ANALYSIS', value: 'Business Analysis' },
        { code: 'CYBERSECURITY', value: 'Cybersecurity' },
        { code: 'DATABASE_ADMINISTRATION', value: 'Database Administration' },
        { code: 'NETWORK_ENGINEERING', value: 'Network Engineering' },
      ],
    },
    {
      category: {
        code: 'EDUCATION_LEVEL',
        name: 'Education Levels',
        description: 'Education qualifications',
      },
      values: [
        { code: 'BTECH', value: 'B.Tech' },
        { code: 'MTECH', value: 'M.Tech' },
        { code: 'BCA', value: 'BCA' },
        { code: 'MCA', value: 'MCA' },
        { code: 'BSC_CS', value: 'B.Sc Computer Science' },
        { code: 'MSC_CS', value: 'M.Sc Computer Science' },
        { code: 'BE', value: 'B.E' },
        { code: 'ME', value: 'M.E' },
        { code: 'MBA', value: 'MBA' },
        { code: 'BBA', value: 'BBA' },
        { code: 'BCOM', value: 'B.Com' },
        { code: 'MCOM', value: 'M.Com' },
        { code: 'BA', value: 'BA' },
        { code: 'MA', value: 'MA' },
        { code: 'PHD', value: 'PhD' },
        { code: 'DIPLOMA', value: 'Diploma' },
      ],
    },
    {
      category: {
        code: 'PARTNER_COMPANY',
        name: 'Partner Companies',
        description: 'Third-party partner companies',
      },
      values: [
        { code: 'NONE', value: 'None' },
        { code: 'ACCENTURE', value: 'Accenture' },
        { code: 'TCS', value: 'TCS' },
        { code: 'INFOSYS', value: 'Infosys' },
        { code: 'WIPRO', value: 'Wipro' },
        { code: 'COGNIZANT', value: 'Cognizant' },
        { code: 'HCL', value: 'HCL' },
        { code: 'TECH_MAHINDRA', value: 'Tech Mahindra' },
        { code: 'CAPGEMINI', value: 'Capgemini' },
        { code: 'OTHER', value: 'Other' },
      ],
    },
    {
      category: {
        code: 'BLOOD_GROUP',
        name: 'Blood Groups',
        description: 'Blood group types',
      },
      values: [
        { code: 'A_POS', value: 'A+' },
        { code: 'A_NEG', value: 'A-' },
        { code: 'B_POS', value: 'B+' },
        { code: 'B_NEG', value: 'B-' },
        { code: 'O_POS', value: 'O+' },
        { code: 'O_NEG', value: 'O-' },
        { code: 'AB_POS', value: 'AB+' },
        { code: 'AB_NEG', value: 'AB-' },
      ],
    },
    {
      category: {
        code: 'GENDER',
        name: 'Gender',
        description: 'Gender options',
      },
      values: [
        { code: 'MALE', value: 'Male' },
        { code: 'FEMALE', value: 'Female' },
        { code: 'OTHER', value: 'Other' },
        { code: 'PREFER_NOT_TO_SAY', value: 'Prefer not to say' },
      ],
    },

    // ─── Project Dropdowns ───
    {
      category: {
        code: 'PROJECT_TECHNOLOGY',
        name: 'Project Technologies',
        description: 'Technologies used in projects',
      },
      values: [
        { code: 'REACT', value: 'React' },
        { code: 'ANGULAR', value: 'Angular' },
        { code: 'VUE_JS', value: 'Vue.js' },
        { code: 'NODE_JS', value: 'Node.js' },
        { code: 'PYTHON', value: 'Python' },
        { code: 'JAVA', value: 'Java' },
        { code: 'SPRING_BOOT', value: 'Spring Boot' },
        { code: 'DJANGO', value: 'Django' },
        { code: 'FLASK', value: 'Flask' },
        { code: 'DOTNET', value: '.NET' },
        { code: 'CSHARP', value: 'C#' },
        { code: 'RUBY_ON_RAILS', value: 'Ruby on Rails' },
        { code: 'POSTGRESQL', value: 'PostgreSQL' },
        { code: 'MONGODB', value: 'MongoDB' },
        { code: 'MYSQL', value: 'MySQL' },
        { code: 'REDIS', value: 'Redis' },
        { code: 'AWS', value: 'AWS' },
        { code: 'AZURE', value: 'Azure' },
        { code: 'DOCKER', value: 'Docker' },
        { code: 'KUBERNETES', value: 'Kubernetes' },
        { code: 'JENKINS', value: 'Jenkins' },
        { code: 'GITLAB_CI', value: 'GitLab CI' },
        { code: 'TERRAFORM', value: 'Terraform' },
        { code: 'MACHINE_LEARNING', value: 'Machine Learning' },
        { code: 'TENSORFLOW', value: 'TensorFlow' },
        { code: 'PYTORCH', value: 'PyTorch' },
        { code: 'KAFKA', value: 'Kafka' },
        { code: 'RABBITMQ', value: 'RabbitMQ' },
        { code: 'GRAPHQL', value: 'GraphQL' },
        { code: 'REST_API', value: 'REST API' },
      ],
    },
    {
      category: {
        code: 'PROJECT_CATEGORY',
        name: 'Project Categories',
        description: 'Categories for classifying projects',
      },
      values: [
        { code: 'WEB_DEVELOPMENT', value: 'Web Development' },
        { code: 'MOBILE_DEVELOPMENT', value: 'Mobile Development' },
        { code: 'DATA_ANALYTICS', value: 'Data Analytics' },
        { code: 'AI_ML', value: 'AI/ML' },
        { code: 'CLOUD_SERVICES', value: 'Cloud Services' },
        { code: 'DEVOPS', value: 'DevOps' },
        { code: 'IOT', value: 'IoT' },
        { code: 'BLOCKCHAIN', value: 'Blockchain' },
        { code: 'CYBERSECURITY', value: 'Cybersecurity' },
        { code: 'ENTERPRISE_SOFTWARE', value: 'Enterprise Software' },
        { code: 'HEALTHCARE_IT', value: 'Healthcare IT' },
        { code: 'ELEARNING', value: 'eLearning' },
        { code: 'ANALYTICS', value: 'Analytics' },
        { code: 'ENTERPRISE_SOLUTIONS', value: 'Enterprise Solutions' },
      ],
    },
    {
      category: {
        code: 'PROJECT_STATUS',
        name: 'Project Statuses',
        description: 'Status values for projects',
      },
      values: [
        { code: 'YET_TO_START', value: 'Yet-to-Start' },
        { code: 'IN_PROGRESS', value: 'In-Progress' },
        { code: 'COMPLETED', value: 'Completed' },
        { code: 'ON_HOLD', value: 'On-Hold' },
      ],
    },
    {
      category: {
        code: 'CURRENCY',
        name: 'Currencies',
        description: 'Supported currencies for project budgets',
      },
      values: [
        { code: 'USD', value: 'USD' },
        { code: 'EUR', value: 'EUR' },
        { code: 'GBP', value: 'GBP' },
        { code: 'INR', value: 'INR' },
        { code: 'SGD', value: 'SGD' },
        { code: 'AUD', value: 'AUD' },
        { code: 'CAD', value: 'CAD' },
        { code: 'JPY', value: 'JPY' },
        { code: 'MXN', value: 'MXN' },
        { code: 'KRW', value: 'KRW' },
        { code: 'HKD', value: 'HKD' },
      ],
    },

    // ─── My Space / Self-Service Dropdowns ───
    {
      category: {
        code: 'SKILL_CATEGORY',
        name: 'Skill Categories',
        description: 'Categories for classifying employee skills',
      },
      values: [
        { code: 'PROGRAMMING_LANGUAGE', value: 'Programming Language' },
        { code: 'FRAMEWORK', value: 'Framework' },
        { code: 'DATABASE', value: 'Database' },
        { code: 'CLOUD_PLATFORM', value: 'Cloud Platform' },
        { code: 'DEVOPS_TOOL', value: 'DevOps Tool' },
        { code: 'TESTING', value: 'Testing' },
        { code: 'DESIGN', value: 'Design' },
        { code: 'PROJECT_MANAGEMENT', value: 'Project Management' },
        { code: 'SOFT_SKILL', value: 'Soft Skill' },
        { code: 'OTHER', value: 'Other' },
      ],
    },
    {
      category: {
        code: 'SKILL_PROFICIENCY',
        name: 'Skill Proficiency Levels',
        description: 'Proficiency levels for employee skills',
      },
      values: [
        { code: 'BEGINNER', value: 'Beginner' },
        { code: 'INTERMEDIATE', value: 'Intermediate' },
        { code: 'ADVANCED', value: 'Advanced' },
        { code: 'EXPERT', value: 'Expert' },
      ],
    },
    {
      category: {
        code: 'DOCUMENT_TYPE',
        name: 'Document Types',
        description: 'Types of employee documents',
      },
      values: [
        { code: 'RESUME', value: 'Resume' },
        { code: 'ID_PROOF', value: 'ID Proof' },
        { code: 'CERTIFICATION', value: 'Certification' },
        { code: 'EDUCATION_CERTIFICATE', value: 'Education Certificate' },
        { code: 'OFFER_LETTER', value: 'Offer Letter' },
        { code: 'OTHER', value: 'Other' },
      ],
    },

    // ─── Resource / Workflow Dropdowns ───
    {
      category: {
        code: 'EMPLOYMENT_TYPE',
        name: 'Employment Types',
        description: 'Types of employment for resource intake',
      },
      values: [
        { code: 'FULL_TIME', value: 'Full Time' },
        { code: 'CONTRACT', value: 'Contract' },
        { code: 'PART_TIME', value: 'Part Time' },
        { code: 'INTERN', value: 'Intern' },
      ],
    },
    {
      category: {
        code: 'PRIORITY',
        name: 'Priority Levels',
        description: 'Priority levels for resource intake and workflows',
      },
      values: [
        { code: 'LOW', value: 'Low' },
        { code: 'MEDIUM', value: 'Medium' },
        { code: 'HIGH', value: 'High' },
        { code: 'CRITICAL', value: 'Critical' },
      ],
    },
  ];

  // Seed each category and its values
  for (const { category, values } of categoriesWithValues) {
    // Create category if not exists
    let cat = await categoryRepo.findOne({ where: { code: category.code } });
    if (!cat) {
      cat = categoryRepo.create(category);
      await categoryRepo.save(cat);
    }

    // Create values with display order
    for (let i = 0; i < values.length; i++) {
      const val = values[i];
      const exists = await valueRepo.findOne({
        where: { categoryCode: category.code, code: val.code },
      });
      if (!exists) {
        const entity = valueRepo.create({
          categoryCode: category.code,
          code: val.code,
          value: val.value,
          displayOrder: (i + 1) * 10,
        });
        await valueRepo.save(entity);
      }
    }
  }

  console.log('Master data seeded successfully!');
}
