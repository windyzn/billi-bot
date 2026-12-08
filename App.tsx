
import React, { useState, useMemo, useEffect } from 'react';
import { Friend, BillItem, TaxCategory, Venue } from './types';
import { calculateIndividualCosts, solveDebts, solveDebtsUnoptimized, calculateItemTotals, getItemTaxRate } from './utils/finance';
import StepProgress from './components/StepProgress';

type IconProps = { className?: string };

const BotIcon = ({ className }: IconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="10" rx="2" />
    <circle cx="12" cy="5" r="2" />
    <path d="M12 7v4" />
    <line x1="8" y1="15" x2="8" y2="15.01" />
    <line x1="16" y1="15" x2="16" y2="15.01" />
  </svg>
);

const HeartIcon = ({ className }: IconProps) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
);

const DeleteIcon = ({ className }: IconProps) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
);

const PencilIcon = ({ className }: IconProps) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
);

const CloseIcon = ({ className }: IconProps) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
);

const CheckIcon = ({ className }: IconProps) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
);

const WarningIcon = ({ className }: IconProps) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
);

// Shared class strings
const inputCls = 'w-full bg-surface rounded-xl px-4 py-3 text-ink placeholder:text-ink/50 outline-none focus:ring-2 focus:ring-porcelaine transition-shadow';
const labelCls = 'text-sm font-medium text-ink/70';
const iconBtnCls = 'p-2 rounded-lg text-ink-soft hover:text-accent transition-colors';
const segmentCls = (active: boolean) =>
  `px-3 py-1.5 rounded-lg text-sm transition-colors ${active ? 'bg-miel text-espresso font-medium' : 'text-ink/70 hover:text-ink'}`;
const chipCls = (selected: boolean) =>
  `px-3.5 py-2 rounded-xl text-sm transition-all active:scale-95 ${selected ? 'bg-miel text-espresso font-medium' : 'bg-surface text-ink/70 hover:text-ink'}`;
const panelInputCls = inputCls.replace('bg-surface', 'bg-page');
const panelChipCls = (selected: boolean) => chipCls(selected).replace('bg-surface', 'bg-page');
const money = (n: number) => `$${n.toFixed(2)}`;

const DEFAULT_VENUE_ID = 'default';
const KOFI_URL = 'https://ko-fi.com/omnompom';

