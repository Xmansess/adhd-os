import { useState } from 'react';
import {
  PiggyBank, Briefcase, Plus, Settings, Wallet, Tag, Bell, ShoppingBag, AlertCircle,
  TrendingDown, TrendingUp, Edit2, X, Trash2, Clock, ArrowRight,
} from 'lucide-react';
import { fmtMoney, isSameMonth, isSameDay, daysSince, daysUntilDayOfMonth, CURRENCY_OPTIONS } from '../lib/helpers';

function CategoryEditor({ cat, C, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(cat.name);
  const [amount, setAmount] = useState(cat.plannedAmount);
  const [emoji, setEmoji] = useState(cat.emoji || '');
  return (
    <div>
      <div className="flex gap-2 mb-2">
        <input type="text" maxLength={2} value={emoji} onChange={(e) => setEmoji(e.target.value)} className="w-14 px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-center" />
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="flex-1 px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-sm" />
      </div>
      <div className="flex items-center gap-1 px-3 bg-transparent border border-paper-400 rounded-notebook mb-3">
        <span className="text-ink-300 text-sm">{C}</span>
        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="flex-1 py-2 bg-transparent outline-none text-ink tabular-nums" />
      </div>
      <div className="flex gap-2">
        <button onClick={() => onSave({ name: name.trim() || cat.name, plannedAmount: parseFloat(amount) || 0, emoji })} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook text-[14px] font-display italic">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-500 hover:text-ink text-sm">Cancel</button>
        <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500 text-sm"><Trash2 className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

function RecurringEditor({ recur, C, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(recur.name);
  const [amount, setAmount] = useState(String(recur.amount));
  const [day, setDay] = useState(recur.dayOfMonth ? String(recur.dayOfMonth) : '');
  const [kind, setKind] = useState(recur.kind);
  const save = () => {
    if (!name.trim() || !amount) return;
    let dayValue = null;
    if (day) { const d = parseInt(day, 10); if (d >= 1 && d <= 31) dayValue = d; }
    onSave({ name: name.trim(), amount: parseFloat(amount), dayOfMonth: dayValue, kind });
  };
  return (
    <div className="bg-white rounded-2xl border-2 border-orange-300 shadow-sm p-4">
      <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm mb-2" />
      <div className="flex gap-2 mb-1">
        <div className="flex items-center gap-1 px-3 bg-transparent border border-paper-400 rounded-notebook flex-1">
          <span className="text-ink-300 text-sm">{C}</span>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" className="flex-1 py-2 bg-transparent outline-none text-ink placeholder:text-ink-300 tabular-nums" />
        </div>
        <input type="number" min="1" max="31" value={day} onChange={(e) => setDay(e.target.value)} placeholder="Day" className="w-20 px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm text-center" />
      </div>
      <div className="text-[10px] text-ink-300 mb-3 px-1">Day is optional.</div>
      <div className="flex gap-1 mb-3 bg-paper-200 p-1 rounded-lg">
        <button onClick={() => setKind('bill')} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition ${kind === 'bill' ? 'bg-white text-ink shadow-sm' : 'text-ink-500'}`}>Bill</button>
        <button onClick={() => setKind('subscription')} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition ${kind === 'subscription' ? 'bg-white text-ink shadow-sm' : 'text-ink-500'}`}>Subscription</button>
      </div>
      <div className="flex gap-2">
        <button onClick={save} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook text-[14px] font-display italic">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-500 hover:text-ink text-sm">Cancel</button>
        <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500 text-sm"><Trash2 className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

function WishlistEditor({ wish, C, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(wish.name);
  const [amount, setAmount] = useState(String(wish.amount));
  const [notes, setNotes] = useState(wish.notes || '');
  const save = () => { if (!name.trim() || !amount) return; onSave({ name: name.trim(), amount: parseFloat(amount), notes: notes.trim() }); };
  return (
    <div className="bg-white rounded-2xl border-2 border-amber-300 shadow-sm p-4">
      <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="What do you want?" className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm mb-2" />
      <div className="flex items-center gap-1 px-3 bg-transparent border border-paper-400 rounded-notebook mb-2">
        <span className="text-ink-300 text-sm">{C}</span>
        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className="flex-1 py-2 bg-transparent outline-none text-ink placeholder:text-ink-300 tabular-nums" />
      </div>
      <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why? (optional)" className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm mb-3" />
      <div className="flex gap-2">
        <button onClick={save} className="flex-1 px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-notebook text-[14px] font-display italic">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-500 hover:text-ink text-sm">Cancel</button>
        <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500 text-sm"><Trash2 className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

function TransactionEditor({ tx, C, categories, onSave, onCancel, onDelete }) {
  const [amount, setAmount] = useState(String(tx.amount));
  const [note, setNote] = useState(tx.note || '');
  const [categoryId, setCategoryId] = useState(tx.categoryId || null);
  const [source, setSource] = useState(tx.source || 'salary');
  const save = () => {
    if (!amount) return;
    onSave({ amount: parseFloat(amount), note: note.trim(), categoryId: tx.type === 'expense' ? categoryId : null, source: tx.type === 'income' ? source : null });
  };
  return (
    <div className="bg-white rounded-2xl border-2 border-orange-300 shadow-sm p-4">
      <div className="flex items-center gap-1 px-3 bg-transparent border border-paper-400 rounded-notebook mb-2">
        <span className="text-ink-300 text-sm">{C}</span>
        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" className="flex-1 py-2 bg-transparent outline-none text-ink placeholder:text-ink-300 tabular-nums" />
      </div>
      <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What for?" className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm mb-3" />
      {tx.type === 'expense' && categories.length > 0 && (
        <div className="mb-3">
          <div className="text-[10px] uppercase tracking-wider text-ink-300 font-semibold mb-1.5">Category</div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setCategoryId(null)} className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${!categoryId ? 'bg-stone-200 text-ink' : 'bg-stone-50 text-ink-500 hover:bg-paper-200'}`}>No tag</button>
            {categories.map((c) => <button key={c.id} onClick={() => setCategoryId(c.id)} className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${categoryId === c.id ? 'bg-orange-500 text-white' : 'bg-stone-50 text-ink-500 hover:bg-paper-200'}`}>{c.emoji} {c.name}</button>)}
          </div>
        </div>
      )}
      {tx.type === 'income' && (
        <div className="flex gap-1 mb-3 bg-paper-200 p-1 rounded-lg">
          <button onClick={() => setSource('salary')} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition flex items-center justify-center gap-1 ${source === 'salary' ? 'bg-white text-emerald-600 shadow-sm' : 'text-ink-500'}`}><PiggyBank className="w-3 h-3" /> Salary</button>
          <button onClick={() => setSource('side')} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition flex items-center justify-center gap-1 ${source === 'side' ? 'bg-white text-amber-600 shadow-sm' : 'text-ink-500'}`}><Briefcase className="w-3 h-3" /> Side gig</button>
        </div>
      )}
      <div className="flex gap-2">
        <button onClick={save} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook text-[14px] font-display italic">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-500 hover:text-ink text-sm">Cancel</button>
        <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500 text-sm"><Trash2 className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

export default function MoneyView(props) {
  const { transactions, recurring, wishlist, categories, settings,
    addTransaction, updateTransaction, deleteTransaction,
    addRecurring, updateRecurring, deleteRecurring,
    addWishlist, updateWishlist, deleteWishlist, buyFromWishlist,
    addCategory, updateCategory, deleteCategory, logPaycheck, updateSettings } = props;

  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [txType, setTxType] = useState('expense');
  const [txCategoryId, setTxCategoryId] = useState(null);
  const [incomeSource, setIncomeSource] = useState('salary');
  const [showAllTx, setShowAllTx] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAddRecurring, setShowAddRecurring] = useState(false);
  const [showAddWish, setShowAddWish] = useState(false);
  const [showAddCat, setShowAddCat] = useState(false);
  const [showSideAdd, setShowSideAdd] = useState(false);
  const [editingCatId, setEditingCatId] = useState(null);
  const [editingRecurringId, setEditingRecurringId] = useState(null);
  const [editingWishId, setEditingWishId] = useState(null);
  const [editingTxId, setEditingTxId] = useState(null);
  const [wishName, setWishName] = useState('');
  const [wishAmount, setWishAmount] = useState('');
  const [wishNotes, setWishNotes] = useState('');
  const [recName, setRecName] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recDay, setRecDay] = useState('');
  const [recKind, setRecKind] = useState('bill');
  const [catName, setCatName] = useState('');
  const [catAmount, setCatAmount] = useState('');
  const [catEmoji, setCatEmoji] = useState('');
  const [sideAmount, setSideAmount] = useState('');
  const [sideNote, setSideNote] = useState('');

  const now = new Date();
  const C = settings.currency || '$';
  const cool = settings.coolOffDays || 7;

  const monthExpenses = transactions.filter((t) => t.type === 'expense' && isSameMonth(t.date, now));
  const monthIncome = transactions.filter((t) => t.type === 'income' && isSameMonth(t.date, now));
  const todayExpenses = transactions.filter((t) => t.type === 'expense' && isSameDay(t.date, now));
  const monthSideIncome = monthIncome.filter((t) => t.source === 'side');

  const sumAmt = (arr) => arr.reduce((s, t) => s + t.amount, 0);
  const monthSpent = sumAmt(monthExpenses);
  const monthEarned = sumAmt(monthIncome);
  const monthSideEarned = sumAmt(monthSideIncome);
  const todaySpent = sumAmt(todayExpenses);
  const recurringMonthly = recurring.reduce((s, r) => s + r.amount, 0);
  const categoriesPlanned = categories.reduce((s, c) => s + c.plannedAmount, 0);
  const unallocated = (settings.salary || 0) - recurringMonthly - categoriesPlanned;

  const recurringWithDay = [...recurring].filter((r) => r.dayOfMonth).map((r) => ({ ...r, daysUntil: daysUntilDayOfMonth(r.dayOfMonth) })).sort((a, b) => a.daysUntil - b.daysUntil);
  const recurringNoDay = recurring.filter((r) => !r.dayOfMonth);
  const recurringDisplay = [...recurringWithDay, ...recurringNoDay];

  const sortedWishlist = [...wishlist].sort((a, b) => b.addedAt - a.addedAt);

  const spentByCategory = (catId) => transactions.filter((t) => t.type === 'expense' && t.categoryId === catId && isSameMonth(t.date, now)).reduce((s, t) => s + t.amount, 0);
  const uncategorizedSpend = monthExpenses.filter((t) => !t.categoryId).reduce((s, t) => s + t.amount, 0);

  const daysToPayday = settings.salaryDay ? daysUntilDayOfMonth(settings.salaryDay) : null;
  const paydayLabel = daysToPayday === 0 ? 'today!' : daysToPayday === 1 ? 'tomorrow' : `in ${daysToPayday} days`;

  const handleAddTx = () => {
    if (!amount) return;
    const src = txType === 'income' ? incomeSource : null;
    addTransaction(amount, note, txType, txType === 'expense' ? txCategoryId : null, src);
    setAmount(''); setNote(''); setTxCategoryId(null);
  };
  const handleAddSide = () => {
    if (!sideAmount) return;
    addTransaction(sideAmount, sideNote || 'Side gig', 'income', null, 'side');
    setSideAmount(''); setSideNote(''); setShowSideAdd(false);
  };
  const handleAddWish = () => {
    if (!wishName || !wishAmount) return;
    addWishlist(wishName, wishAmount, wishNotes);
    setWishName(''); setWishAmount(''); setWishNotes(''); setShowAddWish(false);
  };
  const handleAddRecurring = () => {
    if (!recName || !recAmount) return;
    addRecurring(recName, recAmount, recDay, recKind);
    setRecName(''); setRecAmount(''); setRecDay(''); setRecKind('bill'); setShowAddRecurring(false);
  };
  const handleAddCat = () => {
    if (!catName || !catAmount) return;
    addCategory(catName, catAmount, catEmoji);
    setCatName(''); setCatAmount(''); setCatEmoji(''); setShowAddCat(false);
  };

  return (
    <div className="space-y-6">
      {settings.salary ? (
        <div className="bg-gradient-to-br from-emerald-50 to-stone-50 rounded-2xl border border-emerald-200 p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center flex-shrink-0"><PiggyBank className="w-6 h-6 text-emerald-600" /></div>
          <div className="flex-1 min-w-0">
            <div className="text-xs uppercase tracking-wider text-emerald-700 font-semibold">Next paycheck</div>
            <div className="text-lg font-semibold text-ink tabular-nums">{fmtMoney(settings.salary, C)} <span className="text-sm font-normal text-ink-500">· {paydayLabel}</span></div>
          </div>
          {daysToPayday <= 1 && <button onClick={logPaycheck} className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-medium whitespace-nowrap">Log it</button>}
        </div>
      ) : (
        <button onClick={() => setShowSettings(true)} className="w-full bg-white rounded-2xl border border-dashed border-paper-400 p-4 hover:border-stone-400 transition flex items-center gap-3 text-left">
          <PiggyBank className="w-5 h-5 text-ink-300" />
          <div className="flex-1">
            <div className="text-sm font-medium text-ink">Set your monthly salary</div>
            <div className="text-xs text-ink-500">Anchors the whole plan around when you get paid.</div>
          </div>
          <ArrowRight className="w-4 h-4 text-ink-300" />
        </button>
      )}

      <div className="bg-gradient-to-br from-amber-50 to-stone-50 rounded-2xl border border-amber-200 p-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center flex-shrink-0"><Briefcase className="w-6 h-6 text-amber-600" /></div>
          <div className="flex-1 min-w-0">
            <div className="text-xs uppercase tracking-wider text-amber-700 font-semibold">Side gigs this month</div>
            <div className="text-lg font-semibold text-ink tabular-nums">{fmtMoney(monthSideEarned, C)} <span className="text-sm font-normal text-ink-500">· {monthSideIncome.length} {monthSideIncome.length === 1 ? 'gig' : 'gigs'}</span></div>
          </div>
          {!showSideAdd && <button onClick={() => setShowSideAdd(true)} className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1"><Plus className="w-3 h-3" /> Log gig</button>}
        </div>
        {showSideAdd && (
          <div className="mt-3 pt-3 border-t border-amber-200/60">
            <div className="flex gap-2 mb-2">
              <div className="flex items-center gap-1 px-3 bg-white rounded-lg flex-1">
                <span className="text-ink-300 text-sm">{C}</span>
                <input type="number" autoFocus placeholder="0" value={sideAmount} onChange={(e) => setSideAmount(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddSide()} className="flex-1 py-2 bg-transparent outline-none text-ink placeholder:text-ink-300 tabular-nums" />
              </div>
              <input type="text" placeholder="What gig? (optional)" value={sideNote} onChange={(e) => setSideNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddSide()} className="flex-[2] px-3 py-2 bg-white rounded-lg outline-none text-ink placeholder:text-ink-300 text-sm" />
            </div>
            <div className="flex gap-2">
              <button onClick={handleAddSide} disabled={!sideAmount} className="flex-1 px-3 py-2 bg-amber-500 hover:bg-amber-600 disabled:bg-stone-200 disabled:text-ink-300 text-white rounded-notebook text-[14px] font-display italic">Add gig income</button>
              <button onClick={() => { setShowSideAdd(false); setSideAmount(''); setSideNote(''); }} className="px-3 py-2 text-ink-500 hover:text-ink text-sm">Cancel</button>
            </div>
          </div>
        )}
      </div>

      <div className="pn-card p-6 relative">
        <button onClick={() => setShowSettings(!showSettings)} className="absolute top-4 right-4 p-2 hover:bg-paper-200 rounded-lg text-ink-300 hover:text-ink transition"><Settings className="w-4 h-4" /></button>
        <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold flex items-center gap-2"><Wallet className="w-3.5 h-3.5" /> This month</div>
        <div className="mt-2 flex items-baseline gap-2 flex-wrap">
          <span className="text-4xl font-semibold text-ink tabular-nums">{fmtMoney(monthSpent, C)}</span>
          {settings.salary && <span className="text-sm text-ink-300">/ {fmtMoney(settings.salary, C)} salary</span>}
        </div>
        {settings.salary && (
          <div className="mt-3">
            <div className="h-2 bg-paper-200 rounded-full overflow-hidden">
              <div className={`h-full transition-all ${monthSpent > settings.salary ? 'bg-rose-500' : monthSpent / settings.salary > 0.8 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min((monthSpent / settings.salary) * 100, 100)}%` }} />
            </div>
            <div className="mt-1.5 text-xs text-ink-500">
              {monthSpent > settings.salary ? <span className="text-rose-600 font-medium">Over by {fmtMoney(monthSpent - settings.salary, C)}</span> : <span>{fmtMoney(settings.salary - monthSpent, C)} left of salary</span>}
            </div>
          </div>
        )}
        <div className="mt-4 grid grid-cols-3 gap-2 pt-4 border-t border-paper-300">
          <div><div className="text-[10px] uppercase tracking-wider text-ink-300">Today</div><div className="text-sm font-semibold text-ink tabular-nums">{fmtMoney(todaySpent, C)}</div></div>
          <div><div className="text-[10px] uppercase tracking-wider text-ink-300">Earned</div><div className="text-sm font-semibold text-emerald-600 tabular-nums">{fmtMoney(monthEarned, C)}</div></div>
          <div><div className="text-[10px] uppercase tracking-wider text-ink-300">Side</div><div className="text-sm font-semibold text-amber-600 tabular-nums">{fmtMoney(monthSideEarned, C)}</div></div>
        </div>
        {showSettings && (
          <div className="mt-4 pt-4 border-t border-paper-300 space-y-4">
            <div>
              <label className="text-sm text-ink-500 block mb-2">Currency</label>
              <div className="flex flex-wrap gap-1.5 items-center">
                {CURRENCY_OPTIONS.map((sym) => (
                  <button key={sym} onClick={() => updateSettings({ currency: sym })} className={`w-10 h-10 rounded-lg text-base font-semibold transition ${settings.currency === sym ? 'bg-orange-500 text-white shadow-sm' : 'bg-paper-200 hover:bg-paper-300 text-ink'}`}>{sym}</button>
                ))}
                <input type="text" maxLength={3} value={!CURRENCY_OPTIONS.includes(settings.currency) ? settings.currency : ''} onChange={(e) => updateSettings({ currency: e.target.value || '$' })} placeholder="other" className="w-16 h-10 px-2 bg-stone-50 border border-paper-400 rounded-lg outline-none text-ink text-center text-sm placeholder:text-ink-300" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3"><label className="text-sm text-ink-500">Monthly salary</label><input type="number" placeholder="0" value={settings.salary || ''} onChange={(e) => updateSettings({ salary: e.target.value ? parseFloat(e.target.value) : null })} className="w-32 px-3 py-1.5 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-right text-sm tabular-nums" /></div>
            <div className="flex items-center justify-between gap-3"><label className="text-sm text-ink-500">Payday (day of month)</label><input type="number" min="1" max="31" placeholder="1-31" value={settings.salaryDay || ''} onChange={(e) => updateSettings({ salaryDay: e.target.value ? parseInt(e.target.value) : null })} className="w-20 px-3 py-1.5 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-right text-sm" /></div>
            <div className="flex items-center justify-between gap-3"><label className="text-sm text-ink-500">Cool-off days</label><input type="number" min="1" max="30" value={settings.coolOffDays || 7} onChange={(e) => updateSettings({ coolOffDays: parseInt(e.target.value) || 7 })} className="w-20 px-3 py-1.5 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-right text-sm" /></div>
          </div>
        )}
      </div>

      {settings.salary > 0 && (
        <section className="pn-card p-5">
          <h2 className="text-sm uppercase tracking-[.15em] font-medium text-ink-500 flex items-center gap-2 mb-4"><Tag className="w-4 h-4" /> The plan</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between items-center py-1.5"><span className="text-ink-500">Income (salary)</span><span className="font-semibold text-emerald-600 tabular-nums">+{fmtMoney(settings.salary, C)}</span></div>
            {monthSideEarned > 0 && <div className="flex justify-between items-center py-1.5"><span className="text-ink-500">Side gigs (this month)</span><span className="font-semibold text-amber-600 tabular-nums">+{fmtMoney(monthSideEarned, C)}</span></div>}
            <div className="flex justify-between items-center py-1.5"><span className="text-ink-500">Fixed costs ({recurring.length})</span><span className="font-semibold text-ink tabular-nums">−{fmtMoney(recurringMonthly, C)}</span></div>
            <div className="flex justify-between items-center py-1.5"><span className="text-ink-500">Categories planned ({categories.length})</span><span className="font-semibold text-ink tabular-nums">−{fmtMoney(categoriesPlanned, C)}</span></div>
            <div className="flex justify-between items-center py-2 pt-3 border-t border-paper-300">
              <span className={`font-semibold ${unallocated < 0 ? 'text-rose-600' : 'text-ink'}`}>{unallocated >= 0 ? 'Unallocated buffer' : 'Over-allocated'}</span>
              <span className={`font-bold tabular-nums ${unallocated < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{fmtMoney(unallocated, C)}</span>
            </div>
          </div>
          <div className="mt-4 h-3 bg-paper-200 rounded-full overflow-hidden flex">
            <div className="bg-stone-400" style={{ width: `${Math.min(100, (recurringMonthly / settings.salary) * 100)}%` }} />
            <div className="bg-orange-400" style={{ width: `${Math.min(100, (categoriesPlanned / settings.salary) * 100)}%` }} />
            <div className="bg-emerald-300" style={{ width: `${Math.max(0, (unallocated / settings.salary) * 100)}%` }} />
          </div>
        </section>
      )}

      <div className="pn-card p-4">
        <div className="flex gap-1 mb-3 bg-paper-200 p-1 rounded-lg">
          <button onClick={() => setTxType('expense')} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition ${txType === 'expense' ? 'bg-white text-rose-600 shadow-sm' : 'text-ink-500'}`}><TrendingDown className="w-3 h-3 inline mr-1" /> Expense</button>
          <button onClick={() => setTxType('income')} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition ${txType === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-ink-500'}`}><TrendingUp className="w-3 h-3 inline mr-1" /> Income</button>
        </div>
        <div className="flex gap-2">
          <div className="flex items-center gap-1 px-3 bg-transparent border border-paper-400 rounded-notebook flex-1">
            <span className="text-ink-300 text-sm">{C}</span>
            <input type="number" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddTx()} className="flex-1 py-2.5 bg-transparent outline-none text-ink placeholder:text-ink-300 tabular-nums" />
          </div>
          <input type="text" placeholder="What for?" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddTx()} className="flex-[2] px-3 py-2.5 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm" />
        </div>
        {txType === 'income' && amount && (
          <div className="flex gap-1 mt-3 bg-paper-200 p-1 rounded-lg">
            <button onClick={() => setIncomeSource('salary')} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition flex items-center justify-center gap-1 ${incomeSource === 'salary' ? 'bg-white text-emerald-600 shadow-sm' : 'text-ink-500'}`}><PiggyBank className="w-3 h-3" /> Salary</button>
            <button onClick={() => setIncomeSource('side')} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition flex items-center justify-center gap-1 ${incomeSource === 'side' ? 'bg-white text-amber-600 shadow-sm' : 'text-ink-500'}`}><Briefcase className="w-3 h-3" /> Side gig</button>
          </div>
        )}
        {txType === 'expense' && categories.length > 0 && amount && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button onClick={() => setTxCategoryId(null)} className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${!txCategoryId ? 'bg-stone-200 text-ink' : 'bg-stone-50 text-ink-500 hover:bg-paper-200'}`}>No tag</button>
            {categories.map((c) => (
              <button key={c.id} onClick={() => setTxCategoryId(c.id)} className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${txCategoryId === c.id ? 'bg-orange-500 text-white' : 'bg-stone-50 text-ink-500 hover:bg-paper-200'}`}>{c.emoji} {c.name}</button>
            ))}
          </div>
        )}
        {amount && <button onClick={handleAddTx} className={`w-full mt-3 py-2.5 rounded-xl font-medium text-sm transition ${txType === 'expense' ? 'bg-rose-500 hover:bg-rose-600' : 'bg-emerald-500 hover:bg-emerald-600'} text-white`}>Log {txType === 'income' ? (incomeSource === 'side' ? 'side gig' : 'salary income') : 'expense'}</button>}
      </div>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm uppercase tracking-[.15em] font-medium text-ink-500 flex items-center gap-2"><Tag className="w-4 h-4 text-orange-500" /> Budget categories</h2>
          {!showAddCat && <button onClick={() => setShowAddCat(true)} className="text-sm text-oxblood-500 hover:text-oxblood-600 font-medium flex items-center gap-1"><Plus className="w-4 h-4" /> Add</button>}
        </div>
        {showAddCat && (
          <div className="pn-card p-4 mb-3">
            <div className="flex gap-2 mb-2">
              <input type="text" maxLength={2} placeholder="🛒" value={catEmoji} onChange={(e) => setCatEmoji(e.target.value)} className="w-14 px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-center" />
              <input type="text" autoFocus placeholder="Category name (e.g. Groceries)" value={catName} onChange={(e) => setCatName(e.target.value)} className="flex-1 px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm" />
            </div>
            <div className="flex items-center gap-1 px-3 bg-transparent border border-paper-400 rounded-notebook mb-3">
              <span className="text-ink-300 text-sm">{C}</span>
              <input type="number" placeholder="Monthly budget" value={catAmount} onChange={(e) => setCatAmount(e.target.value)} className="flex-1 py-2 bg-transparent outline-none text-ink placeholder:text-ink-300 tabular-nums" />
            </div>
            <div className="flex gap-2">
              <button onClick={handleAddCat} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook text-[14px] font-display italic">Add category</button>
              <button onClick={() => { setShowAddCat(false); setCatName(''); setCatAmount(''); setCatEmoji(''); }} className="px-3 py-2 text-ink-500 hover:text-ink text-sm">Cancel</button>
            </div>
          </div>
        )}
        {categories.length === 0 && !showAddCat ? (
          <div className="bg-white/50 rounded-2xl border border-dashed border-paper-400 p-6 text-center">
            <Tag className="w-6 h-6 text-ink-300 mx-auto" />
            <p className="text-ink-500 text-sm mt-2">No categories yet.</p>
            <p className="text-ink-300 text-xs mt-1">Plan envelopes like Groceries, Fun, Transport.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {categories.map((c) => {
              const spent = spentByCategory(c.id);
              const pct = c.plannedAmount > 0 ? spent / c.plannedAmount : 0;
              const over = pct > 1;
              const editing = editingCatId === c.id;
              return (
                <div key={c.id} className="pn-card p-4 group">
                  {editing ? (
                    <CategoryEditor cat={c} C={C} onSave={(p) => { updateCategory(c.id, p); setEditingCatId(null); }} onCancel={() => setEditingCatId(null)} onDelete={() => { if (confirm(`Delete "${c.name}"?`)) { deleteCategory(c.id); setEditingCatId(null); } }} />
                  ) : (
                    <>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-2xl">{c.emoji || '📁'}</span>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-ink truncate">{c.name}</div>
                          <div className="text-xs text-ink-500 tabular-nums">{fmtMoney(spent, C)} of {fmtMoney(c.plannedAmount, C)}{over && <span className="text-rose-600 font-medium ml-2">over by {fmtMoney(spent - c.plannedAmount, C)}</span>}</div>
                        </div>
                        <button onClick={() => setEditingCatId(c.id)} className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-paper-200 rounded-lg text-ink-300 hover:text-ink transition"><Edit2 className="w-3.5 h-3.5" /></button>
                      </div>
                      <div className="h-2 bg-paper-200 rounded-full overflow-hidden">
                        <div className={`h-full transition-all ${over ? 'bg-rose-500' : pct > 0.8 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(pct * 100, 100)}%` }} />
                      </div>
                    </>
                  )}
                </div>
              );
            })}
            {uncategorizedSpend > 0 && (
              <div className="bg-stone-50 rounded-2xl border border-paper-400 p-3 flex items-center justify-between text-sm">
                <span className="text-ink-500">Untagged expenses</span>
                <span className="font-medium text-ink tabular-nums">{fmtMoney(uncategorizedSpend, C)}</span>
              </div>
            )}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm uppercase tracking-[.15em] font-medium text-ink-500 flex items-center gap-2"><Bell className="w-4 h-4 text-orange-500" /> Fixed costs</h2>
          {!showAddRecurring && <button onClick={() => setShowAddRecurring(true)} className="text-sm text-oxblood-500 hover:text-oxblood-600 font-medium flex items-center gap-1"><Plus className="w-4 h-4" /> Add</button>}
        </div>
        {showAddRecurring && (
          <div className="pn-card p-4 mb-3">
            <input type="text" autoFocus placeholder="Rent, internet, subscription…" value={recName} onChange={(e) => setRecName(e.target.value)} className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm mb-2" />
            <div className="flex gap-2 mb-1">
              <div className="flex items-center gap-1 px-3 bg-transparent border border-paper-400 rounded-notebook flex-1">
                <span className="text-ink-300 text-sm">{C}</span>
                <input type="number" placeholder="Amount" value={recAmount} onChange={(e) => setRecAmount(e.target.value)} className="flex-1 py-2 bg-transparent outline-none text-ink placeholder:text-ink-300 tabular-nums" />
              </div>
              <input type="number" min="1" max="31" placeholder="Day" value={recDay} onChange={(e) => setRecDay(e.target.value)} className="w-20 px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm text-center" />
            </div>
            <div className="text-[10px] text-ink-300 mb-3 px-1">Day of month is optional — leave blank if it varies.</div>
            <div className="flex gap-1 mb-3 bg-paper-200 p-1 rounded-lg">
              <button onClick={() => setRecKind('bill')} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition ${recKind === 'bill' ? 'bg-white text-ink shadow-sm' : 'text-ink-500'}`}>Bill</button>
              <button onClick={() => setRecKind('subscription')} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition ${recKind === 'subscription' ? 'bg-white text-ink shadow-sm' : 'text-ink-500'}`}>Subscription</button>
            </div>
            <div className="flex gap-2">
              <button onClick={handleAddRecurring} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook text-[14px] font-display italic">Add</button>
              <button onClick={() => { setShowAddRecurring(false); setRecName(''); setRecAmount(''); setRecDay(''); setRecKind('bill'); }} className="px-3 py-2 text-ink-500 hover:text-ink text-sm">Cancel</button>
            </div>
          </div>
        )}
        {recurring.length === 0 && !showAddRecurring ? (
          <div className="bg-white/50 rounded-2xl border border-dashed border-paper-400 p-6 text-center">
            <Bell className="w-6 h-6 text-ink-300 mx-auto" />
            <p className="text-ink-500 text-sm mt-2">No fixed costs tracked.</p>
            <p className="text-ink-300 text-xs mt-1">Rent, utilities, subs — anything monthly.</p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {recurringDisplay.map((r) => {
                if (editingRecurringId === r.id) return (
                  <RecurringEditor key={r.id} recur={r} C={C}
                    onSave={(p) => { updateRecurring(r.id, p); setEditingRecurringId(null); }}
                    onCancel={() => setEditingRecurringId(null)}
                    onDelete={() => { if (confirm(`Remove "${r.name}"?`)) { deleteRecurring(r.id); setEditingRecurringId(null); } }} />
                );
                const hasNoDay = !r.dayOfMonth;
                return (
                  <div key={r.id} className="group pn-card p-3.5 flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center flex-shrink-0 ${hasNoDay ? 'bg-paper-200 text-ink-500' : r.daysUntil <= 3 ? 'bg-orange-100 text-orange-700' : 'bg-paper-200 text-ink-500'}`}>
                      <div className="text-[10px] font-semibold leading-none">{hasNoDay ? 'mo' : r.daysUntil === 0 ? 'today' : `${r.daysUntil}d`}</div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-ink truncate">{r.name}</div>
                      <div className="text-xs text-ink-300 capitalize">{r.kind}{r.dayOfMonth ? ` · day ${r.dayOfMonth}` : ' · monthly'}</div>
                    </div>
                    <div className="text-sm font-semibold text-ink tabular-nums">{fmtMoney(r.amount, C)}</div>
                    <button onClick={() => setEditingRecurringId(r.id)} className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-paper-200 rounded-lg text-ink-300 hover:text-ink transition"><Edit2 className="w-3.5 h-3.5" /></button>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 px-4 py-2.5 bg-paper-200/60 rounded-xl text-xs text-ink-500 flex items-center justify-between">
              <span>Total per month</span>
              <span className="font-semibold tabular-nums">{fmtMoney(recurringMonthly, C)}</span>
            </div>
          </>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm uppercase tracking-[.15em] font-medium text-ink-500 flex items-center gap-2"><ShoppingBag className="w-4 h-4 text-amber-500" /> Cool-off zone</h2>
          {!showAddWish && <button onClick={() => setShowAddWish(true)} className="text-sm text-oxblood-500 hover:text-oxblood-600 font-medium flex items-center gap-1"><Plus className="w-4 h-4" /> Want it</button>}
        </div>
        {showAddWish && (
          <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-4 mb-3">
            <div className="flex items-start gap-2 mb-3 p-2 bg-amber-50 rounded-lg">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800">Park it here for {cool} days. If you still want it after, buy it.</p>
            </div>
            <input type="text" autoFocus placeholder="What do you want?" value={wishName} onChange={(e) => setWishName(e.target.value)} className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm mb-2" />
            <div className="flex items-center gap-1 px-3 bg-transparent border border-paper-400 rounded-notebook mb-2">
              <span className="text-ink-300 text-sm">{C}</span>
              <input type="number" placeholder="0" value={wishAmount} onChange={(e) => setWishAmount(e.target.value)} className="flex-1 py-2 bg-transparent outline-none text-ink placeholder:text-ink-300 tabular-nums" />
            </div>
            <input type="text" placeholder="Why? (optional)" value={wishNotes} onChange={(e) => setWishNotes(e.target.value)} className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm" />
            <div className="flex gap-2 mt-3">
              <button onClick={handleAddWish} className="flex-1 px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-notebook text-[14px] font-display italic">Park it</button>
              <button onClick={() => { setShowAddWish(false); setWishName(''); setWishAmount(''); setWishNotes(''); }} className="px-3 py-2 text-ink-500 hover:text-ink text-sm">Cancel</button>
            </div>
          </div>
        )}
        {sortedWishlist.length === 0 && !showAddWish ? (
          <div className="bg-white/50 rounded-2xl border border-dashed border-paper-400 p-6 text-center">
            <ShoppingBag className="w-6 h-6 text-ink-300 mx-auto" />
            <p className="text-ink-500 text-sm mt-2">No urges to cool off.</p>
            <p className="text-ink-300 text-xs mt-1">Tempted to buy something? Park it here first.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sortedWishlist.map((w) => {
              if (editingWishId === w.id) return (
                <WishlistEditor key={w.id} wish={w} C={C}
                  onSave={(p) => { updateWishlist(w.id, p); setEditingWishId(null); }}
                  onCancel={() => setEditingWishId(null)}
                  onDelete={() => { if (confirm(`Remove "${w.name}"?`)) { deleteWishlist(w.id); setEditingWishId(null); } }} />
              );
              const days = daysSince(w.addedAt);
              const ready = days >= cool;
              const progress = Math.min(days / cool, 1);
              return (
                <div key={w.id} className={`group bg-white rounded-2xl border ${ready ? 'border-emerald-200' : 'border-paper-400'} p-4`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-ink">{w.name}</div>
                      <div className="text-sm text-ink-500 tabular-nums">{fmtMoney(w.amount, C)}</div>
                      {w.notes && <div className="text-xs text-ink-300 mt-1 italic">"{w.notes}"</div>}
                    </div>
                    <div className="flex items-start gap-2 flex-shrink-0">
                      <button onClick={() => setEditingWishId(w.id)} className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-paper-200 rounded-lg text-ink-300 hover:text-ink transition"><Edit2 className="w-3.5 h-3.5" /></button>
                      <div className={`text-xs font-medium px-2 py-1 rounded-lg ${ready ? 'bg-emerald-100 text-emerald-700' : days < 2 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>{ready ? '✓ cooled' : `${days}d / ${cool}d`}</div>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 bg-paper-200 rounded-full overflow-hidden">
                    <div className={`h-full transition-all ${ready ? 'bg-emerald-500' : 'bg-amber-400'}`} style={{ width: `${progress * 100}%` }} />
                  </div>
                  {ready ? (
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => buyFromWishlist(w.id)} className="flex-1 px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-medium">Still want it · log purchase</button>
                      <button onClick={() => deleteWishlist(w.id)} className="flex-1 px-3 py-2 bg-paper-200 hover:bg-paper-300 text-ink rounded-lg text-xs font-medium">Urge passed · drop</button>
                    </div>
                  ) : (
                    <div className="mt-3 text-xs text-ink-500 flex items-center justify-between">
                      <span>Wait it out · {cool - days}d to go</span>
                      <button onClick={() => deleteWishlist(w.id)} className="text-ink-300 hover:text-rose-600"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {transactions.length > 0 && (
        <section>
          <h2 className="text-sm uppercase tracking-[.15em] font-medium text-ink-500 mb-3 flex items-center gap-2"><Clock className="w-4 h-4" /> Recent</h2>
          <div className="pn-card divide-y divide-paper-300">
            {(showAllTx ? transactions : transactions.slice(0, 8)).map((t) => {
              if (editingTxId === t.id) return (
                <div key={t.id} className="p-4">
                  <TransactionEditor tx={t} C={C} categories={categories}
                    onSave={(p) => { updateTransaction(t.id, p); setEditingTxId(null); }}
                    onCancel={() => setEditingTxId(null)}
                    onDelete={() => { if (confirm('Delete this transaction?')) { deleteTransaction(t.id); setEditingTxId(null); } }} />
                </div>
              );
              const cat = t.categoryId ? categories.find((c) => c.id === t.categoryId) : null;
              const isSide = t.type === 'income' && t.source === 'side';
              return (
                <div key={t.id} className="group px-4 py-3 flex items-center gap-3 hover:bg-stone-50 transition">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${t.type === 'expense' ? 'bg-rose-50 text-rose-500' : isSide ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-500'}`}>
                    {t.type === 'expense' ? <TrendingDown className="w-3.5 h-3.5" /> : isSide ? <Briefcase className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-ink text-sm truncate flex items-center gap-2 flex-wrap">
                      {t.note || (t.type === 'expense' ? 'Expense' : isSide ? 'Side gig' : 'Income')}
                      {cat && <span className="text-[10px] bg-paper-200 text-ink-500 px-1.5 py-0.5 rounded-full whitespace-nowrap">{cat.emoji} {cat.name}</span>}
                      {isSide && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full whitespace-nowrap">side</span>}
                    </div>
                    <div className="text-xs text-ink-300">{new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div>
                  </div>
                  <div className={`text-sm font-semibold tabular-nums ${t.type === 'expense' ? 'text-ink' : isSide ? 'text-amber-600' : 'text-emerald-600'}`}>{t.type === 'expense' ? '−' : '+'}{fmtMoney(t.amount, C)}</div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditingTxId(t.id)} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-paper-300 rounded text-ink-300 hover:text-ink transition"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { if (confirm('Delete this transaction?')) deleteTransaction(t.id); }} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-paper-300 rounded text-ink-300 hover:text-rose-600 transition"><X className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              );
            })}
          </div>
          {transactions.length > 8 && <button onClick={() => setShowAllTx(!showAllTx)} className="mt-3 w-full text-center text-sm text-ink-500 hover:text-ink py-2">{showAllTx ? 'Show less' : `Show all ${transactions.length}`}</button>}
        </section>
      )}
    </div>
  );
}
