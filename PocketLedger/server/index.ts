
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

//  DATABASE CONNECTION
const connectDB = async () => {
  try {
    let dbUrl = process.env.MONGO_URI;

    // setting up a local Database if no external MongoDB URI is provided 
    if (!dbUrl || dbUrl.includes('dummy')) {
      console.log('⚠️ No external MongoDB detected. Spinning up ephemeral local MongoDB...');
      const mongod = await MongoMemoryServer.create();
      dbUrl = mongod.getUri();
      console.log('✅ Local MongoDB started successfully at:', dbUrl);
    }

    await mongoose.connect(dbUrl);
    console.log('✅ Database connected');
  } catch (err) {
    console.error('❌ Database connection error:', err);
    process.exit(1);
  }
};

connectDB();

// Mongoose Models 

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true }
});

const GroupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  totalSpent: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const ExpenseSchema = new mongoose.Schema({
  description: { type: String, required: true },
  amount: { type: Number, required: true },
  paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  date: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const Group = mongoose.model('Group', GroupSchema);
const Expense = mongoose.model('Expense', ExpenseSchema);

// 2. Routes

app.post('/api/login', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    let user = await User.findOne({ name });
    if (!user) {
      // Simple email generating
      user = new User({ name, email: `${name.toLowerCase().replace(/\s/g, '')}@example.com` });
      await user.save();
    }
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

app.post('/api/groups', async (req, res) => {
  try {
    const { name, creatorId } = req.body;
    
    // creating auto dummy friends for demo purpose
    let alice = await User.findOne({ name: 'Alice' });
    if (!alice) alice = await User.create({ name: 'Alice', email: 'alice@test.com' });
    
    let bob = await User.findOne({ name: 'Bob' });
    if (!bob) bob = await User.create({ name: 'Bob', email: 'bob@test.com' });

    const newGroup = new Group({
      name,
      members: [creatorId, alice._id, bob._id]
    });

    await newGroup.save();
    await newGroup.populate('members');
    res.json(newGroup);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

app.post('/api/expenses', async (req, res) => {
  try {
    const { description, amount, paidBy, groupId } = req.body;

    const expense = new Expense({
      description,
      amount,
      paidBy,
      group: groupId
    });

    await expense.save();

    const group = await Group.findById(groupId);
    if (group) {
      group.totalSpent += Number(amount);
      await group.save();
    }

    res.json(expense);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add expense' });
  }
});

app.get('/api/users/:userId/groups', async (req, res) => {
  try {
    const groups = await Group.find({ members: req.params.userId }).populate('members');
    res.json(groups);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fetch failed' });
  }
});

app.get('/api/groups/:groupId', async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId).populate('members');
    const expenses = await Expense.find({ group: req.params.groupId });
    
    res.json({ group, expenses });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fetch failed' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
