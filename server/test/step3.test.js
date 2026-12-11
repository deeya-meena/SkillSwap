const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

require('dotenv').config();
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_key_step_3';
process.env.MONGODB_TEST_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/skillswap_test';

const app = require('../src/index');
const User = require('../src/models/User');
const { connectDB, disconnectDB } = require('../src/utils/db');
const { generateToken } = require('../src/controllers/authController');
const {
  MAX_SKILLS_OFFERED,
  MAX_SKILLS_WANTED,
  updateMeSchema,
  formatPublicUser,
} = require('../src/controllers/userController');

describe('Step 3 User Profile & Skill Search Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
    await connectDB();
    await User.syncIndexes();

    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  after(async () => {
    await User.deleteMany({});
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('User model defines an index on skillsOffered.skill', async () => {
    const schemaIndexes = User.schema.indexes();
    const hasSkillIndex = schemaIndexes.some(
      ([fields]) => fields['skillsOffered.skill'] === 1
    );
    assert.ok(hasSkillIndex, 'User schema must define an index on skillsOffered.skill');

    const dbIndexes = await User.collection.indexes();
    const hasDbIndex = dbIndexes.some(
      (idx) => idx.key && idx.key['skillsOffered.skill'] === 1
    );
    assert.ok(hasDbIndex, 'MongoDB users collection must have index on skillsOffered.skill');
  });

  it('updateMeSchema normalizes, deduplicates, enforces limits, and ignores unknown fields', () => {
    const parsed = updateMeSchema.safeParse({
      name: '  Alice Smith  ',
      bio: '  Fullstack developer  ',
      avatarUrl: '  https://example.com/avatar.png  ',
      skillsOffered: [
        { skill: '  JavaScript ', level: 'advanced', extraProp: 'ignore' },
        { skill: 'javascript', level: 'beginner' },
        { skill: '  TypeScript  ', level: 'intermediate' },
      ],
      skillsWanted: ['  Python  ', 'python', ' GoLang '],
      role: 'admin',
      email: 'attacker@example.com',
      emailVerified: true,
      passwordHash: 'hacked',
      ratingAvg: 5,
    });

    assert.strictEqual(parsed.success, true);
    assert.deepStrictEqual(parsed.data, {
      name: 'Alice Smith',
      bio: 'Fullstack developer',
      avatarUrl: 'https://example.com/avatar.png',
      skillsOffered: [
        { skill: 'javascript', level: 'advanced' },
        { skill: 'typescript', level: 'intermediate' },
      ],
      skillsWanted: ['python', 'golang'],
    });
    assert.strictEqual('role' in parsed.data, false);
    assert.strictEqual('email' in parsed.data, false);
    assert.strictEqual('emailVerified' in parsed.data, false);
    assert.strictEqual('passwordHash' in parsed.data, false);
    assert.strictEqual('ratingAvg' in parsed.data, false);

    // Rejects exceeding MAX_SKILLS_OFFERED
    const tooManyOffered = Array.from({ length: MAX_SKILLS_OFFERED + 1 }, (_, i) => ({
      skill: `skill-${i}`,
      level: 'beginner',
    }));
    const offeredLimitResult = updateMeSchema.safeParse({ skillsOffered: tooManyOffered });
    assert.strictEqual(offeredLimitResult.success, false);

    // Rejects exceeding MAX_SKILLS_WANTED
    const tooManyWanted = Array.from(
      { length: MAX_SKILLS_WANTED + 1 },
      (_, i) => `want-${i}`
    );
    const wantedLimitResult = updateMeSchema.safeParse({ skillsWanted: tooManyWanted });
    assert.strictEqual(wantedLimitResult.success, false);

    // Rejects unsafe or invalid avatarUrl
    assert.strictEqual(
      updateMeSchema.safeParse({ avatarUrl: 'javascript:alert(1)' }).success,
      false
    );
    assert.strictEqual(
      updateMeSchema.safeParse({ avatarUrl: 'not-a-url' }).success,
      false
    );
    assert.strictEqual(updateMeSchema.safeParse({ avatarUrl: '' }).success, true);

    // Enforces name max 100 chars and bio max 500 chars
    assert.strictEqual(updateMeSchema.safeParse({ name: 'a'.repeat(100) }).success, true);
    assert.strictEqual(updateMeSchema.safeParse({ name: 'a'.repeat(101) }).success, false);
    assert.strictEqual(updateMeSchema.safeParse({ bio: 'b'.repeat(500) }).success, true);
    assert.strictEqual(updateMeSchema.safeParse({ bio: 'b'.repeat(501) }).success, false);
  });

  it('formatPublicUser omits email, role, emailVerified, and passwordHash', () => {
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Bob',
      email: 'bob@example.com',
      role: 'admin',
      emailVerified: true,
      passwordHash: 'secret_hash',
      bio: 'Hello',
      avatarUrl: '',
      skillsOffered: [{ skill: 'rust', level: 'intermediate' }],
      skillsWanted: ['go'],
      ratingAvg: 4.5,
      ratingCount: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const pub = formatPublicUser(doc);
    assert.strictEqual('email' in pub, false);
    assert.strictEqual('role' in pub, false);
    assert.strictEqual('emailVerified' in pub, false);
    assert.strictEqual('passwordHash' in pub, false);
    assert.strictEqual(pub.name, 'Bob');
    assert.deepStrictEqual(pub.skillsWanted, ['go']);
  });

  it('PUT /api/users/me requires auth, updates allowed fields, normalizes skills, and ignores unlisted fields', async () => {
    const user = await User.create({
      name: 'Original Name',
      email: 'alice@example.com',
      passwordHash: 'hashed_pw',
      role: 'user',
      emailVerified: false,
    });
    const token = generateToken(user);

    // Unauthenticated request -> 401
    const unauthRes = await fetch(`${baseUrl}/api/users/me`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Hacker' }),
    });
    assert.strictEqual(unauthRes.status, 401);

    // Valid update with extra unlisted fields
    const updateRes = await fetch(`${baseUrl}/api/users/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: '  Alice Updated  ',
        bio: '  Teaching React & Node  ',
        avatarUrl: 'https://example.com/alice.jpg',
        skillsOffered: [
          { skill: '  React ', level: 'advanced' },
          { skill: 'react', level: 'beginner' },
          { skill: ' Node.js ', level: 'intermediate' },
        ],
        skillsWanted: ['  GraphQL ', 'graphql', ' Docker '],
        role: 'admin',
        email: 'changed@example.com',
        emailVerified: true,
        passwordHash: 'tampered',
        ratingAvg: 5,
      }),
    });

    assert.strictEqual(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.strictEqual(updateBody.user.name, 'Alice Updated');
    assert.strictEqual(updateBody.user.bio, 'Teaching React & Node');
    assert.strictEqual(updateBody.user.avatarUrl, 'https://example.com/alice.jpg');
    assert.deepStrictEqual(updateBody.user.skillsOffered, [
      { skill: 'react', level: 'advanced' },
      { skill: 'node.js', level: 'intermediate' },
    ]);
    assert.deepStrictEqual(updateBody.user.skillsWanted, ['graphql', 'docker']);
    assert.strictEqual(updateBody.user.passwordHash, undefined);

    // Confirm sensitive fields were NOT altered in DB
    const dbUser = await User.findById(user._id);
    assert.strictEqual(dbUser.email, 'alice@example.com');
    assert.strictEqual(dbUser.role, 'user');
    assert.strictEqual(dbUser.emailVerified, false);
    assert.strictEqual(dbUser.passwordHash, 'hashed_pw');
    assert.strictEqual(dbUser.ratingAvg, 0);

    // Body with only unknown fields returns 200 without modifying anything
    const ignoredOnlyRes = await fetch(`${baseUrl}/api/users/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ role: 'admin', emailVerified: true }),
    });
    assert.strictEqual(ignoredOnlyRes.status, 200);

    // Invalid skill level -> 400
    const badRes = await fetch(`${baseUrl}/api/users/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        skillsOffered: [{ skill: 'react', level: 'master' }],
      }),
    });
    assert.strictEqual(badRes.status, 400);
  });

  it('GET /api/users/:id returns public profile without sensitive fields and handles invalid/missing IDs', async () => {
    const user = await User.create({
      name: 'Public User',
      email: 'private@example.com',
      passwordHash: 'secret_hash',
      role: 'admin',
      emailVerified: true,
      bio: 'Music & coding',
      avatarUrl: 'https://example.com/pub.png',
      skillsOffered: [{ skill: 'guitar', level: 'advanced' }],
      skillsWanted: ['piano'],
    });

    const res = await fetch(`${baseUrl}/api/users/${user._id}`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();

    assert.strictEqual(body.user._id, String(user._id));
    assert.strictEqual(body.user.name, 'Public User');
    assert.strictEqual(body.user.bio, 'Music & coding');
    assert.deepStrictEqual(body.user.skillsOffered, [{ skill: 'guitar', level: 'advanced' }]);
    assert.deepStrictEqual(body.user.skillsWanted, ['piano']);

    // Sensitive fields MUST NOT be returned
    assert.strictEqual('email' in body.user, false);
    assert.strictEqual('role' in body.user, false);
    assert.strictEqual('emailVerified' in body.user, false);
    assert.strictEqual('passwordHash' in body.user, false);

    // Invalid ID format -> 400
    const invalidRes = await fetch(`${baseUrl}/api/users/not-an-object-id`);
    assert.strictEqual(invalidRes.status, 400);

    // Non-existent ID -> 404
    const missingId = new mongoose.Types.ObjectId();
    const missingRes = await fetch(`${baseUrl}/api/users/${missingId}`);
    assert.strictEqual(missingRes.status, 404);
  });

  it('GET / and GET /api/health return expected status responses', async () => {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.strictEqual(rootRes.status, 200);
    assert.deepStrictEqual(await rootRes.json(), { message: 'SkillSwap API running' });

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(healthRes.status, 200);
    assert.deepStrictEqual(await healthRes.json(), { status: 'ok' });
  });

  it('GET /api/users?skill= returns only emailVerified users matching normalized skillsOffered.skill and omits sensitive fields', async () => {
    await User.create([
      {
        name: 'Dev One',
        email: 'dev1@example.com',
        passwordHash: 'hash1',
        role: 'user',
        emailVerified: true,
        skillsOffered: [
          { skill: 'javascript', level: 'advanced' },
          { skill: 'python', level: 'intermediate' },
        ],
        skillsWanted: ['rust'],
      },
      {
        name: 'Dev Two',
        email: 'dev2@example.com',
        passwordHash: 'hash2',
        role: 'admin',
        emailVerified: false,
        skillsOffered: [{ skill: 'python', level: 'beginner' }],
        skillsWanted: ['javascript'],
      },
      {
        name: 'Dev Three',
        email: 'dev3@example.com',
        passwordHash: 'hash3',
        role: 'user',
        emailVerified: true,
        skillsOffered: [{ skill: 'python', level: 'advanced' }],
        skillsWanted: ['typescript'],
      },
    ]);

    // Search with mixed case and whitespace
    const jsRes = await fetch(`${baseUrl}/api/users?skill=${encodeURIComponent('  JavaScript  ')}`);
    assert.strictEqual(jsRes.status, 200);
    const jsBody = await jsRes.json();

    assert.strictEqual(jsBody.users.length, 1);
    assert.strictEqual(jsBody.users[0].name, 'Dev One');
    assert.strictEqual(jsBody.pagination.total, 1);
    assert.strictEqual('email' in jsBody.users[0], false);
    assert.strictEqual('role' in jsBody.users[0], false);
    assert.strictEqual('emailVerified' in jsBody.users[0], false);
    assert.strictEqual('passwordHash' in jsBody.users[0], false);

    // Search matching python returns only verified users (excludes unverified Dev Two)
    const pyRes = await fetch(`${baseUrl}/api/users?skill=PYTHON`);
    assert.strictEqual(pyRes.status, 200);
    const pyBody = await pyRes.json();
    assert.strictEqual(pyBody.users.length, 2);
    assert.strictEqual(pyBody.pagination.total, 2);
    assert.deepStrictEqual(
      pyBody.users.map((u) => u.name).sort(),
      ['Dev One', 'Dev Three']
    );

    // Search with no matching skill
    const goRes = await fetch(`${baseUrl}/api/users?skill=golang`);
    assert.strictEqual(goRes.status, 200);
    const goBody = await goRes.json();
    assert.strictEqual(goBody.users.length, 0);
    assert.strictEqual(goBody.pagination.total, 0);

    // Search without skill query returns only verified public profiles
    const allRes = await fetch(`${baseUrl}/api/users`);
    assert.strictEqual(allRes.status, 200);
    const allBody = await allRes.json();
    assert.strictEqual(allBody.users.length, 2);
    assert.strictEqual(allBody.pagination.total, 2);
    assert.deepStrictEqual(
      allBody.users.map((u) => u.name).sort(),
      ['Dev One', 'Dev Three']
    );
    for (const u of allBody.users) {
      assert.strictEqual('email' in u, false);
      assert.strictEqual('role' in u, false);
      assert.strictEqual('emailVerified' in u, false);
      assert.strictEqual('passwordHash' in u, false);
    }
  });
});
