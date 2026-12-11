const path = require('path');
const bcrypt = require('bcryptjs');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const User = require('../src/models/User');
const { connectDB, disconnectDB } = require('../src/utils/db');

const SEED_EMAIL_PATTERN = /@seed\.example$/i;
const DEFAULT_SEED_PASSWORD = 'Password123!';

const SEED_USERS_DATA = [
  {
    name: 'Maya Chen',
    email: 'maya.chen@seed.example',
    bio: 'Frontend engineer who loves clean UI and wants to explore backend data and music.',
    skillsOffered: [
      { skill: 'react', level: 'advanced' },
      { skill: 'typescript', level: 'advanced' },
      { skill: 'ui/ux design', level: 'intermediate' },
    ],
    skillsWanted: ['python', 'sql', 'guitar'],
    ratingAvg: 4.9,
    ratingCount: 12,
  },
  {
    name: 'Liam Patel',
    email: 'liam.patel@seed.example',
    bio: 'Data analyst teaching Python and SQL while learning modern frontend frameworks.',
    skillsOffered: [
      { skill: 'python', level: 'advanced' },
      { skill: 'sql', level: 'intermediate' },
      { skill: 'data analysis', level: 'advanced' },
    ],
    skillsWanted: ['react', 'typescript'],
    ratingAvg: 4.8,
    ratingCount: 9,
  },
  {
    name: 'Sofia Ramirez',
    email: 'sofia.ramirez@seed.example',
    bio: 'Acoustic guitarist and native Spanish speaker eager to build my own portfolio site.',
    skillsOffered: [
      { skill: 'guitar', level: 'advanced' },
      { skill: 'spanish', level: 'advanced' },
      { skill: 'singing', level: 'intermediate' },
    ],
    skillsWanted: ['react', 'figma'],
    ratingAvg: 4.7,
    ratingCount: 8,
  },
  {
    name: 'Noah Kim',
    email: 'noah.kim@seed.example',
    bio: 'Product designer specializing in Figma design systems and responsive CSS.',
    skillsOffered: [
      { skill: 'figma', level: 'advanced' },
      { skill: 'ui/ux design', level: 'advanced' },
      { skill: 'css', level: 'intermediate' },
    ],
    skillsWanted: ['spanish', 'video editing'],
    ratingAvg: 4.6,
    ratingCount: 7,
  },
  {
    name: 'Ava Brooks',
    email: 'ava.brooks@seed.example',
    bio: 'Documentary video editor and photographer looking to sharpen design and growth skills.',
    skillsOffered: [
      { skill: 'video editing', level: 'advanced' },
      { skill: 'photography', level: 'intermediate' },
    ],
    skillsWanted: ['figma', 'digital marketing'],
    ratingAvg: 4.5,
    ratingCount: 6,
  },
  {
    name: 'Ethan Miller',
    email: 'ethan.miller@seed.example',
    bio: 'Backend & cloud engineer happy to teach Node.js, containers, and AWS.',
    skillsOffered: [
      { skill: 'node.js', level: 'advanced' },
      { skill: 'docker', level: 'intermediate' },
      { skill: 'aws', level: 'intermediate' },
    ],
    skillsWanted: ['go', 'rust'],
    ratingAvg: 4.8,
    ratingCount: 10,
  },
  {
    name: 'Chloe Nguyen',
    email: 'chloe.nguyen@seed.example',
    bio: 'Systems developer writing Go and Rust services, curious about Node.js and Docker.',
    skillsOffered: [
      { skill: 'go', level: 'advanced' },
      { skill: 'rust', level: 'intermediate' },
      { skill: 'git', level: 'advanced' },
    ],
    skillsWanted: ['node.js', 'docker'],
    ratingAvg: 4.9,
    ratingCount: 11,
  },
  {
    name: 'Lucas Silva',
    email: 'lucas.silva@seed.example',
    bio: 'Jazz pianist and home studio producer planning a trip to Tokyo.',
    skillsOffered: [
      { skill: 'piano', level: 'advanced' },
      { skill: 'music production', level: 'intermediate' },
    ],
    skillsWanted: ['japanese', 'cooking'],
    ratingAvg: 4.4,
    ratingCount: 5,
  },
  {
    name: 'Hana Sato',
    email: 'hana.sato@seed.example',
    bio: 'Home cook and illustrator from Osaka, looking to learn piano and polish English essays.',
    skillsOffered: [
      { skill: 'japanese', level: 'advanced' },
      { skill: 'cooking', level: 'advanced' },
      { skill: 'drawing', level: 'intermediate' },
    ],
    skillsWanted: ['piano', 'english writing'],
    ratingAvg: 4.9,
    ratingCount: 14,
  },
  {
    name: 'Oliver Grant',
    email: 'oliver.grant@seed.example',
    bio: 'Communications coach helping teams write clearly and present with confidence.',
    skillsOffered: [
      { skill: 'english writing', level: 'advanced' },
      { skill: 'public speaking', level: 'advanced' },
    ],
    skillsWanted: ['excel', 'data analysis'],
    ratingAvg: 4.7,
    ratingCount: 6,
  },
  {
    name: 'Priya Nair',
    email: 'priya.nair@seed.example',
    bio: 'ML engineer interested in deploying models cleanly on cloud infrastructure.',
    skillsOffered: [
      { skill: 'machine learning', level: 'advanced' },
      { skill: 'python', level: 'intermediate' },
    ],
    skillsWanted: ['aws', 'docker'],
    ratingAvg: 4.6,
    ratingCount: 4,
  },
  {
    name: "Jack O'Connor",
    email: 'jack.oconnor@seed.example',
    bio: 'Enterprise Java and database developer diving into ML and modern JS.',
    skillsOffered: [
      { skill: 'java', level: 'advanced' },
      { skill: 'sql', level: 'advanced' },
    ],
    skillsWanted: ['machine learning', 'javascript'],
    ratingAvg: 4.3,
    ratingCount: 4,
  },
  {
    name: 'Zara Ali',
    email: 'zara.ali@seed.example',
    bio: 'Growth marketer specializing in SEO and content strategy.',
    skillsOffered: [
      { skill: 'digital marketing', level: 'advanced' },
      { skill: 'seo', level: 'advanced' },
    ],
    skillsWanted: ['python', 'html'],
    ratingAvg: 4.5,
    ratingCount: 5,
  },
  {
    name: 'Mateo Lopez',
    email: 'mateo.lopez@seed.example',
    bio: 'Web developer building fast static and interactive sites, learning how to rank them.',
    skillsOffered: [
      { skill: 'javascript', level: 'advanced' },
      { skill: 'html', level: 'advanced' },
      { skill: 'css', level: 'advanced' },
    ],
    skillsWanted: ['seo', 'digital marketing'],
    ratingAvg: 4.8,
    ratingCount: 9,
  },
  {
    name: 'Elena Popov',
    email: 'elena.popov@seed.example',
    bio: 'Competitive chess player and C++ engineer looking for balance off-screen.',
    skillsOffered: [
      { skill: 'chess', level: 'advanced' },
      { skill: 'c++', level: 'advanced' },
    ],
    skillsWanted: ['french', 'yoga'],
    ratingAvg: 4.7,
    ratingCount: 7,
  },
  {
    name: 'Julien Moreau',
    email: 'julien.moreau@seed.example',
    bio: 'French pastry enthusiast who loves strategy games and web scripting.',
    skillsOffered: [
      { skill: 'french', level: 'advanced' },
      { skill: 'cooking', level: 'intermediate' },
    ],
    skillsWanted: ['chess', 'javascript'],
    ratingAvg: 4.6,
    ratingCount: 6,
  },
  {
    name: 'Aria Thompson',
    email: 'aria.thompson@seed.example',
    bio: 'Certified yoga instructor and portrait photographer.',
    skillsOffered: [
      { skill: 'yoga', level: 'advanced' },
      { skill: 'photography', level: 'advanced' },
    ],
    skillsWanted: ['spanish', 'guitar'],
    ratingAvg: 4.9,
    ratingCount: 15,
  },
  {
    name: 'Daniel Park',
    email: 'daniel.park@seed.example',
    bio: 'Operations analyst comfortable in complex spreadsheets, working on presentation skills.',
    skillsOffered: [
      { skill: 'excel', level: 'advanced' },
      { skill: 'data analysis', level: 'intermediate' },
    ],
    skillsWanted: ['public speaking', 'typescript'],
    ratingAvg: 4.2,
    ratingCount: 3,
  },
  {
    name: 'Nina Kowalski',
    email: 'nina.kowalski@seed.example',
    bio: 'Brand designer and bilingual German tutor exploring traditional drawing and photo.',
    skillsOffered: [
      { skill: 'german', level: 'advanced' },
      { skill: 'graphic design', level: 'advanced' },
      { skill: 'digital illustration', level: 'intermediate' },
    ],
    skillsWanted: ['drawing', 'photography'],
    ratingAvg: 4.8,
    ratingCount: 8,
  },
  {
    name: 'Samir Hassan',
    email: 'samir.hassan@seed.example',
    bio: 'Full-stack JS developer looking to pick up Rust and conversational German.',
    skillsOffered: [
      { skill: 'react', level: 'intermediate' },
      { skill: 'node.js', level: 'intermediate' },
      { skill: 'git', level: 'intermediate' },
    ],
    skillsWanted: ['rust', 'german'],
    ratingAvg: 0,
    ratingCount: 0,
  },
];

