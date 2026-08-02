require('dotenv').config();
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const { User } = require('./models/User');
const { Course } = require('./models/Course');
const Lesson = require('./models/Lesson');
const Job = require('./models/Job');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/skillsphere';

function readJSON(filename) {
  const filepath = path.join(__dirname, '../data', filename);
  return JSON.parse(fs.readFileSync(filepath, 'utf-8'));
}

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  // Drop indexes
  try { await mongoose.connection.collection('jobs').dropIndexes(); } catch (e) {}
  try { await mongoose.connection.collection('courses').dropIndexes(); } catch (e) {}

  // Clear
  await User.deleteMany({});
  await Course.deleteMany({});
  await Lesson.deleteMany({});
  await Job.deleteMany({});
  console.log('🗑️  Cleared existing data');

  // Users
  const usersData = readJSON('users.json');
  const users = await User.insertMany(usersData, { timestamps: false });
  const instructor = users.find(u => u.role === 'instructor');
  const admin = users.find(u => u.role === 'admin');
  console.log('👤 Users created');

  // Courses + Lessons
  const coursesData = readJSON('courses.json');
  for (const courseData of coursesData) {
    const { lessons, ...courseFields } = courseData;
    const course = await Course.create({
      ...courseFields,
      instructor: instructor._id,
    });

    const lessonIds = [];
    let totalDuration = 0;
    for (const lessonData of lessons) {
      const lesson = await Lesson.create({
        ...lessonData,
        courseId: course._id,
      });
      lessonIds.push(lesson._id);
      totalDuration += lessonData.durationMinutes;
    }

    course.lessons = lessonIds;
    course.duration = totalDuration;
    await course.save();
  }
  console.log(`📚 ${coursesData.length} Courses + Lessons created`);

  // Jobs
  const jobsData = readJSON('jobs.json');
  await Job.insertMany(jobsData.map(j => ({ ...j, postedBy: admin._id })));
  console.log(`💼 ${jobsData.length} Jobs created`);

  console.log('\n🎉 Seed complete!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Test Accounts — Password: Test@1234');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('👤 Student  : student@skillsphere.com');
  console.log('👨‍🏫 Instructor: instructor@skillsphere.com');
  console.log('🛡️  Admin    : admin@skillsphere.com');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});