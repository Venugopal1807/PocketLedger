
import React, { useState, useEffect } from 'react';
import { Plus, Users, Receipt, LogOut, Wallet, CheckCircle2, UserCircle } from 'lucide-react';
import axios from 'axios';

// TYPES
interface User { _id?: string; id?: string; name: string; }
interface Group { _id?: string; id?: string; name: string; members: User[]; totalSpent: number; }
interface Expense { _id?: string; id?: string; description: string; amount: number; paidBy: string; groupId: string; }
interface Debt { from: string; to: string; amount: number; }

// API CLIENT
const API_URL = 'http://localhost:5000/api';

const api = {
  login: async (name: string) => (await axios.post(`${API_URL}/login`, { name })).data,
  createGroup: async (name: string, creatorId: string) => (await axios.post(`${API_URL}/groups`, { name, creatorId })).data,
  addExpense: async (data: any) => (await axios.post(`${API_URL}/expenses`, data)).data,
  getUserGroups: async (userId: string) => (await axios.get(`${API_URL}/users/${userId}/groups`)).data,
  getGroupDetails: async (groupId: string) => (await axios.get(`${API_URL}/groups/${groupId}`)).data,
};

// ALGORITHM
const calculateDebts = (expenses: Expense[], groupMembers: User[]): Debt[] => {
  if (!groupMembers || groupMembers.length === 0) return [];
  
  const balances: Record<string, number> = {};
  groupMembers.forEach(m => balances[m._id || m.id || ''] = 0);

  expenses.forEach(e => {
    const splitAmount = e.amount / groupMembers.length;
    balances[e.paidBy] += e.amount;
    groupMembers.forEach(m => balances[m._id || m.id || ''] -= splitAmount);
  });

  const debts: Debt[] = [];
  const debtors = groupMembers.filter(m => balances[m._id || m.id || ''] < -0.01);
  const creditors = groupMembers.filter(m => balances[m._id || m.id || ''] > 0.01);

  let i = 0; let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const debtorId = debtor._id || debtor.id || '';
    const creditorId = creditor._id || creditor.id || '';

    const amount = Math.min(Math.abs(balances[debtorId]), balances[creditorId]);
    debts.push({ from: debtor.name, to: creditor.name, amount: Number(amount.toFixed(2)) });

    balances[debtorId] += amount;
    balances[creditorId] -= amount;

    if (Math.abs(balances[debtorId]) < 0.01) i++;
    if (balances[creditorId] < 0.01) j++;
  }
  return debts;
};