function ensureDevelopmentEnv() {
  if (process.env.NODE_ENV !== 'development') {
    console.error(
      `Refusing to run seed script: NODE_ENV must be "development" (current: "${process.env.NODE_ENV || 'undefined'}").`
    );
    process.exit(1);
  }
}

async function clearSeedUsers() {
  const result = await User.deleteMany({ email: { $regex: SEED_EMAIL_PATTERN } });
  console.log(`Deleted ${result.deletedCount} @seed.example user(s).`);
  return result.deletedCount;
}

async function seedUsers() {
  await clearSeedUsers();

  const passwordHash = await bcrypt.hash(DEFAULT_SEED_PASSWORD, 10);
  const docs = SEED_USERS_DATA.map((user) => ({
    ...user,
    avatarUrl: '',
    emailVerified: true,
    role: 'user',
    passwordHash,
  }));

  const inserted = await User.insertMany(docs);
  console.log(`Seeded ${inserted.length} verified demo users (@seed.example).`);
  console.log(`Demo password for all seeded accounts: ${DEFAULT_SEED_PASSWORD}`);
}

async function main() {
  ensureDevelopmentEnv();

  const isClearMode = process.argv.includes('--clear');

  try {
    await connectDB();
    if (isClearMode) {
      await clearSeedUsers();
    } else {
      await seedUsers();
    }
  } catch (err) {
    console.error('Seed script failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  SEED_USERS_DATA,
  SEED_EMAIL_PATTERN,
  ensureDevelopmentEnv,
  clearSeedUsers,
  seedUsers,
};