const App: React.FC = () => {
  const [step, setStep] = useState(1);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [items, setItems] = useState<BillItem[]>([]);
  const [venues, setVenues] = useState<Venue[]>([{
    id: DEFAULT_VENUE_ID,
    name: 'Main Place',
    tip: 0,
    tipMode: 'percent',
    tipPercent: 15,
    discount: 0,
    discountMode: 'amount',
    discountPercent: 0,
    manualGrandTotal: 0
  }]);
  const [activeVenueId, setActiveVenueId] = useState<string>(DEFAULT_VENUE_ID);
  const [payments, setPayments] = useState<Record<string, number>>({});
  const [optimizeSettlements, setOptimizeSettlements] = useState(true);
  const [etransferEmail, setEtransferEmail] = useState('');
  const [linkingFriendId, setLinkingFriendId] = useState<string | null>(null);
  const [showCoupleHint, setShowCoupleHint] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [nameHistory, setNameHistory] = useState<string[]>([]);
  const [showDetailedBreakdown, setShowDetailedBreakdown] = useState(false);
  const [isAddingVenue, setIsAddingVenue] = useState(false);
  const [newVenueName, setNewVenueName] = useState('');
  const [editingVenueId, setEditingVenueId] = useState<string | null>(null);
  const [editVenueName, setEditVenueName] = useState('');

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingItemName, setEditingItemName] = useState('');
  const [editingItemPrice, setEditingItemPrice] = useState('');
  const [editingItemTaxCategory, setEditingItemTaxCategory] = useState<TaxCategory>(TaxCategory.GST);
  const [editingItemIsTaxIncluded, setEditingItemIsTaxIncluded] = useState(false);
  const [editingItemCustomTaxRate, setEditingItemCustomTaxRate] = useState('');

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('bill_bot_name_history');
    if (saved) {
      try {
        setNameHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load name history");
      }
    }
  }, []);

  const hasUnassigned = (venueId: string) =>
    items.some(i => i.venueId === venueId && i.sharedWith.length === 0);

  // On the Split step, Next walks forward through any later places that
  // still have unassigned items before moving on to Payments.
  const activeIndex = venues.findIndex(v => v.id === activeVenueId);
  const nextPlaceToAssign = step === 3
    ? venues.slice(activeIndex + 1).find(v => hasUnassigned(v.id))
    : undefined;

  // Arriving at the Split step opens the first place (or a given one),
  // not whichever place was last selected on the Items step.
  const goToStep = (s: number, venueId?: string) => {
    if (s === 3 && venues.length > 0) setActiveVenueId(venueId ?? venues[0].id);
    setStep(s);
  };
  const nextStep = () => {
    if (nextPlaceToAssign) {
      setActiveVenueId(nextPlaceToAssign.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    goToStep(Math.min(step + 1, 5));
  };
  const prevStep = () => goToStep(Math.max(step - 1, 1));

  const addFriend = (name: string) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    
    const newFriend = { id: Math.random().toString(36).substr(2, 9), name: trimmedName };
    setFriends([...friends, newFriend]);
    setNameInput('');

    // Update history
    const updatedHistory = [trimmedName, ...nameHistory.filter(n => n !== trimmedName)].slice(0, 10);
    setNameHistory(updatedHistory);
    localStorage.setItem('bill_bot_name_history', JSON.stringify(updatedHistory));
  };

  const removeFriend = (id: string) => {
    const friend = friends.find(f => f.id === id);
    let updatedFriends = friends.filter(f => f.id !== id);
    if (friend?.partnerId) {
      updatedFriends = updatedFriends.map(f => f.id === friend.partnerId ? { ...f, partnerId: undefined } : f);
    }
    setFriends(updatedFriends);
    if (linkingFriendId === id) setLinkingFriendId(null);
    setItems(items.map(item => ({
      ...item,
      sharedWith: item.sharedWith.filter(fid => fid !== id)
    })));
  };

  const toggleCouple = (id: string) => {
    if (linkingFriendId === id) {
      setLinkingFriendId(null);
      return;
    }
    if (!linkingFriendId) {
      const friend = friends.find(f => f.id === id);
      if (friend?.partnerId) {
        setFriends(friends.map(f => 
          (f.id === id || f.id === friend.partnerId) ? { ...f, partnerId: undefined } : f
        ));
      } else {
        setLinkingFriendId(id);
      }
    } else {
      setFriends(friends.map(f => {
        if (f.id === id) return { ...f, partnerId: linkingFriendId };
        if (f.id === linkingFriendId) return { ...f, partnerId: id };
        // Clear stale links so nobody stays paired with someone who was just re-linked
        if (f.partnerId === id || f.partnerId === linkingFriendId) return { ...f, partnerId: undefined };
        return f;
      }));
      setLinkingFriendId(null);
    }
  };

  const addVenue = (name: string) => {
    const newVenue: Venue = {
      id: Math.random().toString(36).substr(2, 9),
      name: name || `Place ${venues.length + 1}`,
      tip: 0,
      tipMode: 'percent',
      tipPercent: 15,
      discount: 0,
      discountMode: 'amount',
      discountPercent: 0,
      manualGrandTotal: 0
    };
    setVenues([...venues, newVenue]);
    setActiveVenueId(newVenue.id);
  };

  const updateVenue = (venueId: string, updates: Partial<Venue>) => {
    setVenues(venues.map(v => v.id === venueId ? { ...v, ...updates } : v));
  };

  const updateItem = (itemId: string, updates: Partial<BillItem>) => {
    setItems(items.map(item => item.id === itemId ? { ...item, ...updates } : item));
  };

  const addItem = (name: string, price: number, taxCategory: TaxCategory, isTaxIncluded = false, customTaxRate?: number) => {
    const newItem: BillItem = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      price,
      taxCategory,
      sharedWith: [],
      isTaxIncluded,
      customTaxRate,
      venueId: activeVenueId
    };
    setItems([...items, newItem]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  const toggleShare = (itemId: string, friendId: string) => {
    setItems(items.map(item => {
      if (item.id === itemId) {
        const isShared = item.sharedWith.includes(friendId);
        return {
          ...item,
          sharedWith: isShared 
            ? item.sharedWith.filter(id => id !== friendId)
            : [...item.sharedWith, friendId]
        };
      }
      return item;
    }));
  };

  const activeVenue = useMemo(() => 
    venues.find(v => v.id === activeVenueId) || venues[0],
    [venues, activeVenueId]
  );

  const calculations = useMemo(() => {
    const venueCosts: Record<string, Record<string, number>> = {}; // venueId -> friendId -> cost
    const venueTotals: Record<string, { subtotal: number, taxTotal: number, total: number, effectiveTip: number, effectiveDiscount: number, grandTotal: number }> = {};

    venues.forEach(venue => {
      const venueItems = items.filter(i => i.venueId === venue.id);
      const totals = calculateItemTotals(venueItems);
      
      let effectiveDiscount = venue.discount;
      if (venue.discountMode === 'percent') {
        effectiveDiscount = totals.subtotal * (venue.discountPercent / 100);
      }

      let effectiveTip = venue.tip;
      if (venue.tipMode === 'percent') {
        effectiveTip = totals.subtotal * (venue.tipPercent / 100);
      } else if (venue.tipMode === 'total') {
        effectiveTip = Math.max(0, venue.manualGrandTotal - totals.total + effectiveDiscount);
      }

      const netAdjustment = effectiveTip - effectiveDiscount;
      const itemCosts = calculateIndividualCosts(friends, venueItems, netAdjustment);
      const grandTotal = totals.total + effectiveTip - effectiveDiscount;

      venueCosts[venue.id] = itemCosts;
      venueTotals[venue.id] = { ...totals, effectiveTip, effectiveDiscount, grandTotal };
    });

    const aggregateItemCosts: Record<string, number> = {};
    friends.forEach(f => {
      aggregateItemCosts[f.id] = venues.reduce((sum, v) => sum + (venueCosts[v.id][f.id] || 0), 0);
    });

    const totalGrandTotal = Object.values(venueTotals).reduce((sum, vt) => sum + vt.grandTotal, 0);
    
    const balances: Record<string, number> = {};
    friends.forEach(f => {
      balances[f.id] = (payments[f.id] || 0) - (aggregateItemCosts[f.id] || 0);
    });
    const settlements = solveDebts(balances, friends);
    const settlementsUnoptimized = solveDebtsUnoptimized(balances, friends);
    
    return { itemCosts: aggregateItemCosts, venueTotals, totalGrandTotal, settlements, settlementsUnoptimized };
  }, [friends, items, venues, payments]);

  const activeSettlements = useMemo(() => 
    optimizeSettlements ? calculations.settlements : calculations.settlementsUnoptimized,
    [optimizeSettlements, calculations]
  );

  const paidTotal = useMemo(() => 
    (Object.values(payments) as number[]).reduce((acc, curr) => acc + (curr || 0), 0),
    [payments]
  );

  const setSinglePayer = (friendId: string) => {
    const newPayments: Record<string, number> = {};
    friends.forEach(f => {
      newPayments[f.id] = f.id === friendId ? Number(calculations.totalGrandTotal.toFixed(2)) : 0;
    });
    setPayments(newPayments);
  };

  const generateReportText = () => {
    let text = `Total Price: $${calculations.totalGrandTotal.toFixed(2)}\n`;
    text += `-------------------\n`;
    
    venues.forEach(v => {
      const vt = calculations.venueTotals[v.id];
      if (vt.grandTotal > 0) {
        text += `${v.name}: $${vt.grandTotal.toFixed(2)}\n`;
      }
    });
    text += `-------------------\n`;

    if (activeSettlements.length > 0) {
      text += `SETTLEMENTS:\n`;
      text += activeSettlements.map(s => `• ${s.fromName} pays ${s.toName}: $${s.amount.toFixed(2)}`).join('\n');
      text += `\n-------------------\n`;
    }

    text += `BREAKDOWN:\n`;
    const breakdownLines = friends.map(f => {
      const totalCost = calculations.itemCosts[f.id] || 0;
      if (totalCost > 0) {
        const friendItemNames = items
          .filter(item => item.sharedWith.includes(f.id))
          .map(item => item.name);
        
        if (friendItemNames.length > 0) {
          return `${f.name}: $${totalCost.toFixed(2)} (${friendItemNames.join(', ')})`;
        } else {
          return `${f.name}: $${totalCost.toFixed(2)}`;
        }
      }
      return null;
    }).filter(Boolean);
    
    text += breakdownLines.join('\n');
    text += `\n`;

    if (etransferEmail.trim()) {
      text += `\n💰 e-Transfer to: ${etransferEmail.trim()}\n`;
    }
    
    text += `\nSplit via Billi Bot 🤖 https://windyzn.github.io/billi-bot/`;
    return text;
  };

  const shareResults = async () => {
    const text = generateReportText();
    if (navigator.share) {
      try { 
        await navigator.share({ 
          title: 'Bill Summary', 
          text: text 
        }); 
      } catch (err) {
        copyToClipboard();
      }
    } else {
      copyToClipboard();
    }
  };

  const copyToClipboard = async () => {
    const text = generateReportText();
    try {
      await navigator.clipboard.writeText(text);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    } catch (err) {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setCopyFeedback(true);
        setTimeout(() => setCopyFeedback(false), 2000);
      } catch (err) {
        alert("Failed to copy! Please select and copy manually.");
      }
      document.body.removeChild(textArea);
    }
  };

  const getBotSpeech = () => {
    switch (step) {
      case 1: return "Hello! I'm Billi. Who are we splitting the bill with today? You can link couples too!";
      case 2: return "Let's record everything that was ordered. You can add multiple places!";
      case 3: 
        if (activeVenue.tipMode === 'total' && activeVenue.manualGrandTotal === 0) {
          return `Assign items for ${activeVenue.name}. Enter the total from your receipt!`;
        }
        return `Tipping for ${activeVenue.name}. Tap names to split items!`;
      case 4: return "Almost there! Tell me who paid what for all places combined.";
      case 5: return "Calculation complete! I've found the most efficient way to settle up.";
      default: return "Beep boop!";
    }
  };

  // Suggestions for Step 1
  const suggestedNames = useMemo(() => {
    const currentFriendsNames = new Set(friends.map(f => f.name.toLowerCase()));
    const filtered = nameHistory.filter(name => 
      !currentFriendsNames.has(name.toLowerCase()) && 
      (nameInput === '' || name.toLowerCase().includes(nameInput.toLowerCase()))
    );
    return nameInput === '' ? filtered.slice(0, 5) : filtered.slice(0, 10);
  }, [nameHistory, friends, nameInput]);

  const activeVenueItems = useMemo(
    () => items.filter(i => i.venueId === activeVenueId),
    [items, activeVenueId]
  );

  // Items nobody is assigned to: their cost is left out of everyone's share
  const unassignedItems = useMemo(() => items.filter(i => i.sharedWith.length === 0), [items]);
  const unassignedHere = activeVenueItems.filter(i => i.sharedWith.length === 0);

  const resetItemForm = () => {
    setEditingItemId(null);
    setEditingItemName('');
    setEditingItemPrice('');
    setEditingItemTaxCategory(TaxCategory.GST);
    setEditingItemIsTaxIncluded(false);
    setEditingItemCustomTaxRate('');
  };

  const startEditItem = (item: BillItem) => {
    setEditingItemId(item.id);
    setEditingItemName(item.name);
    setEditingItemPrice(item.price.toString());
    setEditingItemTaxCategory(item.taxCategory);
    setEditingItemIsTaxIncluded(!!item.isTaxIncluded);
    setEditingItemCustomTaxRate(item.customTaxRate ? (item.customTaxRate * 100).toString() : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveItem = () => {
    if (!editingItemName || !editingItemPrice) return;
    const price = parseFloat(editingItemPrice);
    const parsedCustomRate = parseFloat(editingItemCustomTaxRate);
    const customRate = editingItemTaxCategory === TaxCategory.CUSTOM
      ? (Number.isFinite(parsedCustomRate) ? parsedCustomRate / 100 : 0)
      : undefined;

    if (editingItemId) {
      updateItem(editingItemId, {
        name: editingItemName,
        price,
        taxCategory: editingItemTaxCategory,
        isTaxIncluded: editingItemIsTaxIncluded,
        customTaxRate: customRate
      });
    } else {
      addItem(editingItemName, price, editingItemTaxCategory, editingItemIsTaxIncluded, customRate);
    }
    resetItemForm();
  };

  const startRenameVenue = (v: Venue) => {
    setEditingVenueId(v.id);
    setEditVenueName(v.name);
  };

  const finishRenameVenue = (v: Venue) => {
    updateVenue(v.id, { name: editVenueName || v.name });
    setEditingVenueId(null);
  };

  const removeVenue = (v: Venue) => {
    if (confirm(`Remove ${v.name}?`)) {
      setVenues(venues.filter(venue => venue.id !== v.id));
      setItems(items.filter(item => item.venueId !== v.id));
      setActiveVenueId(DEFAULT_VENUE_ID);
    }
  };

  // Place tabs joined to a filled panel holding that place's content.
  // Shared by the Items and Split steps.
  const renderPlacePanel = (canManage: boolean, content: React.ReactNode) => {
    const firstIsActive = venues[0]?.id === activeVenueId;
    const tabInputCls = 'bg-surface rounded-t-xl px-4 py-2.5 text-sm w-36 outline-none focus:ring-2 focus:ring-inset focus:ring-porcelaine shrink-0';
    return (
      <div>
        <div className="flex items-end gap-1 overflow-x-auto no-scrollbar" role="tablist" aria-label="Places">
          {venues.map(v => {
            const isActive = v.id === activeVenueId;
            if (editingVenueId === v.id) {
              return (
                <input
                  key={v.id}
                  autoFocus
                  type="text"
                  aria-label="Place name"
                  value={editVenueName}
                  onChange={(e) => setEditVenueName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') finishRenameVenue(v);
                    if (e.key === 'Escape') setEditingVenueId(null);
                  }}
                  onBlur={() => finishRenameVenue(v)}
                  className={tabInputCls}
                />
              );
            }
            return (
              <div
                key={v.id}
                className={`flex items-center shrink-0 rounded-t-xl transition-colors ${isActive ? 'bg-surface' : 'hover:bg-surface/50'}`}
              >
                <button
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveVenueId(v.id)}
                  onDoubleClick={() => startRenameVenue(v)}
                  className={`pl-4 ${isActive ? 'pr-1' : 'pr-4'} py-2.5 text-sm whitespace-nowrap rounded-t-xl ${isActive ? 'font-medium text-ink' : 'text-ink/70 hover:text-ink'}`}
                >
                  {v.name}
                </button>
                {isActive && (
                  <button onClick={() => startRenameVenue(v)} className="p-1.5 rounded-md text-ink-soft hover:text-accent" title="Rename" aria-label={`Rename ${v.name}`}>
                    <PencilIcon className="w-3 h-3" />
                  </button>
                )}
                {isActive && canManage && v.id !== DEFAULT_VENUE_ID && (
                  <button onClick={() => removeVenue(v)} className="p-1.5 rounded-md text-ink-soft hover:text-accent" title="Remove place" aria-label={`Remove ${v.name}`}>
                    <CloseIcon className="w-3 h-3" />
                  </button>
                )}
                {isActive && <span className="w-2.5" aria-hidden="true" />}
              </div>
            );
          })}

          {canManage && (isAddingVenue ? (
            <input
              autoFocus
              type="text"
              placeholder="Place name"
              aria-label="New place name"
              value={newVenueName}
              onChange={(e) => setNewVenueName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newVenueName.trim()) {
                  addVenue(newVenueName.trim());
                  setIsAddingVenue(false);
                  setNewVenueName('');
                }
                if (e.key === 'Escape') setIsAddingVenue(false);
              }}
              onBlur={() => {
                if (newVenueName.trim()) addVenue(newVenueName.trim());
                setIsAddingVenue(false);
                setNewVenueName('');
              }}
              className={tabInputCls}
            />
          ) : (
            <button onClick={() => setIsAddingVenue(true)} className="px-3 py-2.5 text-sm text-accent font-medium whitespace-nowrap hover:underline shrink-0">
              + New place
            </button>
          ))}
        </div>

        <div role="tabpanel" className={`bg-surface rounded-2xl p-5 ${firstIsActive ? 'rounded-tl-none' : ''}`}>
          {content}
        </div>
      </div>
    );
  };

  // `onPanel` drops the fill so the warning doesn't become a box inside the place panel
  const renderUnassignedWarning = (list: BillItem[], action?: React.ReactNode, onPanel = false) => (
    <div className={`flex items-start gap-3 text-sm text-ink ${onPanel ? '' : 'bg-miel/25 rounded-xl px-4 py-3'}`} role="status">
      <WarningIcon className={`w-4 h-4 mt-0.5 shrink-0 ${onPanel ? 'text-accent' : ''}`} />
      <p>
        {list.length === 1
          ? <><span className="font-medium">{list[0].name}</span> isn't assigned to anyone, so it's left out of everyone's share.</>
          : <><span className="font-medium">{list.length} items</span> aren't assigned to anyone, so they're left out of everyone's share.</>}
        {action && <> {action}</>}
      </p>
    </div>
  );

  return (
    <div className="min-h-screen flex justify-center">
      <div className="w-full max-w-lg min-h-screen flex flex-col relative">
        <header className="px-6 pt-10 pb-6 flex items-center justify-between">
          <div>
            <h1 className="font-heading text-3xl text-ink leading-none">Billi Bot</h1>
            <p className="text-sm text-ink/70 mt-1.5">Simple restaurant bill splitter</p>
          </div>
          <BotIcon className="w-11 h-11 text-accent bot-float" />
        </header>

        <main className="px-6 pb-6 flex-1 flex flex-col">
          <StepProgress currentStep={step} onStepClick={goToStep} />

          <div className="mb-8 flex items-start gap-3">
            <BotIcon className="w-7 h-7 text-accent shrink-0 mt-0.5" />
            <p className="text-lg font-medium text-ink leading-snug pt-1">{getBotSpeech()}</p>
          </div>

          {step === 1 && (
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="relative">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Enter a name"
                    aria-label="Friend's name"
                    className={`${inputCls} text-lg py-4 pr-16`}
                    onKeyDown={(e) => { if (e.key === 'Enter') { addFriend(nameInput); } }}
                  />
                  <button onClick={() => addFriend(nameInput)} className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-accent text-on-accent p-2.5 rounded-lg hover:opacity-90 transition-all active:scale-95" aria-label="Add friend">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4"/></svg>
                  </button>
                </div>

                {suggestedNames.length > 0 && (
                  <div>
                    <p className={`${labelCls} mb-2`}>{nameInput === '' ? 'Recent friends' : 'Suggestions'}</p>
                    <div className="flex flex-wrap gap-2">
                      {suggestedNames.map((name) => (
                        <button key={name} onClick={() => addFriend(name)} className={chipCls(false)}>
                          + {name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {friends.length > 0 && (
                <ul className="space-y-1">
                  {friends.map(f => {
                    const partner = friends.find(p => p.id === f.partnerId);
                    const isLinking = linkingFriendId === f.id;
                    return (
                      <li key={f.id} className={`flex justify-between items-center px-3 py-2.5 rounded-xl transition-colors ${isLinking ? 'bg-miel/30' : ''}`}>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-surface flex items-center justify-center font-medium text-ink/70 text-sm">{f.name[0].toUpperCase()}</div>
                          <div>
                            <span className="font-medium text-ink">{f.name}</span>
                            {partner && <span className="text-xs block text-ink/70">Linked with {partner.name}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => toggleCouple(f.id)}
                            className={`p-2 rounded-lg transition-colors ${partner || isLinking ? 'text-accent' : 'text-ink/40 hover:text-accent'}`}
                            title={partner ? "Unlink couple" : "Link as couple"}
                            aria-label={partner ? `Unlink ${f.name}` : `Link ${f.name} as a couple`}
                          >
                            <HeartIcon className="w-4 h-4" />
                          </button>
                          <button onClick={() => removeFriend(f.id)} className={iconBtnCls} aria-label={`Remove ${f.name}`}>
                            <CloseIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {linkingFriendId && <p className="text-center text-sm font-medium text-accent animate-pulse">Tap another heart to link them</p>}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <button onClick={() => setShowCoupleHint(!showCoupleHint)} className="flex items-center gap-1.5 text-sm text-ink/70 hover:text-accent transition-colors">
                    <HeartIcon className="w-3 h-3" />
                    What is linking?
                  </button>
                  {nameHistory.length > 0 && (
                    <button
                      onClick={() => { setNameHistory([]); localStorage.removeItem('bill_bot_name_history'); }}
                      className="text-sm text-ink/70 hover:text-accent transition-colors"
                    >
                      Clear history
                    </button>
                  )}
                </div>
                {showCoupleHint && (
                  <p className="text-sm text-ink/70 leading-relaxed">
                    Linking two people combines what they owe, so they settle up as one unit in the results. Tap the heart next to someone to start.
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 2 && renderPlacePanel(true, (
            <>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h2 className="font-heading text-lg text-ink">
                    {editingItemId ? 'Edit item' : 'Add an item'}
                  </h2>
                  {editingItemId && (
                    <button onClick={resetItemForm} className="text-sm text-ink/70 hover:text-ink">Cancel</button>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Item name (e.g. Burger)"
                  aria-label="Item name"
                  value={editingItemName}
                  onChange={(e) => setEditingItemName(e.target.value)}
                  className={panelInputCls}
                />
                <div className="flex gap-2">
                  <div className="flex-[3] relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/50">$</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="0.00"
                      aria-label="Price before tax"
                      value={editingItemPrice}
                      onChange={(e) => setEditingItemPrice(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') saveItem(); }}
                      className={`${panelInputCls} pl-8`}
                    />
                  </div>
                  <select
                    value={editingItemIsTaxIncluded ? 'INCLUDED' : editingItemTaxCategory}
                    aria-label="Tax"
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'INCLUDED') {
                        setEditingItemIsTaxIncluded(true);
                        setEditingItemTaxCategory(TaxCategory.GST);
                      } else {
                        setEditingItemIsTaxIncluded(false);
                        setEditingItemTaxCategory(val as TaxCategory);
                      }
                    }}
                    className={`${panelInputCls} flex-[2] px-3 text-sm`}
                  >
                    <option value={TaxCategory.GST}>GST 5%</option>
                    <option value={TaxCategory.GST_PST}>GST+PST 12%</option>
                    <option value={TaxCategory.HST_13}>HST 13%</option>
                    <option value={TaxCategory.CUSTOM}>Custom %</option>
                    <option value="INCLUDED">Tax included</option>
                  </select>
                </div>

                {editingItemTaxCategory === TaxCategory.CUSTOM && !editingItemIsTaxIncluded && (
                  <div className="relative">
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="Custom tax (e.g. 10)"
                      aria-label="Custom tax percent"
                      value={editingItemCustomTaxRate}
                      onChange={(e) => setEditingItemCustomTaxRate(e.target.value)}
                      className={`${panelInputCls} pr-10`}
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-ink/50">%</span>
                  </div>
                )}

                <button onClick={saveItem} className="w-full bg-accent text-on-accent font-medium py-3.5 rounded-xl transition-all hover:opacity-90 active:scale-[0.98]">
                  {editingItemId ? 'Save changes' : `Add to ${activeVenue.name}`}
                </button>
              </div>

              <div className="mt-6 pt-4 border-t border-eau/40">
                {activeVenueItems.length > 0 ? (
                  <ul className="space-y-1 -mx-2">
                    {activeVenueItems.map(item => (
                      <li key={item.id} className={`flex justify-between items-center px-2 py-2 rounded-xl transition-colors ${editingItemId === item.id ? 'bg-miel/40' : ''}`}>
                        <div className="min-w-0">
                          <p className="font-medium text-ink truncate">{item.name}</p>
                          <p className="text-xs text-ink/70">
                            {item.isTaxIncluded ? 'Tax included' : `${Number((getItemTaxRate(item) * 100).toFixed(2))}% tax`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="font-medium text-ink mr-2">{money(item.price)}</span>
                          <button onClick={() => startEditItem(item)} className={iconBtnCls} title="Edit item" aria-label={`Edit ${item.name}`}>
                            <PencilIcon className="w-4 h-4" />
                          </button>
                          <button onClick={() => removeItem(item.id)} className={iconBtnCls} title="Delete item" aria-label={`Delete ${item.name}`}>
                            <DeleteIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-center text-sm text-ink/70 py-4">No items for {activeVenue.name} yet.</p>
                )}
              </div>
            </>
          ))}

          {step === 3 && renderPlacePanel(false, (
            <>
              <div className="flex justify-between items-baseline gap-4 mb-4">
                <h2 className="font-heading text-lg text-ink">Who had what?</h2>
                {activeVenueItems.length > 0 && (
                  <button
                    onClick={() => {
                      const allFriendIds = friends.map(f => f.id);
                      setItems(items.map(item =>
                        item.venueId === activeVenueId ? { ...item, sharedWith: [...allFriendIds] } : item
                      ));
                    }}
                    className="text-sm font-medium text-accent hover:underline whitespace-nowrap"
                  >
                    Split all evenly
                  </button>
                )}
              </div>

              {unassignedHere.length > 0 && activeVenueItems.length > 0 && (
                <div className="mb-5">{renderUnassignedWarning(unassignedHere, undefined, true)}</div>
              )}

              {activeVenueItems.length > 0 ? (
                <div className="space-y-5">
                  {activeVenueItems.map(item => (
                    <div key={item.id}>
                      <div className="flex justify-between items-baseline mb-2">
                        <span className="font-medium text-ink truncate mr-3">{item.name}</span>
                        <span className="text-sm text-ink/70 shrink-0">{money(item.price * (1 + getItemTaxRate(item)))} with tax</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {friends.map(f => {
                          const selected = item.sharedWith.includes(f.id);
                          return (
                            <button key={f.id} onClick={() => toggleShare(item.id, f.id)} className={panelChipCls(selected)} aria-pressed={selected}>
                              {f.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-sm text-ink/70 py-4">No items for {activeVenue.name} yet. Add them on the Items step.</p>
              )}

              <div className="mt-6 pt-6 border-t border-eau/40 divide-y divide-eau/40">
                <section className="space-y-3 pb-6">
                  <div className="flex justify-between items-center gap-4">
                    <h2 className="font-heading text-lg text-ink">Tip</h2>
                    <div className="flex bg-page p-1 rounded-xl" role="group" aria-label="Tip mode">
                      <button onClick={() => updateVenue(activeVenueId, { tipMode: 'percent' })} className={segmentCls(activeVenue.tipMode === 'percent')}>%</button>
                      <button onClick={() => updateVenue(activeVenueId, { tipMode: 'amount' })} className={segmentCls(activeVenue.tipMode === 'amount')}>$</button>
                      <button onClick={() => updateVenue(activeVenueId, { tipMode: 'total' })} className={segmentCls(activeVenue.tipMode === 'total')}>From total</button>
                    </div>
                  </div>

                  {activeVenue.tipMode === 'total' ? (
                    <>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/50">$</span>
                        <input type="number" inputMode="decimal" aria-label="Receipt total" value={activeVenue.manualGrandTotal || ''} onChange={(e) => updateVenue(activeVenueId, { manualGrandTotal: parseFloat(e.target.value) || 0 })} placeholder="Final total on the receipt" className={`${panelInputCls} pl-8 font-medium`} autoFocus />
                      </div>
                      <p className="text-sm text-ink/70">
                        Tip works out to <span className="font-medium text-ink">{money(calculations.venueTotals[activeVenueId].effectiveTip)}</span>
                      </p>
                    </>
                  ) : (
                    <div className="relative">
                      {activeVenue.tipMode === 'amount' && <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/50">$</span>}
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label={activeVenue.tipMode === 'percent' ? 'Tip percent' : 'Tip amount'}
                        value={activeVenue.tipMode === 'percent' ? activeVenue.tipPercent : (activeVenue.tip || '')}
                        onChange={(e) => activeVenue.tipMode === 'percent' ? updateVenue(activeVenueId, { tipPercent: parseFloat(e.target.value) || 0 }) : updateVenue(activeVenueId, { tip: parseFloat(e.target.value) || 0 })}
                        placeholder="0"
                        className={`${panelInputCls} font-medium ${activeVenue.tipMode === 'amount' ? 'pl-8' : 'pr-10'}`}
                      />
                      {activeVenue.tipMode === 'percent' && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-ink/50">%</span>}
                    </div>
                  )}
                </section>

                <section className="space-y-3 pt-6">
                  <div className="flex justify-between items-center gap-4">
                    <h2 className="font-heading text-lg text-ink">Discount</h2>
                    <div className="flex bg-page p-1 rounded-xl" role="group" aria-label="Discount mode">
                      <button onClick={() => updateVenue(activeVenueId, { discountMode: 'percent' })} className={segmentCls(activeVenue.discountMode === 'percent')}>%</button>
                      <button onClick={() => updateVenue(activeVenueId, { discountMode: 'amount' })} className={segmentCls(activeVenue.discountMode === 'amount')}>$</button>
                    </div>
                  </div>
                  <div className="relative">
                    {activeVenue.discountMode === 'amount' && <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/50">−$</span>}
                    <input
                      type="number"
                      inputMode="decimal"
                      aria-label={activeVenue.discountMode === 'percent' ? 'Discount percent' : 'Discount amount'}
                      value={activeVenue.discountMode === 'percent' ? (activeVenue.discountPercent || '') : (activeVenue.discount || '')}
                      onChange={(e) => activeVenue.discountMode === 'percent' ? updateVenue(activeVenueId, { discountPercent: parseFloat(e.target.value) || 0 }) : updateVenue(activeVenueId, { discount: parseFloat(e.target.value) || 0 })}
                      placeholder="0"
                      className={`${panelInputCls} font-medium ${activeVenue.discountMode === 'amount' ? 'pl-10' : 'pr-16'}`}
                    />
                    {activeVenue.discountMode === 'percent' && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-ink/50">% off</span>}
                  </div>
                </section>
              </div>
            </>
          ))}

          {step === 4 && (
            <div className="space-y-8">
              <div className="bg-surface rounded-2xl p-6">
                <p className={labelCls}>Combined total</p>
                <p className="font-heading text-4xl text-ink mt-1">{money(calculations.totalGrandTotal)}</p>
                <p className="text-sm text-ink/70 mt-4 flex items-center gap-1.5">
                  {Math.abs(paidTotal - calculations.totalGrandTotal) < 0.01 && <CheckIcon className="w-4 h-4 text-ink" />}
                  Paid so far: <span className="font-medium text-ink">{money(paidTotal)}</span>
                </p>
              </div>

              <ul className="space-y-1">
                {friends.map(f => {
                  const shareAmount = calculations.itemCosts[f.id] || 0;
                  const paidAll = Math.abs((payments[f.id] || 0) - calculations.totalGrandTotal) < 0.01 && calculations.totalGrandTotal > 0;
                  return (
                    <li key={f.id} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${paidAll ? 'bg-miel/30' : ''}`}>
                      <div className="w-9 h-9 rounded-full bg-surface flex items-center justify-center font-medium text-ink/70 text-sm shrink-0">{f.name[0].toUpperCase()}</div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-ink truncate">{f.name}</p>
                        <p className="text-xs text-ink/70">Share {money(shareAmount)}</p>
                      </div>
                      <button onClick={() => setSinglePayer(f.id)} className="px-3 py-2 bg-porcelaine text-espresso rounded-lg text-sm font-medium hover:opacity-90 active:scale-95 transition-all whitespace-nowrap" title="Mark as having paid the whole bill">
                        Paid all
                      </button>
                      <div className="relative w-24 shrink-0">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/50 text-sm">$</span>
                        <input type="number" inputMode="decimal" aria-label={`Amount ${f.name} paid`} value={payments[f.id] || ''} onChange={(e) => setPayments({...payments, [f.id]: parseFloat(e.target.value) || 0})} placeholder="0.00" className={`${inputCls} pl-6 pr-3 py-2 text-right text-sm font-medium`} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {step === 5 && (
            <div className="flex-1 flex flex-col">
              <div className="text-center space-y-4">
                <div className="w-14 h-14 bg-accent rounded-full flex items-center justify-center mx-auto text-on-accent">
                  <CheckIcon className="w-7 h-7" />
                </div>
                <h2 className="font-heading text-2xl text-ink">Settlements</h2>

                <div className="space-y-2">
                  <div className="inline-flex bg-surface p-1 rounded-xl" role="group" aria-label="Settlement style">
                    <button onClick={() => setOptimizeSettlements(true)} className={segmentCls(optimizeSettlements)}>Simplified</button>
                    <button onClick={() => setOptimizeSettlements(false)} className={segmentCls(!optimizeSettlements)}>Direct</button>
                  </div>
                  <p className="text-sm text-ink/70">
                    {optimizeSettlements
                      ? "The fewest transfers to settle up."
                      : "Everyone pays back the people who covered them, in proportion."}
                  </p>
                </div>
              </div>

              {unassignedItems.length > 0 && (
                <div className="mt-6">
                  {renderUnassignedWarning(unassignedItems, (
                    <button onClick={() => goToStep(3, unassignedItems[0]?.venueId)} className="font-medium underline underline-offset-2">Assign on the Split step</button>
                  ))}
                </div>
              )}

              <div className="mt-8 space-y-3">
                {activeSettlements.length > 0 ? (
                  activeSettlements.map((s, idx) => (
                    <div key={idx} className="bg-surface rounded-2xl px-5 py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-medium text-ink truncate">{s.fromName}</p>
                        <p className="text-sm text-ink/70 truncate">pays <span className="text-ink font-medium">{s.toName}</span></p>
                      </div>
                      <p className="font-heading text-2xl text-ink shrink-0">{money(s.amount)}</p>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <BotIcon className="w-12 h-12 text-ink-faint mx-auto mb-3" />
                    <p className="text-ink/70">No transfers needed!</p>
                  </div>
                )}
              </div>

              <p className="text-center text-sm text-ink/70 mt-5">
                Billi saved you some math?{' '}
                <a
                  href={KOFI_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-accent hover:opacity-80"
                >
                  <span className="underline underline-offset-2">Buy me a cookie</span> 🍪
                </a>
              </p>

              <button
                onClick={() => setShowDetailedBreakdown(!showDetailedBreakdown)}
                className="text-sm font-medium text-accent hover:underline flex items-center gap-1 mx-auto mt-6"
                aria-expanded={showDetailedBreakdown}
              >
                {showDetailedBreakdown ? 'Hide breakdown' : 'Show breakdown'}
                <svg className={`w-3.5 h-3.5 transition-transform ${showDetailedBreakdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7"/></svg>
              </button>

              {showDetailedBreakdown && (
                <div className="mt-8 space-y-10">
                  <section>
                    <h3 className="font-heading text-base text-ink mb-3">Spent vs paid</h3>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-ink/70 border-b border-eau/50">
                          <th className="text-left font-normal pb-2">Name</th>
                          <th className="text-right font-normal pb-2">Spent</th>
                          <th className="text-right font-normal pb-2">Paid</th>
                        </tr>
                      </thead>
                      <tbody>
                        {friends.map(f => {
                          const totalSpent = calculations.itemCosts[f.id] || 0;
                          const totalPaid = payments[f.id] || 0;
                          if (totalSpent === 0 && totalPaid === 0) return null;
                          return (
                            <tr key={f.id}>
                              <td className="py-1.5 text-ink">{f.name}</td>
                              <td className="py-1.5 text-right text-ink">{money(totalSpent)}</td>
                              <td className={`py-1.5 text-right ${totalPaid > 0 ? 'text-ink font-medium' : 'text-ink/50'}`}>{money(totalPaid)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </section>

                  {venues.map(v => {
                    const venueItems = items.filter(i => i.venueId === v.id);
                    if (venueItems.length === 0) return null;
                    const vt = calculations.venueTotals[v.id];

                    return (
                      <section key={v.id} className="space-y-5">
                        <h3 className="font-heading text-base text-ink">{v.name}</h3>
                        {friends.map(f => {
                          const friendItems = venueItems.filter(item => item.sharedWith.includes(f.id));
                          if (friendItems.length === 0) return null;

                          const subtotalWithTax = friendItems.reduce((acc, item) => {
                            const shareCount = item.sharedWith.length;
                            const baseShare = item.price / shareCount;
                            const taxRate = getItemTaxRate(item);
                            const taxShare = (item.price * taxRate) / shareCount;
                            return acc + baseShare + taxShare;
                          }, 0);

                          // Proportional tip minus discount for this friend in this venue
                          const venueSubtotal = calculateItemTotals(venueItems).total;
                          const netAdjustment = vt.effectiveTip - vt.effectiveDiscount;
                          const tipShare = venueSubtotal > 0 ? (subtotalWithTax / venueSubtotal) * netAdjustment : 0;
                          const totalForFriendInVenue = subtotalWithTax + tipShare;

                          return (
                            <div key={f.id}>
                              <div className="flex justify-between items-baseline mb-1">
                                <span className="font-medium text-ink">{f.name}</span>
                                <span className="font-medium text-ink">{money(totalForFriendInVenue)}</span>
                              </div>
                              <div className="space-y-0.5 text-sm text-ink/70">
                                {friendItems.map(item => (
                                  <div key={item.id} className="flex justify-between">
                                    <span className="flex-1 truncate mr-2">{item.name}{item.sharedWith.length > 1 ? ` (1/${item.sharedWith.length})` : ''}</span>
                                    <span>{money((item.price * (1 + getItemTaxRate(item))) / item.sharedWith.length)}</span>
                                  </div>
                                ))}
                                {Math.abs(tipShare) > 0.005 && (
                                  <div className="flex justify-between">
                                    <span>Tip & adjustments</span>
                                    <span>{tipShare >= 0 ? '+' : '−'}{money(Math.abs(tipShare))}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </section>
                    );
                  })}
                </div>
              )}

              <div className="mt-10 space-y-2">
                <label htmlFor="etransfer" className={labelCls}>e-Transfer email (optional)</label>
                <input id="etransfer" type="email" value={etransferEmail} onChange={(e) => setEtransferEmail(e.target.value)} placeholder="name@example.com" className={inputCls} />
              </div>

              <div className="flex gap-3 mt-6 mb-2">
                <button onClick={shareResults} className="flex-1 flex items-center justify-center gap-2 bg-accent text-on-accent py-3.5 rounded-xl font-medium hover:opacity-90 active:scale-95 transition-all">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/></svg>
                  Share
                </button>
                <button onClick={copyToClipboard} className="flex-1 flex items-center justify-center gap-2 bg-porcelaine/25 dark:bg-surface text-ink py-3.5 rounded-xl hover:bg-porcelaine/40 dark:hover:bg-porcelaine/25 active:scale-95 transition-all">
                  {copyFeedback ? (
                    <CheckIcon className="w-5 h-5" />
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"/></svg>
                  )}
                  {copyFeedback ? 'Copied!' : 'Copy text'}
                </button>
              </div>
            </div>
          )}
        </main>

        <footer className="px-6 pt-4 pb-6 bg-page border-t border-eau/30 sticky bottom-0 z-[60]">
          <div className="flex gap-3">
            {step > 1 && (
              <button onClick={prevStep} className="flex-1 bg-porcelaine/25 dark:bg-surface text-ink/80 py-3.5 rounded-xl hover:bg-porcelaine/40 dark:hover:bg-porcelaine/25 hover:text-ink transition-all">
                Back
              </button>
            )}
            <button
              onClick={step === 5 ? () => window.location.reload() : nextStep}
              disabled={step === 1 && friends.length < 2}
              className={`${step === 5 ? 'flex-1' : 'flex-[2]'} py-3.5 rounded-xl font-medium transition-all ${(step === 1 && friends.length < 2) ? 'bg-surface text-ink/50 cursor-not-allowed' : step === 5 ? 'bg-porcelaine/25 dark:bg-surface text-ink/80 hover:bg-porcelaine/40 dark:hover:bg-porcelaine/25 hover:text-ink' : 'bg-accent text-on-accent hover:opacity-90 active:scale-[0.98]'}`}
            >
              {step === 5 ? 'New bill' : step === 1 && friends.length < 2 ? 'Add at least 2 people' : nextPlaceToAssign ? `Next: ${nextPlaceToAssign.name}` : 'Next'}
            </button>
          </div>
          <div className="flex justify-between items-center text-xs mt-4">
            <span className="text-ink/50">made by wubdubs</span>
            <a
              href={KOFI_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink/70 hover:text-accent transition-colors"
            >
              🍪 Buy me a cookie
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default App;