// MAIN COMPONENT
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'dashboard' | 'group'>('dashboard');
  const [groups, setGroups] = useState<Group[]>([]);
  const [activeGroup, setActiveGroup] = useState<Group | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Inputs
  const [loginName, setLoginName] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newExpense, setNewExpense] = useState({ desc: '', amount: '', paidBy: '' });
  const [modals, setModals] = useState({ group: false, expense: false });

  const handleLogin = async (e: any) => {
    e.preventDefault();
    if(!loginName) return;
    try {
      const u = await api.login(loginName);
      setUser(u);
      refreshGroups(u._id || u.id || '');
    } catch(err) { 
      console.error(err); 
      alert('Login failed. Ensure Server is running on Port 5000'); 
    }
  };

  const refreshGroups = async (userId: string) => {
    const g = await api.getUserGroups(userId);
    setGroups(g);
  };

  const handleCreateGroup = async () => {
    if(!user || !newGroupName) return;
    await api.createGroup(newGroupName, user._id || user.id || '');
    setModals({ ...modals, group: false });
    refreshGroups(user._id || user.id || '');
  };

  const openGroup = async (group: Group) => {
    setLoading(true);
    const data = await api.getGroupDetails(group._id || group.id || '');
    setActiveGroup(data.group);
    setExpenses(data.expenses);
    setView('group');
    setLoading(false);
  };

  const handleAddExpense = async () => {
    if(!activeGroup || !newExpense.desc || !newExpense.amount) return;
    await api.addExpense({
      description: newExpense.desc,
      amount: Number(newExpense.amount),
      paidBy: newExpense.paidBy || (user?._id || user?.id),
      groupId: activeGroup._id || activeGroup.id
    });
    setModals({ ...modals, expense: false });
    openGroup(activeGroup);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
          <h1 className="text-2xl font-bold mb-6 text-center">PocketLedger Login</h1>
          <input className="w-full border p-3 rounded mb-4" placeholder="Enter Name" value={loginName} onChange={e => setLoginName(e.target.value)} />
          <button className="w-full bg-slate-900 text-white py-3 rounded font-bold">Start</button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800 pb-20">
      <header className="bg-slate-900 text-white p-4 sticky top-0 z-10 shadow-md flex justify-between">
        <div className="flex items-center gap-2 font-bold cursor-pointer" onClick={() => setView('dashboard')}>
          <Wallet className="text-teal-400" /> PocketLedger
        </div>
        <button onClick={() => setUser(null)}><LogOut className="w-5" /></button>
      </header>

      <main className="max-w-xl mx-auto p-4">
        {view === 'dashboard' ? (
          <>
            <div className="flex justify-between mb-6">
              <h2 className="text-xl font-bold">Your Groups</h2>
              <button onClick={() => setModals({...modals, group: true})} className="text-teal-700 font-bold flex items-center gap-1"><Plus className="w-4"/> New</button>
            </div>
            {groups.map(g => (
              <div key={g._id || g.id} onClick={() => openGroup(g)} className="bg-white p-4 rounded-xl shadow-sm mb-3 flex justify-between items-center cursor-pointer">
                <div><h3 className="font-bold">{g.name}</h3><p className="text-xs text-slate-500">{g.members?.length || 0} members</p></div>
                <div className="text-right"><p className="text-xs font-bold">TOTAL</p><p>₹{g.totalSpent}</p></div>
              </div>
            ))}
          </>
        ) : activeGroup ? (
          <>
            <button onClick={() => setView('dashboard')} className="mb-4 text-sm">← Back</button>
            <div className="bg-slate-900 text-white p-6 rounded-xl mb-6">
              <h1 className="text-2xl font-bold">{activeGroup.name}</h1>
              <p className="text-teal-400 font-bold text-xl mt-2">₹{activeGroup.totalSpent} <span className="text-sm text-slate-400 font-normal">total spent</span></p>
            </div>

            <div className="bg-white rounded-xl p-4 shadow-sm mb-6">
              <h3 className="font-bold mb-3 flex gap-2"><CheckCircle2 className="text-teal-600"/> Settlements</h3>
              {calculateDebts(expenses, activeGroup.members).map((d, i) => (
                <div key={i} className="flex justify-between text-sm py-1 border-b last:border-0">
                  <span><b className="text-red-600">{d.from}</b> owes <b className="text-green-600">{d.to}</b></span>
                  <span className="font-bold">₹{d.amount}</span>
                </div>
              ))}
              {expenses.length === 0 && <p className="text-center text-slate-400">No expenses yet.</p>}
            </div>

            <div className="space-y-3">
              <h3 className="font-bold">Expenses</h3>
              {expenses.map(e => (
                 <div key={e._id || e.id} className="bg-white p-3 rounded border flex justify-between">
                    <div>
                      <p className="font-bold">{e.description}</p>
                      <p className="text-xs text-slate-500">Paid by {activeGroup.members.find(m => (m._id || m.id) === e.paidBy)?.name || 'Unknown'}</p>
                    </div>
                    <span className="font-bold">₹{e.amount}</span>
                 </div>
              ))}
            </div>
            
            <button onClick={() => setModals({...modals, expense: true})} className="fixed bottom-6 right-6 bg-teal-600 text-white p-4 rounded-full shadow-xl"><Plus/></button>
          </>
        ) : <div>Loading...</div>}
      </main>
      
      {modals.group && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-sm">
             <h3 className="font-bold mb-4">Create Group</h3>
             <input autoFocus className="w-full border p-2 rounded mb-4" placeholder="Name" value={newGroupName} onChange={e => setNewGroupName(e.target.value)}/>
             <div className="flex justify-end gap-2">
               <button onClick={() => setModals({...modals, group: false})}>Cancel</button>
               <button onClick={handleCreateGroup} className="bg-teal-600 text-white px-4 py-2 rounded">Create</button>
             </div>
          </div>
        </div>
      )}

      {modals.expense && activeGroup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-sm">
             <h3 className="font-bold mb-4">Add Expense</h3>
             <input className="w-full border p-2 rounded mb-2" placeholder="Description" onChange={e => setNewExpense({...newExpense, desc: e.target.value})}/>
             <input type="number" className="w-full border p-2 rounded mb-2" placeholder="Amount" onChange={e => setNewExpense({...newExpense, amount: e.target.value})}/>
             <select className="w-full border p-2 rounded mb-4" onChange={e => setNewExpense({...newExpense, paidBy: e.target.value})}>
                <option value="">Who Paid?</option>
                {activeGroup.members.map(m => <option key={m._id || m.id} value={m._id || m.id}>{m.name}</option>)}
             </select>
             <div className="flex justify-end gap-2">
               <button onClick={() => setModals({...modals, expense: false})}>Cancel</button>
               <button onClick={handleAddExpense} className="bg-teal-600 text-white px-4 py-2 rounded">Add</button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
