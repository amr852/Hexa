import Office from '../src/models/Office.js'; // <-- CORRECT PATH FROM seed/ TO src/models/

const offices = [
  {
    name: 'Military Office',
    type: 'military',
    currentServingNumber: 0,
    isOpen: true
  },
  {
    name: 'Financial Affairs Office',
    type: 'financial_affairs',
    currentServingNumber: 0,
    isOpen: true
  },
  {
    name: 'Student Affairs Office',
    type: 'student_affairs',
    currentServingNumber: 0,
    isOpen: true
  },
  {
    name: 'Transport Office',
    type: 'transport',
    currentServingNumber: 0,
    isOpen: true
  }
];

export const seedOffices = async () => {
  try {
    // Check if offices already exist
    const existingOfficesCount = await Office.countDocuments();
    
    if (existingOfficesCount === 0) {
      console.log('🌱 Seeding offices...');
      await Office.insertMany(offices);
      console.log('✅ 4 offices created successfully');
    } else {
      console.log('✅ Offices already exist, skipping seed');
      
      // Optional: Ensure all 4 offices exist (in case some are missing)
      for (const office of offices) {
        const exists = await Office.findOne({ type: office.type });
        if (!exists) {
          await Office.create(office);
          console.log(`✅ Created missing office: ${office.name}`);
        }
      }
    }
  } catch (error) {
    console.error('❌ Error seeding offices:', error);
  }
};